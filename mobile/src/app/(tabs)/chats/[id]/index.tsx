// One chat. New messages arrive live (Supabase Realtime), with a check every few seconds as a safety net.
// The iPhone version of the web app's Chat screen, using the same data code (../app/src/lib/chat.ts).
import { router, Stack, useLocalSearchParams, type Href } from 'expo-router'
import { useHeaderHeight } from 'expo-router/react-navigation'
import { ArrowUp, CalendarDays, Ellipsis, MessageCircle, ShieldCheck, X } from 'lucide-react-native'
import { useCallback, useEffect, useRef, useState } from 'react'
import { ActionSheetIOS, ActivityIndicator, FlatList, KeyboardAvoidingView, Pressable, ScrollView, Text, TextInput, View } from 'react-native'
import {
  conversationSenders,
  dayLabel,
  listMessages,
  markRead,
  MAX_MESSAGE,
  messageTime,
  messageWarnings,
  myConversations,
  onNewMessage,
  PAGE_SIZE,
  sendMessage,
  type Conversation,
  type Message,
} from '@lib/chat'
import { shortDates } from '@lib/dates'
import { messageOf } from '@lib/errors'
import { groupDates, isTripGroup, myGroups, respondToInvite, type Group, type GroupDates } from '@lib/groups'
import { guideSeen, markGuideSeen } from '@lib/meet'
import { useSession } from '@lib/session-context'
import { refreshTabCounts } from '@lib/tabCounts'
import { tripsTogether, type TripTogether } from '@lib/together'
import { useMyProfile } from '@lib/useMyProfile'
import { DateOverlap } from '../../../../screens/trips/overlap'
import { CityPhoto } from '../../../../ui/cityphoto'
import { Avatar, Button, EmptyNote, Loading, Notice, P, s as kit, tap } from '../../../../ui/kit'
import { onBlocked, safetyMenu } from '../../../../ui/safety'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { colors, fonts, radius, space } from '../../../../theme'
import { useHideTabBar } from '../../../../ui/tabbar'

type Row = { key: string; day: string } | { key: string; message: Message; lastOfRun: boolean }

export default function Chat() {
  const params = useLocalSearchParams<{ id: string; joined?: string }>()
  const conversationId = Number(params.id)
  const { session } = useSession()
  const me = session!.user.id
  const myProfile = useMyProfile(me).data?.profile
  const [groupInfo, setGroupInfo] = useState<Group | null>(null)
  const [datesOpen, setDatesOpen] = useState(false)
  const [draft, setDraft] = useState<{ text: string } | null>(null)
  const headerHeight = useHeaderHeight()
  useHideTabBar()
  const [other, setOther] = useState<Conversation | null | undefined>(undefined)
  const [messages, setMessages] = useState<Message[]>([])
  const [more, setMore] = useState(false)
  const [warnings, setWarnings] = useState<Set<number>>(new Set())
  const [senders, setSenders] = useState<Map<string, string>>(new Map())
  const [error, setError] = useState<string | null>(null)
  const seen = useRef(new Set<number>())

  const add = useCallback((incoming: Message[]) => {
    for (const m of incoming) seen.current.add(m.id)
    setMessages((current) => {
      const ids = new Set(current.map((m) => m.id))
      return [...current, ...incoming.filter((m) => !ids.has(m.id))].sort((a, b) => a.id - b.id)
    })
  }, [])

  useEffect(refreshTabCounts, [conversationId])
  useEffect(() => {
    Promise.all([myConversations(), listMessages(conversationId), messageWarnings(conversationId)]).then(
      ([all, first, warn]) => {
        const found = all?.find((c) => c.id === conversationId) ?? null
        setOther(found)
        if (found?.kind === 'group') {
          void conversationSenders(conversationId).then(setSenders)
          void myGroups().then(
            (g) => setGroupInfo(g?.find((x) => x.id === found.group_id) ?? null),
            () => undefined,
          )
        }
        setWarnings(warn)
        add(first)
        setMore(first.length === PAGE_SIZE)
        void markRead(conversationId)
      },
      (e) => setError(messageOf(e)),
    )
    const catchUp = () => {
      void listMessages(conversationId).then(
        (latest) => {
          const fresh = latest.filter((m) => !seen.current.has(m.id))
          if (!fresh.length) return
          add(fresh)
          void markRead(conversationId)
        },
        () => undefined,
      )
      void messageWarnings(conversationId).then(setWarnings, () => undefined)
    }
    return onNewMessage(conversationId, catchUp, (m) => {
      add([m])
      void markRead(conversationId)
      if (m.sender_id !== me) void messageWarnings(conversationId).then(setWarnings)
    })
  }, [conversationId, add, me])
  useEffect(() => onBlocked(() => router.back()), [])

  async function loadEarlier() {
    const earlier = await listMessages(conversationId, messages[0]?.id)
    setMore(earlier.length === PAGE_SIZE)
    add(earlier)
  }

  if (other === undefined) return error ? <Notice text={error} /> : <Loading label="Loading your chat…" />
  if (other === null)
    return (
      <View style={{ padding: space[4], gap: space[3] }}>
        <P>Chat not found. It may have ended.</P>
        <Button title="Back to your chats" onPress={() => router.back()} />
      </View>
    )

  const group = other.kind === 'group'
  const nameOf = (id: string) => (id === me ? 'You' : group ? (senders.get(id) ?? 'A member') : other.display_name)
  // Oldest first with a day line before each new day, then turned round for the list (which starts at the bottom).
  const rows: Row[] = []
  messages.forEach((m, i) => {
    const day = dayLabel(m.created_at)
    if (i === 0 || dayLabel(messages[i - 1].created_at) !== day) rows.push({ key: `day-${m.id}`, day })
    const next = messages[i + 1]
    rows.push({ key: String(m.id), message: m, lastOfRun: !next || next.sender_id !== m.sender_id || dayLabel(next.created_at) !== day })
  })
  rows.reverse()

  return (
    <KeyboardAvoidingView behavior="padding" keyboardVerticalOffset={headerHeight} style={{ flex: 1, backgroundColor: colors.paper }}>
      <Stack.Screen
        options={{
          headerTitle: () => (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={group ? `${other.display_name}, group info` : `${other.display_name}, view profile`}
              onPress={() => router.push((group ? `/chats/groups/${other.group_id}` : `/member/${other.profile_id}`) as Href)}
              style={{ flexDirection: 'row', alignItems: 'center', gap: space[2] }}
            >
              <Avatar name={other.display_name} path={other.photo_path} size={30} rounded={15} />
              <Text style={{ fontFamily: fonts.semibold, fontSize: 17, color: colors.ink }} numberOfLines={1}>
                {other.display_name}
              </Text>
            </Pressable>
          ),
          headerRight: () => (
            <Pressable accessibilityRole="button" accessibilityLabel="Plans and safety" hitSlop={10} onPress={() => chatMenu(conversationId, other, groupInfo)}>
              <Ellipsis size={22} color={colors.inkSoft} />
            </Pressable>
          ),
        }}
      />
      {group && <GroupOptions conversationId={conversationId} groupId={other.group_id!} group={groupInfo} datesOpen={datesOpen} onDates={() => setDatesOpen(!datesOpen)} me={me} />}
      <FlatList
        inverted
        data={rows}
        keyExtractor={(r) => r.key}
        contentContainerStyle={{ padding: space[4], gap: 6 }}
        keyboardDismissMode="interactive"
        onEndReached={() => more && void loadEarlier()}
        ListHeaderComponent={
          <>
            {!!params.joined && <Notice kind="success" text={params.joined} />}
            {group && other.can_message && !messages.some((m) => m.sender_id === me) && (
              <View style={{ backgroundColor: colors.card, borderRadius: radius.md, borderWidth: 1, borderColor: colors.line, padding: space[4], gap: space[2], marginTop: space[2] }}>
                <Text style={[kit.p, kit.strong]}>Say hello to the group</Text>
                <P muted>Only members of this group can read this chat. Your phone number and email stay private.</P>
                <Button kind="secondary" title="Write a hello for me" onPress={() => setDraft({ text: helloText(myProfile?.display_name, myProfile?.home_city?.name, groupInfo?.city) })} />
              </View>
            )}
          </>
        }
        ListFooterComponent={
          <View style={{ gap: space[3], marginBottom: space[2] }}>
            <GuideCard />
            {!group && other.profile_id && <TripsTogether profileId={other.profile_id} name={other.display_name} canPlan={other.can_message} />}
            {more && <ActivityIndicator color={colors.muted} />}
            {!more && messages.length === 0 && !group && <EmptyNote icon={<MessageCircle size={18} color={colors.inkSoft} />}>You’re connected. Say hello!</EmptyNote>}
          </View>
        }
        renderItem={({ item }) => {
          if ('day' in item) return <Text style={[kit.hint, { textAlign: 'center', marginVertical: space[2], fontFamily: fonts.semibold }]}>{item.day}</Text>
          const m = item.message
          const mine = m.sender_id === me
          return (
            <View style={{ alignItems: mine ? 'flex-end' : 'flex-start', gap: 4 }}>
              {group && !mine && <Text style={[kit.hint, { fontSize: 13 }]}>{nameOf(m.sender_id)}</Text>}
              <Pressable
                onLongPress={mine ? undefined : () => safetyMenu(m.sender_id, nameOf(m.sender_id), m.id)}
                accessibilityHint={mine ? undefined : 'Hold to report this message'}
                style={{
                  maxWidth: '82%',
                  paddingHorizontal: 14,
                  paddingVertical: 10,
                  borderRadius: 18,
                  borderBottomRightRadius: mine ? 6 : 18,
                  borderBottomLeftRadius: mine ? 18 : 6,
                  backgroundColor: mine ? colors.accent : colors.card,
                  borderWidth: mine ? 0 : 1,
                  borderColor: colors.line,
                }}
              >
                <Text selectable style={[kit.p, { color: mine ? colors.onAccent : colors.ink }]}>
                  {m.body}
                </Text>
              </Pressable>
              {item.lastOfRun && <Text style={[kit.hint, { fontSize: 12 }]}>{messageTime(m.created_at)}</Text>}
              {!mine && warnings.has(m.id) && (
                <View style={{ backgroundColor: colors.goldTint, borderRadius: radius.md, padding: space[3], gap: space[1], alignSelf: 'stretch' }}>
                  <P>
                    <Text style={kit.strong}>Never send money to someone you haven’t met.</Text> Report if this feels wrong.
                  </P>
                  <Button
                    kind="link"
                    title="Report this message"
                    onPress={() => router.push({ pathname: '/report', params: { id: m.sender_id, name: nameOf(m.sender_id), message: String(m.id) } })}
                    style={{ alignSelf: 'flex-start' }}
                  />
                </View>
              )}
            </View>
          )
        }}
      />
      {other.can_message ? (
        <Composer conversationId={conversationId} name={group ? 'the group' : other.display_name} onSent={add} draft={draft} />
      ) : (
        <View style={{ padding: space[4] }}>
          <Notice kind="info" text="This conversation has ended. You can still read it." />
        </View>
      )}
    </KeyboardAvoidingView>
  )
}

function Composer({ conversationId, name, onSent, draft }: { conversationId: number; name: string; onSent: (m: Message[]) => void; draft: { text: string } | null }) {
  const [text, setText] = useState('')
  // A suggested message fills the box, ready to edit and send.
  const [lastDraft, setLastDraft] = useState(draft)
  if (draft !== lastDraft) {
    setLastDraft(draft)
    if (draft) setText(draft.text)
  }
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const insets = useSafeAreaInsets()
  async function send() {
    const body = text.trim()
    if (!body || busy) return
    tap()
    setBusy(true)
    setError(null)
    try {
      await sendMessage(conversationId, body)
      setText('')
      // The live connection brings the message back; fetch it too in case that's slow.
      onSent(await listMessages(conversationId))
    } catch (e) {
      setError(messageOf(e))
    } finally {
      setBusy(false)
    }
  }
  return (
    <View
      style={{
        borderTopWidth: 1,
        borderTopColor: colors.line,
        backgroundColor: colors.card,
        paddingHorizontal: space[3],
        paddingTop: space[2],
        paddingBottom: Math.max(insets.bottom, space[2]),
        gap: space[2],
      }}
    >
      {error && <Text style={kit.fieldError}>{error}</Text>}
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: space[2] }}>
        <TextInput
          value={text}
          onChangeText={setText}
          placeholder="Write a message"
          placeholderTextColor={colors.muted}
          accessibilityLabel={`Message to ${name}`}
          multiline
          maxLength={MAX_MESSAGE}
          style={{
            flex: 1,
            minHeight: 44,
            maxHeight: 140,
            borderRadius: 22,
            borderWidth: 1,
            borderColor: colors.line,
            backgroundColor: colors.paper,
            paddingHorizontal: space[4],
            paddingTop: 11,
            paddingBottom: 11,
            fontFamily: fonts.body,
            fontSize: 17,
            color: colors.ink,
          }}
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Send"
          disabled={busy || !text.trim()}
          onPress={send}
          style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center', opacity: busy || !text.trim() ? 0.45 : 1 }}
        >
          {busy ? <ActivityIndicator color={colors.onAccent} /> : <ArrowUp size={22} color={colors.onAccent} />}
        </Pressable>
      </View>
    </View>
  )
}

/** The ⋯ menu: profile or group, plans, sharing where you're meeting, safety, and block or report (as the web app's ChatSheet). */
function chatMenu(conversationId: number, other: Conversation, group: Group | null) {
  const isGroup = other.kind === 'group'
  const name = other.display_name
  const items: { label: string; run: () => void; danger?: boolean }[] = [
    isGroup ? { label: 'Group info', run: () => router.push(`/chats/groups/${other.group_id}` as Href) } : { label: 'View profile', run: () => router.push(`/member/${other.profile_id}` as Href) },
    ...(!isGroup && other.can_message ? [{ label: 'Plan a trip together', run: () => router.push(`/chats/plan-together/${other.profile_id}` as Href) }] : []),
    ...(isGroup && group && isTripGroup(group) ? [{ label: 'Plan board', run: () => router.push(`/chats/${conversationId}/plan` as Href) }] : []),
    { label: 'Share where you’re meeting', run: () => router.push(`/chats/${conversationId}/share` as Href) },
    { label: 'Meeting up safely', run: () => router.push('/meeting-safely') },
    ...(!isGroup && other.profile_id ? [{ label: `Block or report ${name}`, run: () => safetyMenu(other.profile_id!, name), danger: true }] : []),
  ]
  ActionSheetIOS.showActionSheetWithOptions({ options: [...items.map((i) => i.label), 'Cancel'], cancelButtonIndex: items.length, destructiveButtonIndex: items.findIndex((i) => i.danger) }, (i) =>
    items[i]?.run(),
  )
}

/** Under a group chat's name: the plan board and everyone's dates for a trip group, and who's in it. */
function GroupOptions({
  conversationId,
  groupId,
  group,
  datesOpen,
  onDates,
  me,
}: {
  conversationId: number
  groupId: number
  group: Group | null
  datesOpen: boolean
  onDates: () => void
  me: string
}) {
  const trip = group && isTripGroup(group) ? group : null
  const pill = (label: string, onPress: () => void, on = false) => (
    <Pressable
      key={label}
      accessibilityRole="button"
      onPress={() => {
        tap()
        onPress()
      }}
      style={{
        paddingHorizontal: 14,
        paddingVertical: 8,
        borderRadius: radius.pill,
        borderWidth: 1,
        borderColor: on ? colors.accent : colors.line,
        backgroundColor: on ? colors.accentTint : colors.card,
      }}
    >
      <Text style={{ fontFamily: fonts.semibold, fontSize: 14, color: on ? colors.accentDeep : colors.ink }}>{label}</Text>
    </Pressable>
  )
  return (
    <View style={{ borderBottomWidth: 1, borderBottomColor: colors.line, backgroundColor: colors.paper }}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space[2], paddingHorizontal: space[4], paddingVertical: space[2] }}>
        {trip && pill('Plan board', () => router.push(`/chats/${conversationId}/plan` as Href))}
        {trip && pill('Check dates', onDates, datesOpen)}
        {pill('Members', () => router.push(`/chats/groups/${groupId}` as Href))}
        {group && !trip && group.i_own && pill('Make it a trip', () => router.push(`/chats/groups/${groupId}?trip=1` as Href))}
      </ScrollView>
      {trip && datesOpen && <GroupDatesView group={trip} me={me} />}
    </View>
  )
}

function GroupDatesView({ group, me }: { group: Group & { city: string; start_date: string; end_date: string }; me: string }) {
  const [dates, setDates] = useState<GroupDates[] | null>(null)
  useEffect(() => {
    groupDates(group.id).then(setDates, () => setDates([]))
  }, [group.id])
  if (!dates) return <Text style={[kit.hint, { padding: space[4] }]}>Loading everyone’s dates…</Text>
  const mine = dates.find((d) => d.profile_id === me)
  const others = dates.filter((d) => d.profile_id !== me).map((d) => ({ start: d.start_date, end: d.end_date, name: d.display_name }))
  return (
    <View style={{ paddingHorizontal: space[4], paddingBottom: space[3], gap: space[2] }}>
      <DateOverlap city={group.city} mine={mine ? { start: mine.start_date, end: mine.end_date } : { start: group.start_date, end: group.end_date }} others={others} />
      {others.length === 0 && <EmptyNote icon={<CalendarDays size={18} color={colors.inkSoft} />}>No one else has added their dates for {group.city} yet.</EmptyNote>}
    </View>
  )
}

/** A first message for a new group: who you are and where from. They can change it before sending. */
function helloText(name?: string | null, home?: string | null, city?: string | null) {
  const me = name ? `I’m ${name}${home ? ` from ${home}` : ''}` : 'I’ve just joined'
  return `Hi everyone, ${me}. ${city ? `Really looking forward to ${city}!` : 'Looking forward to getting to know you all!'}`
}

/** "Before you meet": four short tips, until they close it. */
function GuideCard() {
  const [show, setShow] = useState(() => !guideSeen())
  if (!show) return null
  return (
    <View style={{ backgroundColor: colors.goldTint, borderRadius: radius.md, padding: space[4], gap: space[2] }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space[2] }}>
        <ShieldCheck size={22} color={colors.goldInk} />
        <Text style={[kit.p, kit.strong, { flex: 1 }]}>Before you meet</Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Got it, hide these tips"
          hitSlop={10}
          onPress={() => {
            markGuideSeen()
            setShow(false)
          }}
        >
          <X size={20} color={colors.inkSoft} />
        </Pressable>
      </View>
      {['Video call first', 'Meet somewhere busy, in daylight', 'Tell someone you trust', 'Never send money'].map((t) => (
        <Text key={t} style={kit.p}>
          • {t}
        </Text>
      ))}
      <Button kind="link" title="Read the full guide" style={{ alignItems: 'flex-start', paddingHorizontal: 0 }} onPress={() => router.push('/meeting-safely')} />
    </View>
  )
}

/** Trips being planned with this person, at the top of your chat with them. */
function TripsTogether({ profileId, name, canPlan }: { profileId: string; name: string; canPlan: boolean }) {
  const [trips, setTrips] = useState<TripTogether[]>([])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const load = useCallback(() => tripsTogether(profileId).then(setTrips, () => undefined), [profileId])
  useEffect(() => {
    void load()
  }, [load])

  async function answer(t: TripTogether, yes: boolean) {
    setBusy(true)
    setError(null)
    try {
      await respondToInvite(t.group_id, yes)
      await load()
    } catch (e) {
      setError(messageOf(e))
    } finally {
      setBusy(false)
    }
  }

  if (!trips.length)
    return canPlan ? (
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space[3], backgroundColor: colors.card, borderRadius: radius.md, borderWidth: 1, borderColor: colors.line, padding: space[3] }}>
        <Text style={[kit.p, { flex: 1 }]}>Going somewhere together?</Text>
        <Button kind="secondary" title="Plan a trip together" style={{ minHeight: 40 }} onPress={() => router.push(`/chats/plan-together/${profileId}` as Href)} />
      </View>
    ) : null

  return (
    <>
      {trips.map((t) => (
        <View key={t.group_id} style={{ backgroundColor: colors.card, borderRadius: radius.md, borderWidth: 1, borderColor: colors.line, padding: space[3], gap: space[3] }}>
          <View style={{ flexDirection: 'row', gap: space[3], alignItems: 'center' }}>
            <CityPhoto city={t.city} width={96} code style={{ width: 48, height: 48, borderRadius: radius.sm }} />
            <Text style={[kit.p, { flex: 1 }]}>
              {t.my_status === 'invited'
                ? `${name} would like to plan a trip to ${t.city} together, ${shortDates(t.start_date, t.end_date)}.`
                : t.their_status === 'invited'
                  ? `Waiting for ${name} to join your ${t.city} trip, ${shortDates(t.start_date, t.end_date)}.`
                  : `Your ${t.city} trip together, ${shortDates(t.start_date, t.end_date)}.`}
            </Text>
          </View>
          {t.my_status === 'invited' ? (
            <View style={{ flexDirection: 'row', gap: space[3] }}>
              <Button kind="secondary" flex title="Not now" disabled={busy} onPress={() => void answer(t, false)} />
              <Button flex title={busy ? 'Joining…' : 'Join'} disabled={busy} onPress={() => void answer(t, true)} />
            </View>
          ) : (
            t.conversation_id && <Button title="Plan board" onPress={() => router.push(`/chats/${t.conversation_id}/plan` as Href)} />
          )}
        </View>
      ))}
      <Notice text={error} />
    </>
  )
}

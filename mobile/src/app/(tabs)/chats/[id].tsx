// One chat. New messages arrive live (Supabase Realtime), with a check every few seconds as a safety net.
// The iPhone version of the web app's Chat screen, using the same data code (../app/src/lib/chat.ts).
import { router, Stack, useLocalSearchParams } from 'expo-router'
import { useHeaderHeight } from 'expo-router/react-navigation'
import { ArrowUp, Ellipsis } from 'lucide-react-native'
import { useCallback, useEffect, useRef, useState } from 'react'
import { ActivityIndicator, FlatList, KeyboardAvoidingView, Pressable, Text, TextInput, View } from 'react-native'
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
import { messageOf } from '@lib/errors'
import { useSession } from '@lib/session-context'
import { refreshTabCounts } from '@lib/tabCounts'
import { Avatar, Button, Loading, Notice, P, s as kit, tap } from '../../../ui/kit'
import { onBlocked, safetyMenu } from '../../../ui/safety'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { colors, fonts, radius, space } from '../../../theme'
import { useHideTabBar } from '../../../ui/tabbar'

type Row = { key: string; day: string } | { key: string; message: Message; lastOfRun: boolean }

export default function Chat() {
  const conversationId = Number(useLocalSearchParams<{ id: string }>().id)
  const { session } = useSession()
  const me = session!.user.id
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
        if (found?.kind === 'group') void conversationSenders(conversationId).then(setSenders)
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
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: space[2] }}>
              <Avatar name={other.display_name} path={other.photo_path} size={30} rounded={15} />
              <Text style={{ fontFamily: fonts.semibold, fontSize: 17, color: colors.ink }}>{other.display_name}</Text>
            </View>
          ),
          headerRight:
            group || !other.profile_id
              ? undefined
              : () => (
                  <Pressable accessibilityRole="button" accessibilityLabel={`Block or report ${other.display_name}`} hitSlop={10} onPress={() => safetyMenu(other.profile_id!, other.display_name)}>
                    <Ellipsis size={22} color={colors.inkSoft} />
                  </Pressable>
                ),
        }}
      />
      <FlatList
        inverted
        data={rows}
        keyExtractor={(r) => r.key}
        contentContainerStyle={{ padding: space[4], gap: 6 }}
        keyboardDismissMode="interactive"
        onEndReached={() => more && void loadEarlier()}
        ListFooterComponent={
          more ? (
            <ActivityIndicator color={colors.muted} />
          ) : messages.length === 0 && !group ? (
            <P muted style={{ textAlign: 'center' }}>
              You’re connected. Say hello!
            </P>
          ) : undefined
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
        <Composer conversationId={conversationId} name={group ? 'the group' : other.display_name} onSent={add} />
      ) : (
        <View style={{ padding: space[4] }}>
          <Notice kind="info" text="This conversation has ended. You can still read it." />
        </View>
      )}
    </KeyboardAvoidingView>
  )
}

function Composer({ conversationId, name, onSent }: { conversationId: number; name: string; onSent: (m: Message[]) => void }) {
  const [text, setText] = useState('')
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

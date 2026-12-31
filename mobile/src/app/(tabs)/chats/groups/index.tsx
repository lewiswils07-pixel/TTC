// Travel groups: invites waiting for you, your groups and their chats, a way to start one, and groups to join
// (as the web app's /groups).
import { router, useFocusEffect, useLocalSearchParams, type Href } from 'expo-router'
import { UsersRound } from 'lucide-react-native'
import { useCallback, useState } from 'react'
import { Pressable, Text, View } from 'react-native'
import { peek, remember } from '@lib/cache'
import { listTime, myConversations, type Conversation } from '@lib/chat'
import { shortDates, tripDates } from '@lib/dates'
import { messageOf } from '@lib/errors'
import { groupsICanStart, isTripGroup, myGroups, respondToInvite, type Group } from '@lib/groups'
import { OpenGroups } from '../../../../screens/groups/open'
import { PopularGroups, SuggestedGroups } from '../../../../screens/groups/suggested'
import { GroupTile } from '../../../../screens/groups/tile'
import { colors, fonts, space } from '../../../../theme'
import { ChatNav } from '../../../../ui/chatnav'
import { Button, Card, Empty, Label, Loading, Notice, P, Page, s as kit, tap } from '../../../../ui/kit'

export default function Groups() {
  const params = useLocalSearchParams<{ done?: string }>()
  const [groups, setGroups] = useState<Group[] | null | undefined>(() => peek('groups'))
  const [canStart, setCanStart] = useState(() => peek<number>('canStart') ?? 0)
  const [conversations, setConversations] = useState<Conversation[] | null | undefined>(() => peek('conversations'))
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState<number | null>(null)
  const [done, setDone] = useState<string | null>(params.done ?? null)

  const load = useCallback(
    () =>
      Promise.all([
        remember('groups', myGroups()),
        remember(
          'canStart',
          groupsICanStart().catch(() => 0),
        ),
      ]).then(
        ([g, n]) => {
          setGroups(g)
          setCanStart(n)
        },
        (e) => setError(messageOf(e)),
      ),
    [],
  )
  useFocusEffect(
    useCallback(() => {
      void load()
      remember('conversations', myConversations()).then(setConversations, () => undefined)
    }, [load]),
  )

  async function answer(g: Group, accept: boolean) {
    setBusy(g.id)
    setError(null)
    try {
      await respondToInvite(g.id, accept)
      setDone(accept ? `You’ve joined ${g.name}.` : `You said no thanks to ${g.name}.`)
      await load()
    } catch (e) {
      setError(messageOf(e))
    } finally {
      setBusy(null)
    }
  }

  const invites = groups?.filter((g) => g.my_status === 'invited') ?? []
  const joined = groups?.filter((g) => g.my_status === 'joined') ?? []
  const chats = new Map((conversations ?? []).map((c) => [c.id, c]))

  return (
    <>
      <Page>
        <ChatNav current="groups" />
        {groups === undefined && !error && <Loading label="Loading your groups…" />}
        <Notice text={error} />
        <Notice text={done} kind="success" />
        {invites.length > 0 && (
          <>
            <Label>Invites for you</Label>
            {invites.map((g) => (
              <Card key={g.id} style={{ gap: space[3] }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: space[3] }}>
                  <GroupTile group={g} />
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text style={[kit.p, kit.strong]}>{g.name}</Text>
                    <Text style={kit.hint}>
                      {g.owner_name} invited you{isTripGroup(g) ? ` · ${shortDates(g.start_date, g.end_date)}` : ''} · {g.members} {g.members === 1 ? 'member' : 'members'}
                    </Text>
                  </View>
                </View>
                <View style={{ flexDirection: 'row', gap: space[3] }}>
                  <Button kind="secondary" flex title="Not now" disabled={busy === g.id} onPress={() => void answer(g, false)} />
                  <Button flex title="Join group" disabled={busy === g.id} onPress={() => void answer(g, true)} />
                </View>
                <Button kind="link" title="See who’s in it" onPress={() => router.push(`/chats/groups/${g.id}` as Href)} />
              </Card>
            ))}
          </>
        )}
        <Label>Your groups</Label>
        {groups === undefined ? null : joined.length === 0 ? (
          <Empty title="No groups yet" text="Join one below, or start your own." icon={<UsersRound size={16} color={colors.ink} />} />
        ) : (
          <Card style={{ padding: 0 }}>
            {joined.map((g, i) => {
              const chat = g.conversation_id ? chats.get(g.conversation_id) : undefined
              const last = chat?.last_body
                ? `${chat.last_mine ? 'You' : (chat.last_sender ?? 'Someone')}: ${chat.last_body}`
                : isTripGroup(g)
                  ? `${g.city} · ${tripDates(g.start_date, g.end_date)}`
                  : `${g.members} ${g.members === 1 ? 'member' : 'members'}`
              return (
                <Pressable
                  key={g.id}
                  accessibilityRole="button"
                  onPress={() => {
                    tap()
                    router.push((g.conversation_id ? `/chats/${g.conversation_id}` : `/chats/groups/${g.id}`) as Href)
                  }}
                  style={({ pressed }) => [
                    { flexDirection: 'row', alignItems: 'center', gap: space[3], padding: space[3] },
                    i > 0 && { borderTopWidth: 1, borderTopColor: colors.line },
                    pressed && { backgroundColor: colors.paperTint },
                  ]}
                >
                  <GroupTile group={g} />
                  <View style={{ flex: 1, gap: 2 }}>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: space[2] }}>
                      <Text style={[kit.p, kit.strong, { flex: 1 }]} numberOfLines={1}>
                        {g.name}
                      </Text>
                      {chat?.last_body && <Text style={kit.hint}>{listTime(chat.last_at)}</Text>}
                    </View>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: space[2] }}>
                      <Text style={[kit.hint, { flex: 1 }, !!chat?.unread && { color: colors.ink, fontFamily: fonts.semibold }]} numberOfLines={1}>
                        {last}
                      </Text>
                      {!!chat?.unread && <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: colors.accent }} accessibilityLabel={`${chat.unread} unread`} />}
                    </View>
                  </View>
                </Pressable>
              )
            })}
          </Card>
        )}
        {canStart > 0 && <Button kind="secondary" title="Start a group" onPress={() => router.push('/chats/groups/new')} />}
        <SuggestedGroups joined={joined.filter((g) => g.club).length} />
        <OpenGroups />
        <PopularGroups canStart={canStart > 0} />
        {canStart === 0 && joined.some((g) => g.i_own) && <P muted>You can start another group once you leave one or its trip is over.</P>}
      </Page>
    </>
  )
}

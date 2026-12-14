// Chats: requests waiting for you, your conversations, then connections you haven't said hello to yet.
// The iPhone version of the web app's Messages and Connections screens.
import { router, Stack, useFocusEffect } from 'expo-router'
import { useCallback, useEffect, useState } from 'react'
import { Pressable, RefreshControl, ScrollView, Text, View } from 'react-native'
import { peek, remember } from '@lib/cache'
import { listTime, myConversations, type Conversation } from '@lib/chat'
import { myConnections, type Connection } from '@lib/connections'
import { messageOf } from '@lib/errors'
import { homeLabel } from '@lib/matching'
import { ageLabel } from '@lib/options'
import { Avatar, Button, Card, Empty, Label, Loading, Notice, P, s as kit } from '../../../ui/kit'
import { onBlocked } from '../../../ui/safety'
import { go } from '../../../ui/links'
import { colors, fonts, space } from '../../../theme'

export default function Chats() {
  const [chats, setChats] = useState<Conversation[] | null | undefined>(() => peek('conversations'))
  const [connections, setConnections] = useState<Connection[] | null>(() => peek('connections') ?? null)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [refreshing, setRefreshing] = useState(false)

  const load = useCallback(
    () =>
      Promise.all([remember('conversations', myConversations()), remember('connections', myConnections())]).then(
        ([c, k]) => {
          setChats(c)
          setConnections(k)
          setError(null)
        },
        (e) => setError(messageOf(e)),
      ),
    [],
  )
  // Fresh every time the tab is opened, so new messages and requests show.
  useFocusEffect(
    useCallback(() => {
      void load()
    }, [load]),
  )
  useEffect(
    () =>
      onBlocked((_id, message) => {
        setNotice(message)
        void load()
      }),
    [load],
  )

  const active = chats?.filter((c) => c.kind === 'direct' && c.last_body) ?? []
  const groupUnread = chats?.filter((c) => c.kind !== 'direct' && c.unread > 0).length ?? 0
  const received = connections?.filter((c) => c.status === 'pending' && c.direction === 'received') ?? []
  const chatFor = new Map((chats ?? []).flatMap((x) => (x.kind === 'direct' && x.profile_id ? [[x.profile_id, x] as const] : [])))
  const quiet = connections?.filter((c) => c.status === 'accepted' && !chatFor.get(c.profile_id)?.last_body) ?? []

  return (
    <>
      <Stack.Screen options={{ title: 'Chats', headerLargeTitleEnabled: true }} />
      <ScrollView
        style={kit.page}
        contentContainerStyle={kit.pageInner}
        contentInsetAdjustmentBehavior="automatic"
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true)
              void load().finally(() => setRefreshing(false))
            }}
          />
        }
      >
        <Notice kind="success" text={notice} />
        <Notice text={error} />
        {chats === undefined && !error && <Loading label="Loading your chats…" />}

        <Card style={{ padding: 0 }}>
          <Pressable accessibilityRole="button" onPress={() => router.push('/chats/requests')} style={({ pressed }) => [kit.row, pressed && { backgroundColor: colors.paperTint }]}>
            <View style={{ flex: 1 }}>
              <Text style={kit.rowTitle}>Requests</Text>
              <Text style={kit.hint}>{received.length ? 'Members who’d like to connect with you' : 'No requests right now'}</Text>
            </View>
            {received.length > 0 && (
              <View style={{ minWidth: 26, height: 26, borderRadius: 13, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 8 }}>
                <Text style={{ color: colors.onAccent, fontFamily: fonts.bold }}>{received.length}</Text>
              </View>
            )}
            <Text style={kit.chevron}>›</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            onPress={() => router.push('/chats/groups')}
            style={({ pressed }) => [kit.row, { borderTopWidth: 1, borderTopColor: colors.line }, pressed && { backgroundColor: colors.paperTint }]}
          >
            <View style={{ flex: 1 }}>
              <Text style={kit.rowTitle}>Travel groups</Text>
              <Text style={kit.hint}>{groupUnread ? `${groupUnread} with new messages` : 'Your groups, invites and groups to join'}</Text>
            </View>
            {groupUnread > 0 && <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: colors.accent }} />}
            <Text style={kit.chevron}>›</Text>
          </Pressable>
        </Card>

        {chats !== undefined && active.length === 0 && quiet.length === 0 && (
          <Empty title="No chats yet" text="When you connect with someone and say hello, your conversation will appear here.">
            <Button title="See who’s going" onPress={() => router.navigate('/trips')} style={{ alignSelf: 'stretch' }} />
          </Empty>
        )}

        {active.length > 0 && (
          <Card style={{ padding: 0 }}>
            {active.map((c, i) => (
              <Pressable
                key={c.id}
                accessibilityRole="button"
                accessibilityHint={c.unread ? `${c.unread} unread` : undefined}
                onPress={() => router.push({ pathname: '/chats/[id]', params: { id: String(c.id) } })}
                style={({ pressed }) => [kit.row, i < active.length - 1 && kit.rowLine, pressed && { backgroundColor: colors.paperTint }]}
              >
                <Avatar name={c.display_name} path={c.photo_path} />
                <View style={{ flex: 1, gap: 2 }}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: space[2] }}>
                    <Text style={[kit.rowTitle, c.unread > 0 && { fontFamily: fonts.bold }]} numberOfLines={1}>
                      {c.display_name}
                    </Text>
                    <Text style={kit.hint}>{listTime(c.last_at)}</Text>
                  </View>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: space[2] }}>
                    <Text style={[kit.hint, { flex: 1 }, c.unread > 0 && { color: colors.ink }]} numberOfLines={1}>
                      {c.last_mine ? 'You: ' : ''}
                      {c.last_body}
                    </Text>
                    {c.unread > 0 && <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: colors.accent }} />}
                  </View>
                </View>
              </Pressable>
            ))}
          </Card>
        )}

        {quiet.length > 0 && (
          <>
            <Label>Other connections</Label>
            <P muted>
              You’re connected but haven’t chatted yet. Before you meet, read our tips for{' '}
              <Text style={{ color: colors.accent, textDecorationLine: 'underline' }} onPress={() => go('/meeting-safely')}>
                meeting up safely
              </Text>
              .
            </P>
            <Card style={{ padding: 0 }}>
              {quiet.map((c, i) => {
                const chat = chatFor.get(c.profile_id)
                return (
                  <View key={c.id} style={[kit.row, i < quiet.length - 1 && kit.rowLine]}>
                    <Avatar name={c.display_name} path={c.photo_path} />
                    <View style={{ flex: 1 }}>
                      <Text style={kit.rowTitle}>{c.display_name}</Text>
                      <Text style={kit.hint}>{[c.birth_year && ageLabel(c.birth_year), homeLabel(c)].filter(Boolean).join(' · ')}</Text>
                    </View>
                    {chat ? (
                      <Button
                        title="Say hello"
                        accessibilityLabel={`Say hello to ${c.display_name}`}
                        style={{ minHeight: 40, paddingHorizontal: space[4] }}
                        onPress={() => router.push({ pathname: '/chats/[id]', params: { id: String(chat.id) } })}
                      />
                    ) : (
                      <Text style={kit.hint}>Setting up…</Text>
                    )}
                  </View>
                )
              })}
            </Card>
          </>
        )}
      </ScrollView>
    </>
  )
}

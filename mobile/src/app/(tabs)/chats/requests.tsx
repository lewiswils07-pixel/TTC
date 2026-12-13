// Requests: members who'd like to connect with you, with their note, Accept or Not now.
import { router, Stack } from 'expo-router'
import { Ellipsis, Plane } from 'lucide-react-native'
import { useCallback, useEffect, useState } from 'react'
import { Pressable, Text, View } from 'react-native'
import { keep, peek, remember } from '@lib/cache'
import { myConnections, respondToRequest, type Connection } from '@lib/connections'
import { monthName } from '@lib/dates'
import { messageOf } from '@lib/errors'
import { homeLabel } from '@lib/matching'
import { ageLabel } from '@lib/options'
import { loadRequests, requestsLeftText } from '@lib/plan'
import { refreshTabCounts } from '@lib/tabCounts'
import { Avatar, Button, Card, Empty, H2, Loading, Notice, P, Page, s as kit } from '../../../ui/kit'
import { onBlocked, safetyMenu } from '../../../ui/safety'
import { openWeb } from '../../../ui/web'
import { colors, fonts, space } from '../../../theme'

export default function Requests() {
  const [items, setItems] = useState<Connection[] | null>(() => peek('connections') ?? null)
  const [left, setLeft] = useState('')
  const [busy, setBusy] = useState<number | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [status, setStatus] = useState<string | null>(null)
  const load = useCallback(() => remember('connections', myConnections()).then(setItems, (e) => setError(messageOf(e))), [])
  useEffect(() => {
    void load()
    void loadRequests().then(
      (r) => setLeft(requestsLeftText(r)),
      () => undefined,
    )
  }, [load])
  useEffect(
    () =>
      onBlocked((_id, message) => {
        setStatus(message)
        void load()
      }),
    [load],
  )

  async function answer(c: Connection, accept: boolean) {
    setBusy(c.id)
    setError(null)
    try {
      await respondToRequest(c.id, accept)
      setStatus(accept ? `You’re now connected with ${c.display_name}.` : `You said no thanks to ${c.display_name}.`)
      refreshTabCounts()
      const fresh = await myConnections()
      keep('connections', fresh)
      setItems(fresh)
    } catch (e) {
      setError(messageOf(e))
    } finally {
      setBusy(null)
    }
  }

  const received = items?.filter((c) => c.status === 'pending' && c.direction === 'received') ?? []
  return (
    <>
      <Stack.Screen options={{ title: 'Requests' }} />
      <Page>
        <Notice kind="success" text={status} />
        <Notice text={error} />
        {!items && !error && <Loading label="Loading your requests…" />}
        {items && received.length > 0 && <P muted>Members who’d like to connect with you.</P>}
        {items && received.length === 0 && (
          <Empty title="No requests right now" text="When a member asks to connect, you’ll see it here. Adding a trip helps people find you.">
            <Button title="Add a trip" onPress={() => openWeb('/trips/new')} style={{ alignSelf: 'stretch' }} />
            <Button kind="secondary" title="Back to your chats" onPress={() => router.back()} style={{ alignSelf: 'stretch' }} />
          </Empty>
        )}
        {received.map((c) => (
          <Card key={c.id} style={{ padding: 0, overflow: 'hidden' }}>
            {c.trip_city && (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: space[2], backgroundColor: colors.accentTint, paddingHorizontal: space[4], paddingVertical: space[3] }}>
                <Plane size={18} color={colors.accent} />
                <Text style={kit.strong}>
                  Also going to {c.trip_city}
                  {c.trip_start ? ` in ${monthName(c.trip_start)}` : ''}
                </Text>
              </View>
            )}
            <View style={{ padding: space[4], gap: space[4] }}>
              <View style={{ flexDirection: 'row', gap: space[3], alignItems: 'center' }}>
                <Avatar name={c.display_name} path={c.photo_path} size={64} />
                <View style={{ flex: 1 }}>
                  <H2 style={{ fontSize: 22 }}>
                    {c.display_name}
                    {c.birth_year ? `, ${ageLabel(c.birth_year)}` : ''}
                  </H2>
                  {homeLabel(c) && <P muted>{homeLabel(c)}</P>}
                </View>
                <Pressable accessibilityRole="button" accessibilityLabel={`Block or report ${c.display_name}`} hitSlop={10} onPress={() => safetyMenu(c.profile_id, c.display_name)}>
                  <Ellipsis size={22} color={colors.inkSoft} />
                </Pressable>
              </View>
              {c.note && <P style={{ fontFamily: fonts.serif, fontSize: 19 }}>“{c.note}”</P>}
              <View style={{ flexDirection: 'row', gap: space[3] }}>
                <Button flex kind="secondary" title="Not now" disabled={busy === c.id} onPress={() => answer(c, false)} />
                <Button flex title="Accept" busy={busy === c.id} onPress={() => answer(c, true)} />
              </View>
            </View>
          </Card>
        ))}
        {!!left && <P muted>{left}</P>}
      </Page>
    </>
  )
}

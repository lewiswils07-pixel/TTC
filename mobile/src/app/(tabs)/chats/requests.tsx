// Requests: members who'd like to connect with you (their note, what you share, Accept or Not now),
// then requests you've sent that are waiting for a reply. Same wording as the web app's Connections.tsx.
import { router } from 'expo-router'
import { ChevronDown, Ellipsis, Plane, UserPlus } from 'lucide-react-native'
import { useCallback, useEffect, useState } from 'react'
import { Alert, Pressable, Text, View } from 'react-native'
import { keep, peek, remember } from '@lib/cache'
import { loadCard, type CardAnswer } from '@lib/card'
import { myConnections, respondToRequest, withdrawRequest, type Connection } from '@lib/connections'
import { monthName } from '@lib/dates'
import { messageOf } from '@lib/errors'
import { homeLabel } from '@lib/matching'
import { loadExtras, whatWeShare, type MemberExtras } from '@lib/member'
import { ageLabel } from '@lib/options'
import { hasPlus, loadRequests, requestsLeftText } from '@lib/plan'
import { myBlocks } from '@lib/safety'
import { useSession } from '@lib/session-context'
import { refreshTabCounts } from '@lib/tabCounts'
import { useMyProfile } from '@lib/useMyProfile'
import { CardBack } from '../../../ui/extras'
import { Avatar, Button, Card, Empty, H2, Label, Loading, Notice, P, Page, Row, s as kit } from '../../../ui/kit'
import { ChatNav } from '../../../ui/chatnav'
import { WhatYouShare } from '../../../ui/person'
import { onBlocked, safetyMenu } from '../../../ui/safety'
import { go } from '../../../ui/links'
import { colors, fonts, space } from '../../../theme'

export default function Requests() {
  const [items, setItems] = useState<Connection[] | null>(() => peek('connections') ?? null)
  const [left, setLeft] = useState('')
  const [busy, setBusy] = useState<number | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [status, setStatus] = useState<string | null>(null)
  const [plus, setPlus] = useState(false)
  const [blockedCount, setBlockedCount] = useState(0)
  const { session } = useSession()
  const mine = useMyProfile(session!.user.id).data?.profile
  const load = useCallback(() => {
    void myBlocks().then(
      (b) => setBlockedCount(b?.length ?? 0),
      () => undefined,
    )
    return remember('connections', myConnections()).then(setItems, (e) => setError(messageOf(e)))
  }, [])
  useEffect(() => {
    void load()
    void hasPlus().then(setPlus)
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

  async function act(c: Connection, action: () => Promise<void>, message: string) {
    setBusy(c.id)
    setError(null)
    try {
      await action()
      setStatus(message)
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

  const answer = (c: Connection, accept: boolean) => act(c, () => respondToRequest(c.id, accept), accept ? `You’re now connected with ${c.display_name}.` : `You said no thanks to ${c.display_name}.`)
  const withdraw = (c: Connection) =>
    Alert.alert(`Withdraw your request to ${c.display_name}?`, 'It still counts towards this week’s requests.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Withdraw request', style: 'destructive', onPress: () => void act(c, () => withdrawRequest(c.id), `Request to ${c.display_name} withdrawn.`) },
    ])

  const received = items?.filter((c) => c.status === 'pending' && c.direction === 'received') ?? []
  const sent = items?.filter((c) => c.status === 'pending' && c.direction === 'sent') ?? []
  return (
    <>
      <Page>
        <ChatNav current="requests" requests={items ? received.length : undefined} />
        <Notice kind="success" text={status} />
        <Notice text={error} />
        {!items && !error && <Loading label="Loading your requests…" />}
        {items && received.length > 0 && <P muted>Members who’d like to connect with you.</P>}
        {items && received.length === 0 && (
          <Empty title="No requests right now" text="When a member asks to connect, you’ll see it here. Adding a trip helps people find you." icon={<UserPlus size={16} color={colors.ink} />}>
            <Button title="Add a trip" onPress={() => go('/trips/new')} />
            <Button kind="secondary" title="Back to your chats" onPress={() => router.dismissTo('/chats')} />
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
              <RequestShare profileId={c.profile_id} name={c.display_name} mine={mine} plus={plus} />
              {c.note && <P style={{ fontFamily: fonts.serif, fontSize: 19 }}>“{c.note}”</P>}
              <View style={{ flexDirection: 'row', gap: space[3] }}>
                <Button flex kind="secondary" title="Not now" disabled={busy === c.id} onPress={() => answer(c, false)} />
                <Button flex title="Accept" busy={busy === c.id} onPress={() => answer(c, true)} />
              </View>
            </View>
          </Card>
        ))}
        {!!left && <P muted>{left}</P>}
        {sent.length > 0 && (
          <>
            <Label>Waiting for a reply</Label>
            {sent.map((c) => (
              <Card key={c.id} style={{ gap: space[3] }}>
                <View style={{ flexDirection: 'row', gap: space[3], alignItems: 'center' }}>
                  <Avatar name={c.display_name} path={c.photo_path} />
                  <View style={{ flex: 1 }}>
                    <Text style={kit.rowTitle}>{c.display_name}</Text>
                    <Text style={kit.hint}>{[c.birth_year && `Age ${ageLabel(c.birth_year)}`, homeLabel(c)].filter(Boolean).join(' · ')}</Text>
                  </View>
                  <Pressable accessibilityRole="button" accessibilityLabel={`Block or report ${c.display_name}`} hitSlop={10} onPress={() => safetyMenu(c.profile_id, c.display_name)}>
                    <Ellipsis size={22} color={colors.inkSoft} />
                  </Pressable>
                </View>
                {c.note && <P muted>{c.note}</P>}
                <Button kind="link" title="Withdraw request" disabled={busy === c.id} onPress={() => withdraw(c)} style={{ alignSelf: 'flex-start' }} />
              </Card>
            ))}
          </>
        )}
        {blockedCount > 0 && (
          <Card style={{ padding: 0, overflow: 'hidden' }}>
            <Row last title="Blocked members" detail={`${blockedCount} blocked`} onPress={() => router.push('/me/blocked')} />
          </Card>
        )}
      </Page>
    </>
  )
}

/** On a request: their one line, what you share, and their card for Sodalis+ members. No upgrade link on iPhone. */
function RequestShare({ profileId, name, mine, plus }: { profileId: string; name: string; mine: Parameters<typeof WhatYouShare>[0]['mine']; plus: boolean }) {
  const [extras, setExtras] = useState<MemberExtras | null>(null)
  const [shared, setShared] = useState<{ interests: string[]; places: string[] } | null>(null)
  const [answers, setAnswers] = useState<CardAnswer[] | 'error' | null>(null)
  const [open, setOpen] = useState(false)
  useEffect(() => {
    void loadExtras(profileId).then(setExtras)
    void whatWeShare(profileId).then(setShared)
  }, [profileId])
  useEffect(() => {
    if (open && answers === null)
      loadCard(profileId).then(
        (c) => setAnswers(c.card_answers),
        () => setAnswers('error'),
      )
  }, [open, answers, profileId])
  return (
    <>
      {extras?.headline && <P style={{ fontFamily: fonts.serif, fontSize: 19 }}>“{extras.headline}”</P>}
      <WhatYouShare person={{ shared_interests: shared?.interests ?? [], shared_places: shared?.places ?? [] }} extras={extras} mine={mine} />
      {plus && (
        <>
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ expanded: open }}
            onPress={() => setOpen(!open)}
            style={{ flexDirection: 'row', alignItems: 'center', gap: space[1], minHeight: 44 }}
          >
            <Text style={[kit.linkText, { textDecorationLine: 'none' }]}>{open ? 'Hide their card' : 'Read their card'}</Text>
            <ChevronDown size={18} color={colors.accent} style={open ? { transform: [{ rotate: '180deg' }] } : undefined} />
          </Pressable>
          {open && (answers === null ? <P muted>Loading their card…</P> : answers === 'error' ? <P muted>We couldn’t load this just now.</P> : <CardBack name={name} answers={answers} />)}
        </>
      )}
    </>
  )
}

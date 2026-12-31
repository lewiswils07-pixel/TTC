// Trips: your trips along the top, then the people going your way one at a time, with Connect or Not now.
// The iPhone version of the web app's Who's going (../app/src/routes/ForYou.tsx), using the same data code.
import { router, useFocusEffect, useLocalSearchParams, type Href } from 'expo-router'
import { ChevronRight, Ellipsis, Plane, Plus, SlidersHorizontal, Sparkles, UsersRound } from 'lucide-react-native'
import { useCallback, useEffect, useState } from 'react'
import { Pressable, RefreshControl, ScrollView, Text, View } from 'react-native'
import { peek, remember } from '@lib/cache'
import { sendRequest } from '@lib/connections'
import { monthName, shortDates } from '@lib/dates'
import { messageOf } from '@lib/errors'
import { groupsICanStart, myGroups, type Group } from '@lib/groups'
import { clearNotNow, forgetNotNow, loadFeed, NOT_NOW_DAYS, notNowIds, saveNotNow, sameTime, skipMember, skippedCount, unskipAll, unskipMember, type FeedPerson } from '@lib/feed'
import { fitWords } from '@lib/matching'
import { loadFirstDay, saveFirstDay } from '@lib/firstDay'
import { loadExtras, type MemberExtras } from '@lib/member'
import { stepLink } from '@lib/onboarding'
import { ageBand } from '@lib/options'
import { loadRequests, requestsLeftText } from '@lib/plan'
import { count, roughly, rules } from '@lib/rules'
import { useSession } from '@lib/session-context'
import { listMyTrips, type Trip } from '@lib/trips'
import { useMyProfile } from '@lib/useMyProfile'
import { Button, Card, Empty, Field, H2, Loading, Notice, P, s as kit, tap } from '../../../ui/kit'
import { CityPhoto } from '../../../ui/cityphoto'
import { Logo } from '../../../ui/logo'
import { PersonHead, WhatYouShare } from '../../../ui/person'
import { onBlocked, safetyMenu } from '../../../ui/safety'
import { go } from '../../../ui/links'
import { colors, fonts, radius, space } from '../../../theme'

type Requests = { left: number; limit: number; plus: boolean }

export default function WhosGoing() {
  const { session } = useSession()
  const me = session!.user.id
  const { data } = useMyProfile(me)
  const visible = useCallback(
    (list: FeedPerson[]) => {
      const hidden = notNowIds(me)
      return list.filter((p) => !hidden.has(p.profile_id))
    },
    [me],
  )
  const [people, setPeople] = useState<FeedPerson[] | null>(() => {
    const last = peek<FeedPerson[]>('feed')
    return last ? visible(last) : null
  })
  const [myTrips, setMyTrips] = useState<Trip[]>(() => peek<Trip[]>('myTrips') ?? [])
  const [requests, setRequests] = useState<Requests | null>(() => peek<Requests>('requests') ?? null)
  const [only, setOnly] = useState<string | null>(null)
  const [skipped, setSkipped] = useState(0)
  const [status, setStatus] = useState<{ text: string; undo?: FeedPerson } | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [refreshing, setRefreshing] = useState(false)

  const load = useCallback(async () => {
    try {
      const [list, saved, trips, reqs] = await Promise.all([
        remember('feed', loadFeed()),
        skippedCount(),
        remember(
          'myTrips',
          listMyTrips().then((t) => t ?? []),
        ),
        remember('requests', loadRequests()),
      ])
      const hidden = notNowIds(me)
      setSkipped(Math.max(saved, list.filter((p) => hidden.has(p.profile_id)).length))
      setPeople(visible(list))
      setMyTrips(trips)
      setRequests(reqs)
      setError(null)
    } catch (e) {
      setError(messageOf(e))
    }
  }, [me, visible])

  // Back from adding a trip or changing filters: show who's going now.
  useFocusEffect(
    useCallback(() => {
      void load()
    }, [load]),
  )
  // Opened from a trip page: just the people going there.
  const { trip: tripParam } = useLocalSearchParams<{ trip?: string }>()
  useEffect(() => {
    if (tripParam) setOnly(tripParam)
  }, [tripParam])
  useEffect(
    () =>
      onBlocked((id, message) => {
        setPeople((list) => list && list.filter((p) => p.profile_id !== id))
        setStatus({ text: message })
      }),
    [],
  )

  const gone = (p: FeedPerson, text: string, undo?: FeedPerson) => {
    setPeople((list) => list && list.filter((x) => x.profile_id !== p.profile_id))
    setStatus({ text, undo })
  }
  // Explain Connect and Not now under the buttons only until the member has used one (round 11: say it once).
  const [firstDay, setFirstDay] = useState(() => loadFirstDay(me))
  const firstTime = !firstDay.sent && !firstDay.passed
  function notNow(p: FeedPerson) {
    if (!firstDay.passed) setFirstDay(saveFirstDay(me, { passed: true }))
    saveNotNow(me, p.profile_id)
    void skipMember(p.profile_id)
    setSkipped((n) => n + 1)
    gone(p, `We won’t show ${p.display_name} again for ${roughly(NOT_NOW_DAYS)}.`, p)
  }
  function undo(p: FeedPerson) {
    forgetNotNow(me, p.profile_id)
    void unskipMember(p.profile_id)
    setSkipped((n) => Math.max(0, n - 1))
    setStatus(null)
    void load()
  }
  function showSkipped() {
    clearNotNow(me)
    setSkipped(0)
    setPeople(null)
    void unskipAll().then(load)
  }

  if (!data) return <Loading label="Finding who’s going…" />

  const placeOf = (t: FeedPerson['trips'][number]) => myTrips.find((m) => m.id === t.mine)?.city.name ?? t.city
  const going = (city: string) => (people ?? []).filter((p) => p.trips.some((t) => placeOf(t) === city))
  const places = [...new Set([...myTrips.map((t) => t.city.name), ...(people ?? []).flatMap((p) => p.trips.map(placeOf))])]
  const trips = places.map((city) => ({ city, people: going(city) })).filter((g) => g.people.length || myTrips.some((t) => t.city.name === g.city))
  const deck = (only ? going(only) : people) ?? []
  const person = deck[0]
  const tripFor = (p: FeedPerson) => (only ? p.trips.find((t) => placeOf(t) === only) : (sameTime(p) ?? p.trips[0]))
  const myHome = data.profile.home_city?.name ?? null

  return (
    <>
      <ScrollView
        style={kit.page}
        contentContainerStyle={kit.pageInner}
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled"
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
        {/* The logo and Filters along the top, as on the web app (Lewis, 30 Dec: the same on both). */}
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Logo height={40} />
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              tap()
              go('/filters')
            }}
            style={({ pressed }) => [
              {
                flexDirection: 'row',
                alignItems: 'center',
                gap: 8,
                height: 44,
                paddingHorizontal: space[4],
                borderRadius: radius.md,
                borderWidth: 1,
                borderColor: colors.line,
                backgroundColor: colors.card,
              },
              pressed && { opacity: 0.7 },
            ]}
          >
            <SlidersHorizontal size={18} color={colors.ink} />
            <Text style={{ fontFamily: fonts.semibold, fontSize: 16, color: colors.ink }}>Filters</Text>
          </Pressable>
        </View>
        {status && (
          <View accessibilityLiveRegion="polite" style={{ flexDirection: 'row', alignItems: 'center', gap: space[3], backgroundColor: colors.ink, borderRadius: radius.md, padding: space[3] }}>
            <Text style={[kit.p, { color: '#FFF', flex: 1, fontSize: 15 }]}>{status.text}</Text>
            {status.undo && (
              <Pressable accessibilityRole="button" onPress={() => undo(status.undo!)}>
                <Text style={{ color: colors.brandGold, fontFamily: fonts.bold }}>Undo</Text>
              </Pressable>
            )}
          </View>
        )}
        <Notice text={error && `We couldn’t load this just now. ${error}`} />
        {!people && !error && <Loading label="Finding who’s going…" />}

        {people && requests && (
          <>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <H2>Your trips</H2>
              <View style={{ flexDirection: 'row' }}>
                {myTrips.length > 0 && <Button kind="plain" title="See all" onPress={() => router.push('/trips/mine')} />}
                <Button kind="plain" title="Add a trip" icon={<Plus size={17} color={colors.accent} strokeWidth={2.4} />} onPress={() => go('/trips/new')} />
              </View>
            </View>
            {trips.length > 0 ? (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ gap: space[3], paddingRight: space[4] }}
                style={{ marginHorizontal: -space[4], paddingLeft: space[4] }}
              >
                {trips.map((g) => {
                  const mine = myTrips.find((t) => t.city.name === g.city)
                  const current = only === g.city
                  const band = ageBand(g.people.map((p) => p.birth_year))
                  return (
                    <Pressable
                      key={g.city}
                      accessibilityRole="button"
                      accessibilityState={{ selected: current }}
                      accessibilityHint={g.people.length ? `${g.people.length} to meet` : undefined}
                      onPress={() => {
                        tap()
                        setOnly(current ? null : g.city)
                      }}
                      style={({ pressed }) => [
                        {
                          flexDirection: 'row',
                          alignItems: 'center',
                          gap: space[3],
                          padding: space[2],
                          paddingRight: space[4],
                          borderRadius: radius.md,
                          borderWidth: current ? 2 : 1,
                          borderColor: current ? colors.accent : colors.line,
                          backgroundColor: colors.card,
                        },
                        pressed && { transform: [{ scale: 0.98 }] },
                      ]}
                    >
                      <CityPhoto city={g.city} width={120} code style={{ width: 56, height: 56, borderRadius: 10, backgroundColor: colors.accentDeep }} />
                      <View style={{ gap: 2 }}>
                        <Text style={{ fontFamily: fonts.semibold, fontSize: 16, color: colors.ink }}>{g.city}</Text>
                        <Text style={kit.hint}>
                          {mine ? shortDates(mine.start_date, mine.end_date) : monthName(g.people[0].trips.find((t) => placeOf(t) === g.city)!.start)}
                          {band ? ` · ${band}` : ''}
                        </Text>
                      </View>
                    </Pressable>
                  )
                })}
              </ScrollView>
            ) : (
              <Card style={{ padding: 0 }}>
                <Pressable accessibilityRole="button" onPress={() => go('/trips/new')} style={{ flexDirection: 'row', alignItems: 'center', gap: space[3], padding: space[4] }}>
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text style={[kit.p, kit.strong]}>Where are you off to next?</Text>
                    <Text style={kit.hint}>Add a trip to see who’s going when you are.</Text>
                  </View>
                  <ChevronRight size={20} color={colors.muted} />
                </Pressable>
              </Card>
            )}

            {/* The heading and how many there are on one line, without a sentence under it (as on the web app). */}
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space[3], marginTop: space[2] }}>
              <H2 style={{ flexShrink: 1 }}>{only ? `Going to ${only}` : trips.length ? 'Going your way' : 'People like you'}</H2>
              {deck.length > 0 && (
                <View style={{ paddingHorizontal: 12, paddingVertical: 6, borderRadius: radius.pill, backgroundColor: colors.paperTint }}>
                  <Text style={{ fontFamily: fonts.bold, fontSize: 14, color: colors.inkSoft }}>{deck.length === 1 ? 'Last one for now' : `${deck.length} people to meet`}</Text>
                </View>
              )}
            </View>

            {person && (
              <PersonCard
                key={person.profile_id}
                person={person}
                trip={tripFor(person)}
                myCity={tripFor(person) && placeOf(tripFor(person)!)}
                myHome={myHome}
                mine={data.profile}
                hasPhoto={!!data.profile.photo_path}
                requests={requests}
                firstTime={firstTime}
                onNotNow={() => notNow(person)}
                onSent={(connected) => {
                  if (!firstDay.sent) setFirstDay(saveFirstDay(me, { sent: true }))
                  if (!connected) setRequests((r) => r && { ...r, left: Math.max(0, r.left - 1) })
                  gone(
                    person,
                    connected
                      ? `${person.display_name} had already asked to connect with you, so you’re now connected. Message them in Chats.`
                      : `Request sent to ${person.display_name}. We’ll let you know when they reply.`,
                  )
                }}
              />
            )}
            {deck.length === 0 && only && people.length > 0 && (
              <Empty title={`You’ve seen everyone going to ${only}`} text="New members join every week.">
                <Button title="Show everyone" onPress={() => setOnly(null)} style={{ alignSelf: 'stretch' }} />
              </Empty>
            )}
            {people.length === 0 && (
              <Empty title="You’ve seen everyone for now" text="New members join every week. Widen your filters or add another trip to meet more people going your way.">
                <Button title="Add a trip" onPress={() => go('/trips/new')} style={{ alignSelf: 'stretch' }} />
                {skipped > 0 && <Button kind="link" title={`Show the ${count(skipped, 'person', 'people')} you passed on`} onPress={showSkipped} />}
              </Empty>
            )}
            {requests.left <= 3 && <P muted>{requestsLeftText(requests)}</P>}
            {/* Sodalis+ only on iPhone (no locked teasers there). */}
            {trips.length > 0 && requests.plus && <Button kind="link" title="See the exact days you overlap" onPress={() => router.push('/trips/same-time')} />}
            <TravelGroups />
          </>
        )}
      </ScrollView>
    </>
  )
}

/** Your travel groups under the people, with a way to the rest (as the web app's Trips page). */
function TravelGroups() {
  const [groups, setGroups] = useState<Group[] | null>(() => peek<Group[]>('groups') ?? null)
  const [canStart, setCanStart] = useState(() => peek<number>('canStart') ?? 0)
  useFocusEffect(
    useCallback(() => {
      remember(
        'groups',
        myGroups().then((g) => g ?? []),
      ).then(setGroups, () => setGroups([]))
      remember(
        'canStart',
        groupsICanStart().catch(() => 0),
      ).then(setCanStart, () => undefined)
    }, []),
  )
  const mine = (groups ?? []).filter((g) => g.my_status === 'joined' && !g.is_pair).slice(0, 3)
  return (
    <View style={{ gap: space[3], marginTop: space[4] }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space[3] }}>
        <View style={{ flex: 1, gap: 2 }}>
          <H2>Travel groups</H2>
          <P muted>{mine.length ? 'The groups you’re in.' : canStart > 0 ? 'Plan a trip with a few members, or join an open group.' : 'Join an open group going your way.'}</P>
        </View>
        <Button kind="plain" title="See all" onPress={() => go('/groups')} />
      </View>
      {mine.length > 0 && (
        <Card style={{ padding: 0 }}>
          {mine.map((g, i) => (
            <Pressable
              key={g.id}
              accessibilityRole="button"
              onPress={() => {
                tap()
                router.push(`/chats/groups/${g.id}` as Href)
              }}
              style={({ pressed }) => [kit.row, i < mine.length - 1 && kit.rowLine, pressed && { backgroundColor: colors.paperTint }]}
            >
              <View style={{ width: 44, height: 44, borderRadius: 12, backgroundColor: colors.accentTint, alignItems: 'center', justifyContent: 'center' }}>
                <UsersRound size={22} color={colors.accent} />
              </View>
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={kit.rowTitle} numberOfLines={1}>
                  {g.name}
                </Text>
                <Text style={kit.hint} numberOfLines={1}>
                  {[g.start_date && g.end_date ? shortDates(g.start_date, g.end_date) : g.city, g.members === 1 ? '1 member' : `${g.members} members`].filter(Boolean).join(' · ')}
                </Text>
              </View>
              <View style={{ paddingHorizontal: 14, paddingVertical: 8, borderRadius: radius.sm, borderWidth: 1, borderColor: colors.line }}>
                <Text style={{ fontFamily: fonts.semibold, fontSize: 14, color: colors.ink }}>View</Text>
              </View>
            </Pressable>
          ))}
        </Card>
      )}
    </View>
  )
}

type CardProps = {
  person: FeedPerson
  trip?: FeedPerson['trips'][number]
  myCity?: string
  myHome: string | null
  mine: NonNullable<ReturnType<typeof useMyProfile>['data']>['profile']
  hasPhoto: boolean
  requests: Requests
  /** Not yet tapped Connect or Not now: explain them under the buttons, just this once. */
  firstTime?: boolean
  onNotNow: () => void
  onSent: (connected: boolean) => void
}

/** One member, like a travel ticket: why they're here, who they are and what you share, then Connect or Not now. */
function PersonCard(props: CardProps) {
  const { person, trip, myCity, mine } = props
  const [extras, setExtras] = useState<MemberExtras | null>(null)
  useEffect(() => {
    void loadExtras(person.profile_id).then(setExtras)
  }, [person.profile_id])
  const month = trip && monthName(trip.days?.start ?? trip.start)
  const near = !!(trip && myCity && myCity !== trip.city)
  const banner = trip
    ? {
        title: near ? `Going to ${trip.city} in ${month}` : `Also going to ${trip.city} in ${month}`,
        text: trip.days ? `Your dates overlap ${shortDates(trip.days.start, trip.days.end)}` : near ? `Near your ${myCity} trip` : trip.overlap ? 'There at the same time as you' : 'Near your dates',
      }
    : { title: 'Travels the way you do', text: person.shared_interests.length ? `${count(person.shared_interests.length, 'interest')} in common` : fitWords(person.score) }

  return (
    <Card style={{ padding: 0, overflow: 'hidden' }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space[3], backgroundColor: colors.accentTint, paddingVertical: 14, paddingLeft: space[4], paddingRight: space[2] }}>
        <View style={{ width: 38, height: 38, borderRadius: 19, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center' }}>
          {trip ? <Plane size={19} color={colors.onAccent} /> : <Sparkles size={19} color={colors.onAccent} />}
        </View>
        <View style={{ flex: 1 }}>
          <Text style={kit.strong}>{banner.title}</Text>
          <Text style={kit.hint}>{banner.text}</Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Block or report ${person.display_name}`}
          hitSlop={10}
          onPress={() => safetyMenu(person.profile_id, person.display_name)}
          style={{ padding: space[2] }}
        >
          <Ellipsis size={22} color={colors.inkSoft} />
        </Pressable>
      </View>
      <View style={{ padding: space[4], gap: space[4] }}>
        <PersonHead person={person} myHome={props.myHome} />
        {extras?.headline && <P style={{ fontFamily: fonts.serif, fontSize: 19 }}>“{extras.headline}”</P>}
        <WhatYouShare person={person} extras={extras} mine={mine} />
        <Pressable
          accessibilityRole="button"
          onPress={() => router.push({ pathname: '/trips/person/[id]', params: { id: person.profile_id, myCity: myCity ?? '' } })}
          style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: space[2], borderTopWidth: 1, borderTopColor: colors.line }}
        >
          <Text style={[kit.strong, { color: colors.accent }]}>Read more about {person.display_name}</Text>
          <Text style={[kit.chevron, { color: colors.accent }]}>›</Text>
        </Pressable>
        <PersonActions {...props} month={month} near={near} />
      </View>
    </Card>
  )
}

/** Not now and Connect, or the note to send with a request. */
function PersonActions({ person, trip, myCity, requests, hasPhoto, firstTime, onNotNow, onSent, month, near }: CardProps & { month?: string; near: boolean }) {
  const suggested = !trip
    ? `Hi ${person.display_name}, it looks like we enjoy the same kind of travel. Where are you off to next?`
    : near
      ? `Hi ${person.display_name}, I’m going to ${myCity} in ${month} and saw you’ll be in ${trip.city}. Would you like to meet up?`
      : `Hi ${person.display_name}, I’m going to ${trip.city} in ${month} too. Would you like to meet up while we’re there?`
  const [connecting, setConnecting] = useState(false)
  const [note, setNote] = useState(suggested.slice(0, MAX_REQUEST_NOTE))
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function send() {
    setBusy(true)
    setError(null)
    try {
      const { connected } = await sendRequest(person.profile_id, note, trip?.mine ?? person.trip_id ?? undefined)
      onSent(connected)
    } catch (e) {
      setError(messageOf(e))
      setBusy(false)
    }
  }

  if (connecting && !hasPhoto)
    return (
      <View style={{ gap: space[3] }}>
        <P>
          <Text style={kit.strong}>Add a photo first.</Text> Members only accept requests from people they can see. It takes a minute.
        </P>
        <View style={{ flexDirection: 'row', gap: space[3] }}>
          <Button flex kind="secondary" title="Not yet" onPress={() => setConnecting(false)} />
          <Button flex title="Add a photo" onPress={() => go(stepLink('photo', '/connections'))} />
        </View>
      </View>
    )
  if (connecting)
    return (
      <View style={{ gap: space[3] }}>
        <Field
          label={`Your note to ${person.display_name}`}
          hint={`Change it as you like. ${MAX_REQUEST_NOTE - note.length} characters left.`}
          value={note}
          onChangeText={setNote}
          maxLength={MAX_REQUEST_NOTE}
          multiline
          autoFocus
          style={{ minHeight: 110, paddingTop: 14, textAlignVertical: 'top' }}
        />
        <Notice text={error} />
        <View style={{ flexDirection: 'row', gap: space[3] }}>
          <Button flex kind="secondary" title="Cancel" disabled={busy} onPress={() => setConnecting(false)} />
          <Button flex title={busy ? 'Sending…' : 'Send request'} busy={busy} onPress={send} />
        </View>
      </View>
    )
  return (
    <View style={{ gap: space[2] }}>
      <View style={{ flexDirection: 'row', gap: space[3] }}>
        <Button flex kind="secondary" title="Not now" accessibilityLabel={`Not now: ${person.display_name}`} onPress={onNotNow} />
        {requests.left > 0 ? (
          <Button flex title="Connect" accessibilityLabel={`Connect with ${person.display_name}`} onPress={() => setConnecting(true)} />
        ) : (
          // Out of requests this week: a calm note in place of a faded button (designers, 26 Dec). No Sodalis+ link on iPhone (Apple rule).
          <View
            style={{
              flex: 1,
              minHeight: 52,
              borderRadius: 14,
              borderWidth: 1.5,
              borderStyle: 'dashed',
              borderColor: colors.inkSoft,
              alignItems: 'center',
              justifyContent: 'center',
              paddingHorizontal: space[3],
            }}
          >
            <Text style={[kit.p, kit.strong, { fontSize: 15, textAlign: 'center' }]}>More requests on Monday</Text>
          </View>
        )}
      </View>
      {firstTime && (
        <Text style={[kit.hint, { textAlign: 'center' }]}>
          {trip ? `Connect sends a hello, to plan ${myCity ?? trip.city} together.` : 'Connect sends a friendly hello.'} Not now hides {person.display_name} for {NOT_NOW_DAYS} days, and they’re never
          told.
        </Text>
      )}
    </View>
  )
}

const MAX_REQUEST_NOTE = rules.connections.noteMax

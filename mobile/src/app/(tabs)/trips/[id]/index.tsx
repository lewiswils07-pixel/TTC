// One of your trips: people you know going too, your own plan, and members' tips about the place
// (as the web app's /trips/:id).
import { router, Stack, useFocusEffect, useLocalSearchParams, type Href } from 'expo-router'
import { BadgeCheck, EyeOff, Flag, Pencil, Share as ShareIcon } from 'lucide-react-native'
import { useCallback, useState } from 'react'
import { Share, Text, View } from 'react-native'
import { remember } from '@lib/cache'
import { shortCityLabel } from '@lib/cities'
import { isoDate, shortDates, tripDates } from '@lib/dates'
import { messageOf } from '@lib/errors'
import { loadFeed } from '@lib/feed'
import { homeLabel, tripCompanions, type TripCompanion } from '@lib/matching'
import { ageLabel, MIN_AGE } from '@lib/options'
import { shareText } from '@lib/shareCard'
import { getTrip, type Trip } from '@lib/trips'
import { picksFor } from '@web/data/picks'
import { OpenGroups } from '../../../../screens/groups/open'
import { DateOverlap } from '../../../../screens/trips/overlap'
import { TripPlanner } from '../../../../screens/trips/planner'
import { CityTips } from '../../../../screens/trips/tips'
import { colors, fonts, radius, space } from '../../../../theme'
import { CityPhoto } from '../../../../ui/cityphoto'
import { Segmented } from '../../../../ui/forms'
import { Avatar, Button, Card, Empty, H2, Label, Loading, Page, s as kit } from '../../../../ui/kit'

type Tab = 'people' | 'plan' | 'tips'
const TABS = [
  { key: 'people', label: 'People' },
  { key: 'plan', label: 'My plan' },
  { key: 'tips', label: 'Nice to know' },
] as const

export default function TripPage() {
  const params = useLocalSearchParams<{ id: string; tab?: Tab }>()
  const tripId = Number(params.id)
  const [tab, setTab] = useState<Tab>(TABS.some((t) => t.key === params.tab) ? params.tab! : 'people')
  const [trip, setTrip] = useState<Trip | null | undefined>(undefined)
  const [companions, setCompanions] = useState<TripCompanion[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [going, setGoing] = useState(0)
  const [today] = useState(() => isoDate(new Date()))

  useFocusEffect(
    useCallback(() => {
      Promise.all([getTrip(tripId), tripCompanions(tripId).catch(() => [])]).then(
        ([t, c]) => {
          setTrip(t)
          setCompanions(c)
        },
        (e) => setError(messageOf(e)),
      )
      remember('feed', loadFeed()).then(
        (list) => setGoing(list.filter((p) => p.trips.some((t) => t.mine === tripId && t.overlap)).length),
        () => undefined,
      )
    }, [tripId]),
  )

  if (error || trip === null) return <Empty title={error ? 'Something went wrong' : 'Trip not found'} text={error ?? 'It may have been deleted.'} />
  if (!trip || !companions) return <Loading label="Loading your trip…" />
  const picks = picksFor(trip.city_id)

  return (
    <>
      <Stack.Screen
        options={{
          title: trip.city.name,
          headerRight: () => (
            <Button kind="link" title="Edit" icon={<Pencil size={16} color={colors.accent} />} onPress={() => router.push(`/trips/${trip.id}/edit` as Href)} style={{ flexDirection: 'row', gap: 4 }} />
          ),
        }}
      />
      <Page>
        <View style={{ borderRadius: radius.lg, overflow: 'hidden' }}>
          <CityPhoto city={trip.city.name} country={trip.city.country_code} region={trip.city.region} width={720} code style={{ height: 200 }} />
          <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, padding: space[4], backgroundColor: 'rgba(36,31,30,0.55)', gap: space[1] }}>
            <Text style={{ fontFamily: fonts.semibold, fontSize: 13, color: '#fff', opacity: 0.85, textTransform: 'uppercase', letterSpacing: 0.6 }}>Your trip</Text>
            <Text style={{ fontFamily: fonts.serif, fontSize: 26, color: '#fff' }}>{shortCityLabel(trip.city)}</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space[2] }}>
              <Pill text={tripDates(trip.start_date, trip.end_date)} />
              {trip.visibility === 'hidden' ? <Pill text="Only you can see this trip" /> : going > 0 && <Pill text={going === 1 ? '1 member on your dates' : `${going} members on your dates`} />}
            </View>
          </View>
        </View>
        <Button kind="secondary" title="Share my trip" icon={<ShareIcon size={18} color={colors.ink} />} onPress={() => void Share.share({ message: shareText(trip.city.name, trip.start_date) })} />
        <Segmented options={TABS} value={tab} onChange={setTab} />

        {tab === 'plan' && <TripPlanner tripId={trip.id} start={trip.start_date} end={trip.end_date} picks={picks} />}
        {tab === 'tips' && <CityTips cityId={trip.city_id} city={trip.city.name} opensOn={trip.start_date > today ? trip.start_date : undefined} />}
        {tab === 'people' && (
          <>
            {companions.length > 0 && (
              <>
                <DateOverlap
                  city={trip.city.name}
                  mine={{ start: trip.start_date, end: trip.end_date }}
                  others={companions.map((p) => ({ name: p.display_name, start: p.trip_start, end: p.trip_end }))}
                />
                <H2>People you know going too</H2>
                {companions.map((c) => (
                  <CompanionRow key={c.profile_id} person={c} />
                ))}
                {companions.some((c) => c.status === 'connected') && (
                  <Button kind="secondary" title="Start a group for this trip" onPress={() => router.push(`/chats/groups/new?trip=${trip.id}` as Href)} />
                )}
              </>
            )}
            {companions.length === 0 && (
              <Empty
                title="No connections here yet"
                text={
                  going > 0
                    ? `${going === 1 ? '1 member is' : `${going} members are`} going to ${trip.city.name} on your dates. Meet them one at a time on Trips. Once you connect, they’ll show here.`
                    : `Meet members going to ${trip.city.name} one at a time on Trips. Once you connect, they’ll show here.`
                }
              >
                <Button title={`See who’s going to ${trip.city.name}`} onPress={() => router.navigate(`/trips?trip=${encodeURIComponent(trip.city.name)}` as Href)} style={{ alignSelf: 'stretch' }} />
              </Empty>
            )}
            <OpenGroups cityId={trip.city_id} title={`Groups going to ${trip.city.name}`} />
            <SafetyPromise />
          </>
        )}
      </Page>
    </>
  )
}

function Pill({ text }: { text: string }) {
  return (
    <View style={{ backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: radius.pill, paddingHorizontal: 10, paddingVertical: 4 }}>
      <Text style={{ fontFamily: fonts.semibold, fontSize: 13, color: '#fff' }}>{text}</Text>
    </View>
  )
}

/** What keeps members safe, said plainly (the short version from the web app's SafetyPromise). */
function SafetyPromise() {
  const points = [
    { Icon: BadgeCheck, text: `Adults only: every member is ${MIN_AGE} or over` },
    { Icon: EyeOff, text: 'Your phone number and email stay private' },
    { Icon: Flag, text: 'Block or report anyone in two taps' },
  ]
  return (
    <Card style={{ gap: space[3] }}>
      <H2 style={{ fontSize: 20 }}>Travelling with members</H2>
      {points.map(({ Icon, text }) => (
        <View key={text} style={{ flexDirection: 'row', gap: space[3], alignItems: 'center' }}>
          <Icon size={20} color={colors.accent} />
          <Text style={[kit.p, { flex: 1 }]}>{text}</Text>
        </View>
      ))}
    </Card>
  )
}

const COMPANION_STATUS: Record<TripCompanion['status'], string> = {
  connected: 'Connected',
  group: 'In a group with you',
  you_asked: 'Waiting for their reply',
  they_asked: 'Asked to connect with you',
}

function CompanionRow({ person }: { person: TripCompanion }) {
  const home = homeLabel(person)
  return (
    <Card style={{ flexDirection: 'row', alignItems: 'center', gap: space[3] }}>
      <Avatar name={person.display_name} path={person.photo_path} size={56} />
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={[kit.p, kit.strong]}>
          {person.display_name}
          {person.birth_year ? `, ${ageLabel(person.birth_year)}` : ''}
        </Text>
        <Text style={kit.hint}>{[home, shortDates(person.trip_start, person.trip_end)].filter(Boolean).join(' · ')}</Text>
        <Text style={[kit.hint, { color: colors.accent, fontFamily: fonts.semibold }]}>{COMPANION_STATUS[person.status]}</Text>
      </View>
      {person.status === 'they_asked' ? (
        <Button title="Answer" style={{ minHeight: 40 }} onPress={() => router.push('/chats/requests')} />
      ) : person.status === 'connected' || person.status === 'group' ? (
        <Button kind="secondary" title="Profile" style={{ minHeight: 40 }} onPress={() => router.push(`/member/${person.profile_id}` as Href)} />
      ) : null}
    </Card>
  )
}

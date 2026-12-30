// Your trips: big cards for each trip, then groups, "Going when you are", popular places and your wish list
// (as the web app's /trips).
import { router, Stack, useFocusEffect, type Href } from 'expo-router'
import { CalendarDays, Lock, Plus, UsersRound } from 'lucide-react-native'
import { useCallback, useEffect, useState } from 'react'
import { Pressable, ScrollView, Text, View } from 'react-native'
import { brand } from '@lib/brand'
import { peek, remember } from '@lib/cache'
import { shortCityLabel } from '@lib/cities'
import { monthName, startsIn, tripDates } from '@lib/dates'
import { messageOf } from '@lib/errors'
import { loadFeed, type FeedPerson } from '@lib/feed'
import { hasPlus } from '@lib/plan'
import { listMyTrips, planInspiration, popularDestinations, type Inspiration, type PopularPlace, type Trip } from '@lib/trips'
import { WishlistPicker } from '../../../screens/onboarding/wish'
import { colors, fonts, radius, space } from '../../../theme'
import { CityPhoto } from '../../../ui/cityphoto'
import { Avatar, Badge, Button, Card, Empty, H2, Loading, Notice, P, Page, Row, s as kit, tap } from '../../../ui/kit'

export default function MyTripsPage() {
  const [trips, setTrips] = useState<Trip[] | null | undefined>(() => peek('trips'))
  const [feed, setFeed] = useState<FeedPerson[]>(() => peek<FeedPerson[]>('feed') ?? [])
  const [error, setError] = useState<string | null>(null)
  useFocusEffect(
    useCallback(() => {
      remember('trips', listMyTrips()).then(setTrips, (e) => setError(messageOf(e)))
      remember('feed', loadFeed()).then(setFeed, () => undefined)
    }, []),
  )

  return (
    <>
      <Stack.Screen
        options={{
          title: 'Your trips',
          headerRight: () => <Button kind="link" title="Add" icon={<Plus size={18} color={colors.accent} />} onPress={() => router.push('/trips/new')} style={{ flexDirection: 'row', gap: 4 }} />,
        }}
      />
      <Page>
        <Notice text={error} />
        {trips === undefined && !error && <Loading label="Loading your trips…" />}
        {trips && trips.length === 0 && (
          <Empty title="No trips yet" text="Add where you’re going and when, and you’ll see members heading the same way.">
            <Button title="Add your first trip" onPress={() => router.push('/trips/new')} style={{ alignSelf: 'stretch' }} />
          </Empty>
        )}
        {trips?.map((trip) => {
          const going = feed.filter((p) => p.trips.some((t) => t.mine === trip.id && t.overlap))
          return (
            <Pressable key={trip.id} accessibilityRole="button" onPress={() => router.push(`/trips/${trip.id}` as Href)} style={({ pressed }) => pressed && { opacity: 0.85 }}>
              <Card style={{ padding: 0, overflow: 'hidden' }}>
                <View>
                  <CityPhoto city={trip.city.name} country={trip.city.country_code} region={trip.city.region} width={720} code style={{ height: 150 }} />
                  <View style={{ position: 'absolute', top: space[3], left: space[3], backgroundColor: colors.card, borderRadius: radius.pill, paddingHorizontal: 10, paddingVertical: 4 }}>
                    <Text style={{ fontFamily: fonts.semibold, fontSize: 13, color: colors.ink }}>{startsIn(trip.start_date, trip.end_date)}</Text>
                  </View>
                </View>
                <View style={{ padding: space[4], gap: space[1] }}>
                  <Text style={{ fontFamily: fonts.serif, fontSize: 22, color: colors.ink }}>{shortCityLabel(trip.city)}</Text>
                  <Text style={kit.hint}>{tripDates(trip.start_date, trip.end_date)}</Text>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: space[2], marginTop: space[2] }}>
                    {trip.visibility === 'hidden' ? (
                      <>
                        <Lock size={18} color={colors.muted} />
                        <Text style={kit.hint}>Only you can see this trip</Text>
                      </>
                    ) : going.length > 0 ? (
                      <>
                        <View style={{ flexDirection: 'row' }}>
                          {going.slice(0, 3).map((p, i) => (
                            <View key={p.profile_id} style={{ marginLeft: i ? -8 : 0, borderRadius: 16, borderWidth: 2, borderColor: colors.card }}>
                              <Avatar name={p.display_name} path={p.photo_path} size={28} rounded={14} />
                            </View>
                          ))}
                        </View>
                        <Text style={[kit.hint, kit.strong]}>{going.length === 1 ? '1 member on your dates' : `${going.length} members on your dates`}</Text>
                      </>
                    ) : (
                      <Text style={[kit.hint, { color: colors.accent, fontFamily: fonts.semibold }]}>See who’s going</Text>
                    )}
                  </View>
                </View>
              </Card>
            </Pressable>
          )
        })}
        <Card style={{ padding: 0 }}>
          <Row
            title="Travel as a group"
            detail="Join or start a small group for one of your trips"
            icon={<UsersRound size={22} color={colors.inkSoft} />}
            onPress={() => router.push('/chats/groups')}
          />
          <Row title="Going when you are" detail="See the exact days you overlap" icon={<CalendarDays size={22} color={colors.inkSoft} />} onPress={() => router.push('/trips/same-time')} last />
        </Card>
        <PopularPlaces />
        <Card style={{ gap: space[3] }}>
          <H2>Places I’d love to go</H2>
          <P muted>No dates yet? Save a few places and we’ll suggest members who want to go too.</P>
          <WishlistPicker />
        </Card>
        <PlanInspiration />
      </Page>
    </>
  )
}

/** "Where members are heading": popular places for upcoming trips. Tapping one starts a trip there. */
function PopularPlaces() {
  const [places, setPlaces] = useState<PopularPlace[] | undefined>(() => peek('popular'))
  useEffect(() => {
    remember('popular', popularDestinations()).then(setPlaces, () => setPlaces([]))
  }, [])
  if (!places?.length) return null
  return (
    <View style={{ gap: space[3] }}>
      <H2>Where members are heading</H2>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space[3] }}>
        {places.map((p) => (
          <Pressable
            key={p.city_id}
            accessibilityRole="button"
            accessibilityLabel={`${p.city}, ${p.members} members planning a trip. Plan a trip there`}
            onPress={() => {
              tap()
              router.push(`/trips/new?city=${encodeURIComponent(JSON.stringify({ id: p.city_id, name: p.city, country_code: p.country_code }))}` as Href)
            }}
            style={{ width: 140, gap: 4 }}
          >
            <CityPhoto city={p.city} country={p.country_code} width={300} style={{ width: 140, height: 100, borderRadius: radius.md }} />
            <Text style={[kit.p, kit.strong]}>{p.city}</Text>
            <Text style={kit.hint}>{p.members} planning</Text>
          </Pressable>
        ))}
      </ScrollView>
    </View>
  )
}

const SHOWN_IDEAS = 4

/** Sodalis+ members: other members' trip plans, with no names, for ideas of your own. */
function PlanInspiration() {
  const [plans, setPlans] = useState<Inspiration[] | null>(null)
  useEffect(() => {
    hasPlus().then(
      (p) => {
        if (p) planInspiration().then(setPlans, () => setPlans([]))
      },
      () => undefined,
    )
  }, [])
  if (!plans?.length) return null
  return (
    <View style={{ gap: space[3] }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <H2>Trip plans for inspiration</H2>
        <Badge text={brand.plusName} gold />
      </View>
      {plans.map((p) => (
        <Card key={p.trip_id} style={{ gap: space[1] }}>
          <Text style={[kit.p, kit.strong]}>{p.city}</Text>
          <Text style={kit.hint}>
            {monthName(p.month)} · {p.nights === 1 ? '1 night' : `${p.nights} nights`}
          </Text>
          {p.ideas.slice(0, SHOWN_IDEAS).map((idea, i) => (
            <P key={i}>• {idea}</P>
          ))}
          {p.ideas.length > SHOWN_IDEAS && <Text style={kit.hint}>and {p.ideas.length - SHOWN_IDEAS} more</Text>}
        </Card>
      ))}
    </View>
  )
}

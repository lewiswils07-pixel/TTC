// Going when you are: members going to the same place as you at the same time, with the days you overlap
// (as the web app's /connections/same-time).
import { router, Stack, type Href } from 'expo-router'
import { useEffect, useState } from 'react'
import { ScrollView, Text, View } from 'react-native'
import { remember } from '@lib/cache'
import { addDays, daysBetween, shortDates } from '@lib/dates'
import { messageOf } from '@lib/errors'
import { goingWhenYouAre, loadFeed, sameTime, type FeedPerson } from '@lib/feed'
import { ageLabel } from '@lib/options'
import { count } from '@lib/rules'
import { listMyTrips, type Trip } from '@lib/trips'
import { colors, fonts, radius, space } from '../../../theme'
import { Chip } from '../../../ui/forms'
import { Avatar, Button, Card, H1, H2, Loading, Notice, P, Page, s as kit } from '../../../ui/kit'

function byTrip(people: FeedPerson[]) {
  const trips = new Map<number, { tripId: number; city: string; people: { person: FeedPerson; days: { start: string; end: string } | null }[] }>()
  for (const p of people) {
    const trip = sameTime(p)!
    const entry = trips.get(p.trip_id!) ?? { tripId: p.trip_id!, city: trip.city, people: [] }
    entry.people.push({ person: p, days: trip.days })
    trips.set(p.trip_id!, entry)
  }
  return [...trips.values()]
}

const narrow = new Intl.DateTimeFormat('en-GB', { weekday: 'narrow', timeZone: 'UTC' })

/** Up to two weeks of days from your trip's first day, each marked when you're both there. */
function DayStrip({ mine, days }: { mine: Trip; days: { start: string; end: string } }) {
  const total = Math.min(daysBetween(mine.start_date, mine.end_date) + 1, 14)
  const list = Array.from({ length: total }, (_, i) => addDays(mine.start_date, i))
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 4 }} accessibilityElementsHidden>
      {list.map((d) => {
        const together = d >= days.start && d <= days.end
        return (
          <View key={d} style={{ width: 34, paddingVertical: 6, borderRadius: radius.sm, alignItems: 'center', backgroundColor: together ? colors.accent : colors.paperTint }}>
            <Text style={{ fontSize: 11, fontFamily: fonts.medium, color: together ? colors.onAccent : colors.muted }}>{narrow.format(new Date(`${d}T00:00:00Z`))}</Text>
            <Text style={{ fontSize: 15, fontFamily: fonts.bold, color: together ? colors.onAccent : colors.ink }}>{Number(d.slice(8, 10))}</Text>
          </View>
        )
      })}
    </ScrollView>
  )
}

export default function SameTime() {
  const [people, setPeople] = useState<FeedPerson[] | null>(null)
  const [myTrips, setMyTrips] = useState<Trip[]>([])
  const [picked, setPicked] = useState<number | null>(null)
  const [error, setError] = useState<string | null>(null)
  useEffect(() => {
    listMyTrips().then(
      (t) => setMyTrips(t ?? []),
      () => undefined,
    )
    remember('feed', loadFeed()).then(
      (list) => setPeople(goingWhenYouAre(list)),
      (e) => setError(messageOf(e)),
    )
  }, [])
  const groups = people ? byTrip(people) : []
  const current = groups.find((g) => g.tripId === picked) ?? groups[0]
  const mine = current && myTrips.find((t) => t.id === current.tripId)

  return (
    <>
      <Stack.Screen options={{ title: 'Going when you are' }} />
      <Page>
        <H1>Going when you are</H1>
        <P muted>Members going to the same place as you, at the same time.</P>
        {groups.length > 1 && (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space[2] }}>
            {groups.map((g) => {
              const t = myTrips.find((m) => m.id === g.tripId)
              return <Chip key={g.tripId} label={`${g.city}${t ? ` · ${shortDates(t.start_date, t.end_date)}` : ''}`} on={g === current} onPress={() => setPicked(g.tripId)} />
            })}
          </View>
        )}
        <Notice text={error} />
        {!people && !error && <Loading label="Finding trips in common…" />}
        {people && people.length === 0 && <P muted>No one yet. We’ll show members here as soon as someone adds a trip to the same place on your dates.</P>}
        {current && (
          <>
            <H2>{current.people.length === 1 ? '1 member on your dates' : `${current.people.length} members on your dates`}</H2>
            {current.people.map(({ person: p, days }) => {
              const theirs = p.trips.find((t) => t.mine === current.tripId)
              return (
                <Card key={p.profile_id} style={{ gap: space[3] }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: space[3] }}>
                    <Avatar name={p.display_name} path={p.photo_path} size={56} />
                    <View style={{ flex: 1, gap: 2 }}>
                      <Text style={[kit.p, kit.strong]}>
                        {p.display_name}
                        {p.birth_year ? `, ${ageLabel(p.birth_year)}` : ''}
                      </Text>
                      {p.home_city ? <Text style={kit.hint}>{p.home_city}</Text> : null}
                      {theirs?.exact ? <Text style={kit.hint}>There {shortDates(theirs.start, theirs.end)}</Text> : null}
                    </View>
                    <Button title="View" accessibilityLabel={`See ${p.display_name}’s card`} style={{ minHeight: 40 }} onPress={() => router.push(`/trips/person/${p.profile_id}` as Href)} />
                  </View>
                  {days && (
                    <>
                      <Text style={[kit.p, kit.strong]}>
                        Together {shortDates(days.start, days.end)} · <Text style={{ fontFamily: fonts.body, color: colors.muted }}>{count(daysBetween(days.start, days.end) + 1, 'day')}</Text>
                      </Text>
                      {mine && <DayStrip mine={mine} days={days} />}
                    </>
                  )}
                </Card>
              )
            })}
          </>
        )}
      </Page>
    </>
  )
}

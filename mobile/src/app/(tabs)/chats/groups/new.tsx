// Start a group: a name, whether it's for a trip (where and when), who can join, and who to invite (as the web app's /groups/new).
import { router, Stack, useLocalSearchParams, type Href } from 'expo-router'
import { useEffect, useState } from 'react'
import { Pressable, ScrollView, Text, View } from 'react-native'
import type { City } from '@lib/cities'
import { myConnections, type Connection } from '@lib/connections'
import { addDays, isoDate, shortDates } from '@lib/dates'
import { messageOf } from '@lib/errors'
import { checkGroupName, createGroup, groupsICanStart, MAX_GROUP, MAX_GROUP_NAME } from '@lib/groups'
import { MAX_PREF_AGE, MIN_AGE } from '@lib/options'
import { rules } from '@lib/rules'
import { useSession } from '@lib/session-context'
import { listMyTrips, type Trip } from '@lib/trips'
import { useChecks } from '@lib/useChecks'
import { useMyProfile } from '@lib/useMyProfile'
import { checkTripDates, MAX_TRIP_DAYS } from '@lib/validation'
import { DateRangePicker } from '../../../../screens/trips/range'
import { colors, fonts, radius, space } from '../../../../theme'
import { CityPhoto } from '../../../../ui/cityphoto'
import { ActionBar, AgeRange, CityPicker, PeoplePicker, Segmented, SwitchRow } from '../../../../ui/forms'
import { Button, Card, Empty, Field, H1, Loading, Notice, P, Page, s as kit, tap } from '../../../../ui/kit'

export default function NewGroup() {
  const [people, setPeople] = useState<Connection[] | null>(null)
  const [canStart, setCanStart] = useState<number | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)
  useEffect(() => {
    Promise.all([myConnections(), groupsICanStart()]).then(
      ([c, n]) => {
        setPeople(c.filter((x) => x.status === 'accepted'))
        setCanStart(n)
      },
      (e) => setLoadError(messageOf(e)),
    )
  }, [])
  if (loadError) return <Notice text={loadError} />
  if (!people || canStart === null) return <Loading label="Getting ready…" />
  if (canStart === 0) return <Empty title="Start a group" text="You’ve reached your limit of groups for now. You can start another once you leave one or its trip is over." />
  return <GroupEditor people={people} />
}

function GroupEditor({ people }: { people: Connection[] }) {
  const params = useLocalSearchParams<{ trip?: string; city?: string }>()
  const [today] = useState(() => isoDate(new Date()))
  let popular: City | null = null
  try {
    popular = params.city ? (JSON.parse(params.city) as City) : null
  } catch {
    popular = null
  }
  const fromTrip = Number(params.trip) || null
  const [name, setName] = useState(popular ? `${popular.name} trip`.slice(0, MAX_GROUP_NAME) : '')
  const [city, setCity] = useState<City | null>(popular)
  const [start, setStart] = useState('')
  const [end, setEnd] = useState('')
  const [invite, setInvite] = useState<string[]>([])
  const [trips, setTrips] = useState<Trip[]>([])
  const [kind, setKind] = useState<'chat' | 'trip'>(fromTrip || popular ? 'trip' : 'chat')
  const forTrip = kind === 'trip'
  // With no connections yet, a trip group is open so it isn't a dead end.
  const [open, setOpen] = useState(people.length === 0)
  const [womenOnly, setWomenOnly] = useState(false)
  const [ages, setAges] = useState<[number, number]>([MIN_AGE, MAX_PREF_AGE])
  const { session } = useSession()
  const isWoman = useMyProfile(session!.user.id).data?.profile.gender === 'woman'
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const dates = checkTripDates(start, end, today)
  const errors = {
    name: checkGroupName(name),
    city: !forTrip || city ? null : 'Please choose where the group is going.',
    start: forTrip ? dates.start : null,
    end: forTrip ? dates.end : null,
    invite: invite.length || (forTrip && open) ? null : 'Please choose at least one person to invite.',
  }
  const { shown, touch, validateAll } = useChecks(errors)

  useEffect(() => {
    listMyTrips().then(
      (list) => {
        setTrips(list ?? [])
        const t = list?.find((x) => x.id === fromTrip)
        if (t) fillFromTrip(t)
      },
      () => undefined,
    )
  }, [fromTrip])

  function fillFromTrip(t: Trip) {
    setCity(t.city)
    setStart(t.start_date)
    setEnd(t.end_date)
    setName((n) => n || `${t.city.name} trip`.slice(0, MAX_GROUP_NAME))
  }

  async function submit() {
    if (!validateAll()) return
    setBusy(true)
    setError(null)
    try {
      const settings = { open: forTrip && open, women_only: isWoman && womenOnly, age_min: ages[0] > MIN_AGE ? ages[0] : null, age_max: ages[1] < MAX_PREF_AGE ? ages[1] : null }
      const id = await createGroup({ name, trip: forTrip ? { cityId: city!.id, start, end } : null, invite, settings })
      const done = invite.length ? 'Your group is ready. We’ve sent your invites.' : 'Your group is ready. Members going there can now find it and join.'
      router.replace(`/chats/groups/${id}?done=${encodeURIComponent(done)}` as Href)
    } catch (e) {
      setError(messageOf(e))
      setBusy(false)
    }
  }

  return (
    <>
      <Stack.Screen options={{ title: 'New group' }} />
      <Page>
        <H1>Start a group</H1>
        <P muted>Plan a trip or just chat, with up to {rules.groups.maxPeople} people.</P>
        <View style={{ gap: space[2] }}>
          <Text style={kit.fieldLabel}>What’s it for?</Text>
          <Segmented
            options={[
              { key: 'chat', label: 'Chatting' },
              { key: 'trip', label: 'A trip' },
            ]}
            value={kind}
            onChange={setKind}
          />
          <Text style={kit.hint}>{forTrip ? 'Plan together on a shared board and see everyone’s dates.' : 'Just a group chat. You can make it a trip later.'}</Text>
        </View>
        {forTrip && trips.length > 0 && (
          <View style={{ gap: space[2] }}>
            <Text style={kit.fieldLabel}>Start from one of your trips</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space[2] }}>
              {trips.map((t) => {
                const on = city?.id === t.city_id && start === t.start_date
                return (
                  <Pressable
                    key={t.id}
                    accessibilityRole="button"
                    accessibilityState={{ selected: on }}
                    onPress={() => {
                      tap()
                      fillFromTrip(t)
                    }}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: space[2],
                      padding: 6,
                      paddingRight: space[3],
                      borderRadius: radius.md,
                      borderWidth: 1.5,
                      borderColor: on ? colors.accent : colors.line,
                      backgroundColor: on ? colors.accentTint : colors.card,
                    }}
                  >
                    <CityPhoto city={t.city.name} country={t.city.country_code} region={t.city.region} width={80} code style={{ width: 36, height: 36, borderRadius: radius.sm }} />
                    <Text style={{ fontFamily: fonts.medium, fontSize: 15, color: colors.ink }}>
                      {t.city.name} · {shortDates(t.start_date, t.end_date)}
                    </Text>
                  </Pressable>
                )
              })}
            </ScrollView>
          </View>
        )}
        <Card style={{ gap: space[5] }}>
          <Field
            label="Group name"
            hint={`For example, “Lisbon in May” or “Walking friends”. ${MAX_GROUP_NAME - name.length} characters left.`}
            maxLength={MAX_GROUP_NAME}
            value={name}
            onChangeText={(v) => {
              setName(v)
              touch('name')
            }}
            error={shown('name')}
          />
          {forTrip && (
            <>
              <CityPicker
                label="Destination"
                hint="Start typing a town or city, then pick it from the list."
                value={city}
                onChange={(c) => {
                  setCity(c)
                  if (c) touch('city')
                }}
                error={shown('city')}
              />
              <DateRangePicker
                start={start}
                end={end}
                min={today}
                max={addDays(today, rules.trips.maxDaysAhead)}
                maxDays={MAX_TRIP_DAYS}
                error={shown('start') ?? shown('end')}
                onChange={(s, e) => {
                  setStart(s)
                  setEnd(e)
                  touch('start')
                  if (e) touch('end')
                }}
              />
              <View style={{ gap: space[2] }}>
                <Text style={kit.fieldLabel}>Who can join?</Text>
                <Segmented
                  options={[
                    { key: 'invite', label: 'People I invite' },
                    { key: 'open', label: 'Anyone who fits' },
                  ]}
                  value={open ? 'open' : 'invite'}
                  onChange={(v) => setOpen(v === 'open')}
                />
                <Text style={kit.hint}>
                  {open ? `Members going to ${city?.name ?? 'the same place'} can find your group and join. You can still invite people.` : 'Only people you invite can join.'}
                </Text>
              </View>
            </>
          )}
          {isWoman && <SwitchRow title="Women only" text="Only women can be invited or join." value={womenOnly} onChange={setWomenOnly} />}
          <AgeRange legend="Ages who can join (optional)" min={MIN_AGE} max={MAX_PREF_AGE} value={ages} onChange={setAges} />
        </Card>
        <View style={{ gap: space[2] }}>
          <Text style={kit.fieldLabel}>{forTrip && open ? 'Who to invite (optional)' : 'Who to invite'}</Text>
          <Text style={kit.hint}>{people.length ? `${invite.length} chosen, up to ${rules.groups.maxPeople - 1}.` : 'Only people you’re connected with can be invited.'}</Text>
          {people.length === 0 ? (
            <Button kind="link" title="Find people to travel with" style={{ alignItems: 'flex-start', paddingHorizontal: 0 }} onPress={() => router.navigate('/trips' as Href)} />
          ) : (
            <PeoplePicker
              people={people}
              chosen={invite}
              room={MAX_GROUP - 1}
              onChange={(next) => {
                setInvite(next)
                touch('invite')
              }}
            />
          )}
          {!!shown('invite') && <Text style={kit.fieldError}>{shown('invite')}</Text>}
        </View>
        <ActionBar title="Start group" busy={busy} error={error} onPress={() => void submit()} />
      </Page>
    </>
  )
}

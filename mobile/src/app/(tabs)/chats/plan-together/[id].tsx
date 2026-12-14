// Invite a connection to plan a trip together: one of your trips, or somewhere new (as the web app's /plan-together/:id).
import { router, Stack, useLocalSearchParams, type Href } from 'expo-router'
import { BriefcaseBusiness, Plus } from 'lucide-react-native'
import { useEffect, useState } from 'react'
import { Pressable, Text, View } from 'react-native'
import { myConversations } from '@lib/chat'
import { cityLabel, type City } from '@lib/cities'
import { addDays, isoDate, shortDates, tripDates } from '@lib/dates'
import { messageOf } from '@lib/errors'
import { ageLabel } from '@lib/options'
import { rules } from '@lib/rules'
import { planTripTogether } from '@lib/together'
import { listMyTrips, type Trip } from '@lib/trips'
import { useChecks } from '@lib/useChecks'
import { checkTripDates, MAX_TRIP_DAYS } from '@lib/validation'
import { DateRangePicker } from '../../../../screens/trips/range'
import { colors, radius, space } from '../../../../theme'
import { CityPhoto } from '../../../../ui/cityphoto'
import { ActionBar, CityPicker } from '../../../../ui/forms'
import { Avatar, Empty, H1, Loading, Notice, Page, s as kit, tap } from '../../../../ui/kit'

export default function PlanTogether() {
  const profileId = useLocalSearchParams<{ id: string }>().id
  const [today] = useState(() => isoDate(new Date()))
  const [who, setWho] = useState<{ name: string; chat: number; photo: string | null; age: string | null } | null | undefined>(undefined)
  const [trips, setTrips] = useState<Trip[] | null>(null)
  const [choice, setChoice] = useState<number | 'new' | null>(null)
  const [city, setCity] = useState<City | null>(null)
  const [start, setStart] = useState('')
  const [end, setEnd] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    Promise.all([myConversations(), listMyTrips()]).then(
      ([all, mine]) => {
        const chat = all?.find((c) => c.kind === 'direct' && c.profile_id === profileId && c.can_message)
        setWho(chat ? { name: chat.display_name, chat: chat.id, photo: chat.photo_path, age: chat.birth_year ? ageLabel(chat.birth_year) : null } : null)
        setTrips(mine ?? [])
        setChoice(mine?.length ? mine[0].id : 'new')
      },
      (e) => setError(messageOf(e)),
    )
  }, [profileId])

  const dates = checkTripDates(start, end, today)
  const somewhereNew = choice === 'new'
  const { shown, touch, validateAll } = useChecks({
    city: somewhereNew && !city ? 'Please choose where you’d like to go.' : null,
    start: somewhereNew ? dates.start : null,
    end: somewhereNew ? dates.end : null,
  })

  async function submit() {
    if (!who || choice === null || !validateAll()) return
    setBusy(true)
    setError(null)
    try {
      await planTripTogether(profileId, somewhereNew ? { cityId: city!.id, start, end } : { tripId: choice })
      router.dismissTo(`/chats/${who.chat}` as Href)
    } catch (e) {
      setError(messageOf(e))
      setBusy(false)
    }
  }

  if (who === null) return <Empty title="Plan a trip together" text="You can plan a trip with people you’re connected with. Once they accept your request, you’ll find this in your chat with them." />
  const option = (key: number | 'new', photo: React.ReactNode, title: string, hint: string, label: string) => {
    const on = choice === key
    return (
      <Pressable
        key={String(key)}
        accessibilityRole="radio"
        accessibilityState={{ checked: on }}
        accessibilityLabel={label}
        onPress={() => {
          tap()
          setChoice(key)
        }}
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: space[3],
          padding: space[3],
          borderRadius: radius.md,
          borderWidth: 1.5,
          borderColor: on ? colors.accent : colors.line,
          backgroundColor: on ? colors.accentTint : colors.card,
        }}
      >
        {photo}
        <View style={{ flex: 1 }}>
          <Text style={[kit.p, kit.strong]}>{title}</Text>
          <Text style={kit.hint}>{hint}</Text>
        </View>
        <View style={{ width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: on ? colors.accent : colors.muted, alignItems: 'center', justifyContent: 'center' }}>
          {on && <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: colors.accent }} />}
        </View>
      </Pressable>
    )
  }

  return (
    <>
      <Stack.Screen options={{ title: 'New plan' }} />
      <Page>
        <H1>Plan a trip together</H1>
        {who && (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space[2] }}>
            <Avatar name={who.name} path={who.photo} size={36} />
            <Text style={kit.p}>
              With <Text style={kit.strong}>{who.name}</Text>
              {who.age ? `, ${who.age}` : ''}
            </Text>
          </View>
        )}
        {!trips || !who ? (
          error ? (
            <Notice text={error} />
          ) : (
            <Loading label="Loading your trips…" />
          )
        ) : (
          <>
            <Text style={kit.fieldLabel}>Choose a trip</Text>
            <View style={{ gap: space[2] }} accessibilityRole="radiogroup">
              {trips.map((t) =>
                option(
                  t.id,
                  <CityPhoto city={t.city.name} country={t.city.country_code} region={t.city.region} width={120} code style={{ width: 48, height: 48, borderRadius: radius.sm }} />,
                  t.city.name,
                  `Your trip · ${shortDates(t.start_date, t.end_date)}`,
                  `${cityLabel(t.city)}, ${tripDates(t.start_date, t.end_date)}`,
                ),
              )}
              {option(
                'new',
                <View style={{ width: 48, height: 48, borderRadius: radius.sm, backgroundColor: colors.paperTint, alignItems: 'center', justifyContent: 'center' }}>
                  <Plus size={22} color={colors.accent} />
                </View>,
                'Somewhere new',
                'Pick a place together',
                'Somewhere new',
              )}
            </View>
            {somewhereNew && (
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
                  onChange={(s, en) => {
                    setStart(s)
                    setEnd(en)
                    touch('start')
                    if (en) touch('end')
                  }}
                />
              </>
            )}
            <View style={{ flexDirection: 'row', gap: space[3], backgroundColor: colors.paperTint, borderRadius: radius.md, padding: space[3] }}>
              <BriefcaseBusiness size={20} color={colors.inkSoft} />
              <Text style={[kit.hint, { flex: 1, color: colors.inkSoft }]}>
                {who.name} gets an invite in your chat. If they say yes, it goes in both your trips with a shared plan board{somewhereNew ? ', and it’s added to your trips too' : ''}.
              </Text>
            </View>
          </>
        )}
        <ActionBar title="Send invite" busy={busy} error={trips ? error : null} onPress={() => void submit()} />
      </Page>
    </>
  )
}

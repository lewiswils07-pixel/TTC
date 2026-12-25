// Add a trip, or change one (as the web app's TripForm): where, when, a note, and whether other members can see it.
import { router, Stack, type Href } from 'expo-router'
import { Eye, EyeOff } from 'lucide-react-native'
import { useEffect, useState } from 'react'
import { Alert } from 'react-native'
import type { City } from '@lib/cities'
import { addDays, isoDate } from '@lib/dates'
import { messageOf } from '@lib/errors'
import { rules } from '@lib/rules'
import { deleteTrip, getTrip, saveTrip, type Trip } from '@lib/trips'
import { useChecks } from '@lib/useChecks'
import { checkNote, checkTripDates, MAX_NOTE, MAX_TRIP_DAYS } from '@lib/validation'
import { colors, space } from '../../theme'
import { ActionBar, CityPicker, SwitchRow, TextArea } from '../../ui/forms'
import { Button, Card, Empty, H1, Loading, Notice, Page } from '../../ui/kit'
import { DateRangePicker } from './range'

/** Loads the trip for /trips/:id/edit; `tripId` undefined adds a new one. */
export function TripForm({ tripId, city }: { tripId?: number; city?: City | null }) {
  const [trip, setTrip] = useState<Trip | null | undefined>(tripId ? undefined : null)
  const [loadError, setLoadError] = useState<string | null>(null)
  useEffect(() => {
    if (tripId) getTrip(tripId).then(setTrip, (e) => setLoadError(messageOf(e)))
  }, [tripId])
  if (loadError) return <Notice text={loadError} />
  if (trip === undefined) return <Loading label="Loading your trip…" />
  if (tripId && !trip) return <Empty title="Trip not found" text="It may have been deleted." />
  return <TripEditor trip={trip} picked={city ?? null} />
}

function TripEditor({ trip, picked }: { trip: Trip | null; picked: City | null }) {
  const [today] = useState(() => isoDate(new Date()))
  const [city, setCity] = useState<City | null>(trip?.city ?? picked)
  const [start, setStart] = useState(trip?.start_date ?? '')
  const [end, setEnd] = useState(trip?.end_date ?? '')
  const [note, setNote] = useState(trip?.note ?? '')
  const [visible, setVisible] = useState(trip ? trip.visibility === 'members' : true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const dates = checkTripDates(start, end, today)
  const errors = { city: city ? null : 'Please choose where you’re going.', start: dates.start, end: dates.end, note: checkNote(note) }
  const { shown, touch, validateAll } = useChecks(errors)

  async function submit() {
    if (!validateAll()) return
    setBusy(true)
    setError(null)
    try {
      const savedId = await saveTrip(
        { city_id: city!.id, start_date: start, end_date: end, flexible_days: trip?.flexible_days ?? 0, note: note.trim() || null, visibility: visible ? 'members' : 'hidden' },
        trip?.id,
      )
      if (trip) router.back()
      else router.replace(`/trips/${savedId}` as Href)
    } catch (e) {
      setError(messageOf(e))
      setBusy(false)
    }
  }

  function remove() {
    if (!trip) return
    Alert.alert(`Delete your trip to ${trip.city.name}?`, 'People going too will no longer see it.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete trip',
        style: 'destructive',
        onPress: async () => {
          setBusy(true)
          setError(null)
          try {
            await deleteTrip(trip.id)
            router.dismissTo('/trips/mine' as Href)
          } catch (e) {
            setError(messageOf(e))
            setBusy(false)
          }
        },
      },
    ])
  }

  return (
    <>
      <Stack.Screen options={{ title: trip ? 'Edit trip' : 'Add a trip' }} />
      <Page>
        <H1>{trip ? `Your trip to ${trip.city.name}` : 'Where are you going?'}</H1>
        <Card style={{ gap: space[5] }}>
          <CityPicker
            label="Destination"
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
          <TextArea
            label="A note for other members (optional)"
            maxLength={MAX_NOTE}
            placeholder="For example, first time in Portugal. Keen on a fado night and a day out to Sintra."
            value={note}
            onChangeText={setNote}
            onBlur={() => touch('note')}
            error={shown('note')}
          />
          <SwitchRow
            icon={visible ? <Eye size={22} color={colors.inkSoft} /> : <EyeOff size={22} color={colors.inkSoft} />}
            title="Let other members see this trip"
            text={visible ? 'So people going at the same time can say hello.' : 'Only you can see it. Turn it back on any time.'}
            value={visible}
            onChange={setVisible}
          />
        </Card>
        <ActionBar title="Save trip" busy={busy} error={error} onPress={() => void submit()}>
          {trip && <Button kind="danger" title="Delete this trip" disabled={busy} onPress={remove} />}
        </ActionBar>
      </Page>
    </>
  )
}

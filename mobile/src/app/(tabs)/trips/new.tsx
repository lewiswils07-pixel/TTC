// Add a trip. A place can come with it, as `city` (from Popular places or a group).
import { useLocalSearchParams } from 'expo-router'
import type { City } from '@lib/cities'
import { TripForm } from '../../../screens/trips/form'

export default function NewTrip() {
  const { city } = useLocalSearchParams<{ city?: string }>()
  let picked: City | null = null
  try {
    picked = city ? (JSON.parse(city) as City) : null
  } catch {
    // Not a place: start empty.
  }
  return <TripForm city={picked} />
}

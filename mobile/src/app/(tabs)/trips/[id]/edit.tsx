// Change one of your trips.
import { useLocalSearchParams } from 'expo-router'
import { TripForm } from '../../../../screens/trips/form'

export default function EditTrip() {
  const { id } = useLocalSearchParams<{ id: string }>()
  return <TripForm tripId={Number(id)} />
}

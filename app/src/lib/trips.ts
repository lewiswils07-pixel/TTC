// The signed-in member's own trips and wishlist. Row-level security limits
// every query here to their own rows; the database also checks the dates.
import { countryPlace, type City } from './cities'
import { friendlyError } from './errors'
import { isoDate } from './dates'
import { supabase } from './supabase'

type Visibility = 'members' | 'hidden'

export type Trip = {
  id: number
  city_id: number
  start_date: string
  end_date: string
  flexible_days: number
  note: string | null
  visibility: Visibility
  city: City
}

export type TripInput = Pick<Trip, 'city_id' | 'start_date' | 'end_date' | 'flexible_days' | 'note' | 'visibility'>

export type WishlistItem = { city_id: number; city: City }

// Until the trips tables are added to a database, the API answers with
// PGRST205 ("could not find the table"). The dashboard hides trips then.
type ApiError = { code?: string } | null
const tablesMissing = (error: ApiError) => error?.code === 'PGRST205' || error?.code === '42P01'

const TRIP_COLUMNS = 'id, city_id, start_date, end_date, flexible_days, note, visibility, city:cities(id, name, country_code, region)'

/**
 * Upcoming and current trips, soonest first. Trips that have ended are left
 * out. Null when this database doesn't have trips yet.
 */
export async function listMyTrips(today = isoDate(new Date())): Promise<Trip[] | null> {
  const { data, error } = await supabase.from('trips').select(TRIP_COLUMNS).gte('end_date', today).order('start_date')
  if (tablesMissing(error)) return null
  if (error) throw friendlyError(error)
  return data as unknown as Trip[]
}

/** Another of your trips to the same place on overlapping dates, so the same trip isn't added twice (round 9 testers). */
export function sameTrip(trips: readonly Pick<Trip, 'id' | 'city_id' | 'start_date' | 'end_date'>[], input: Pick<Trip, 'city_id' | 'start_date' | 'end_date'>, id?: number) {
  return trips.find((t) => t.id !== id && t.city_id === input.city_id && t.start_date <= input.end_date && input.start_date <= t.end_date) ?? null
}

export async function getTrip(id: number): Promise<Trip | null> {
  const { data, error } = await supabase.from('trips').select(TRIP_COLUMNS).eq('id', id).maybeSingle()
  if (error) throw friendlyError(error)
  return data as unknown as Trip | null
}

/** Adds or changes a trip and returns its id. */
export async function saveTrip(trip: TripInput, id?: number): Promise<number> {
  const query = id ? supabase.from('trips').update(trip).eq('id', id) : supabase.from('trips').insert(trip)
  const { data, error } = await query.select('id').single()
  if (error) throw friendlyError(error)
  return data.id as number
}

export async function deleteTrip(id: number): Promise<void> {
  const { error } = await supabase.from('trips').delete().eq('id', id)
  if (error) throw friendlyError(error)
}

/** Null when this database doesn't have the wishlist yet. */
export async function listWishlist(): Promise<WishlistItem[] | null> {
  const [cities, countries] = await Promise.all([
    supabase.from('wishlist').select('city_id, created_at, city:cities(id, name, country_code, region)').order('created_at'),
    // Countries come with database Part 27; before that the list is just towns and cities.
    supabase.from('wishlist_countries').select('country_code, created_at, country:countries(name)').order('created_at'),
  ])
  if (tablesMissing(cities.error)) return null
  if (cities.error) throw friendlyError(cities.error)
  type Row = WishlistItem & { created_at: string }
  const rows = [
    ...(cities.data as unknown as Row[]),
    ...((countries.error ? [] : countries.data) as unknown as { country_code: string; created_at: string; country: { name: string } }[]).map((x) => {
      const city = countryPlace(x.country_code, x.country.name)
      return { city_id: city.id, city, created_at: x.created_at }
    }),
  ]
  return rows.sort((a, b) => a.created_at.localeCompare(b.created_at)).map(({ city_id, city }) => ({ city_id, city }))
}

/** A town, city or country. */
export async function addToWishlist(place: City): Promise<void> {
  const { error } = place.kind === 'country' ? await supabase.from('wishlist_countries').insert({ country_code: place.country_code }) : await supabase.from('wishlist').insert({ city_id: place.id })
  if (error) throw friendlyError(error)
}

export async function removeFromWishlist(place: City): Promise<void> {
  const { error } =
    place.kind === 'country' ? await supabase.from('wishlist_countries').delete().eq('country_code', place.country_code) : await supabase.from('wishlist').delete().eq('city_id', place.id)
  if (error) throw friendlyError(error)
}

export type PopularPlace = { city_id: number; city: string; country_code: string; members: number }

/** Cities several members are heading to soon, busiest first. Empty on a database without it yet. */
export async function popularDestinations(): Promise<PopularPlace[]> {
  const { data, error } = await supabase.rpc('popular_destinations')
  return error ? [] : ((data ?? []) as PopularPlace[])
}

/** Another member's wishlist, for their card. Empty if hidden, or on a database without it yet. */
export async function wishlistOf(profileId: string): Promise<string[]> {
  const { data, error } = await supabase.rpc('wishlist_of', { p_profile: profileId })
  return error ? [] : ((data ?? []) as string[])
}

/** Another member's trip plan, without who made it: the place, the month, how long, and their ideas. */
export type Inspiration = { trip_id: number; city: string; country_code: string; month: string; nights: number; ideas: string[] }

/** Sodalis+: other members' trip plans for inspiration (Lewis, 11 Oct). Empty without Sodalis+ or on a database without it yet. */
export async function planInspiration(): Promise<Inspiration[]> {
  const { data, error } = await supabase.rpc('plan_inspiration')
  return error ? [] : ((data ?? []) as Inspiration[])
}

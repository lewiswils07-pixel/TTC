// Who the member wants to see in suggestions. Gender and distance apply to
// everyone (there's no age matching since 25 Dec), and so do travel style filters (round 8, 23 Oct). Holiday
// preference filters are saved for anyone but only applied while the member has Sodalis+.
import { friendlyError } from './errors'
import { INTERESTED_IN, type Gender } from './options'
import { supabase } from './supabase'

export type Filters = {
  genders: Gender[]
  max_distance_km: number | null
  distance_flexible: boolean
  verified_only: boolean
} & Record<PlusFilter, string[]>

/** Every chip filter: travel style (free since 23 Oct) and holiday preferences (Sodalis+). */
const PLUS_FILTERS = ['paces', 'budgets', 'styles', 'movings', 'travel_oftens', 'bookings', 'group_sizes', 'stays', 'lengths', 'seasons'] as const
export type PlusFilter = (typeof PLUS_FILTERS)[number]
export const NO_PLUS_FILTERS = Object.fromEntries(PLUS_FILTERS.map((k) => [k, []])) as unknown as Record<PlusFilter, string[]>

const COLUMNS = `genders, max_distance_km, distance_flexible, verified_only, ${PLUS_FILTERS.join(', ')}`

export async function getFilters(userId: string): Promise<Filters> {
  const { data, error } = await supabase.from('preferences').select(COLUMNS).eq('profile_id', userId).single()
  if (error) throw friendlyError(error)
  return data as unknown as Filters
}

export async function saveFilters(userId: string, filters: Filters): Promise<void> {
  const { error } = await supabase.from('preferences').update(filters).eq('profile_id', userId)
  if (error) throw friendlyError(error)
}

/** Who they'd like to meet, from sign-up (Lewis, 11 Oct). */
export async function saveMeetPreferences(userId: string, prefs: Pick<Filters, 'genders' | 'max_distance_km'>): Promise<void> {
  const { error } = await supabase.from('preferences').update(prefs).eq('profile_id', userId)
  if (error) throw friendlyError(error)
}

/** What the "I’d like to travel with" row says when closed. */
export function interestedInText(genders: readonly string[]): string {
  if (INTERESTED_IN.every((o) => genders.includes(o.value))) return 'Everyone'
  return (
    INTERESTED_IN.filter((o) => genders.includes(o.value))
      .map((o) => o.label)
      .join(', ') || 'Choose who'
  )
}

export function filterErrors(f: Filters) {
  return { genders: f.genders.length ? null : 'Choose at least one option.' }
}

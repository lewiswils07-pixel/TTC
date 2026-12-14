// The meeting-up guide and who to call in an emergency, shared by the web app and the iPhone app.
import { useEffect, useState } from 'react'
import { peek } from './cache'
import type { MyProfile } from './profile'
import { useSession } from './session-context'
import { supabase } from './supabase'

export const MEETING_TIPS: { title: string; text: string }[] = [
  { title: 'Get to know each other here first', text: 'Chat in the app, and have a video call before you meet. Someone who won’t talk on camera is a reason to be careful.' },
  { title: 'Meet somewhere busy, in daylight', text: 'A café, a museum or a hotel lobby is ideal. Never meet first at a private home or where you’re staying.' },
  {
    title: 'Tell someone you trust',
    text: 'Share who you’re meeting, where and when. In your chat, tap ⋯ then “Share where you’re meeting” to send them a private link, then tap “I’m back safe” when you’re home.',
  },
  { title: 'Keep your own plans', text: 'Arrange your own transport and keep your own booking until you know each other well. You don’t need to share where you’re staying.' },
  { title: 'Never send money', text: 'Don’t send or lend money, buy gift cards, or share bank details with someone you haven’t met, whatever the story. Report anyone who asks.' },
  { title: 'Keep your essentials with you', text: 'Passport, cards and phone stay with you, and keep your phone charged.' },
  { title: 'Trust your instincts', text: 'You can leave at any time, and you don’t owe anyone an explanation. Block or report them from their card or your chat.' },
  { title: 'Before you travel together', text: 'Agree your budget, pace and how you’ll split costs before you book anything, and start with something short.' },
]

export type Numbers = { emergency: string; talk?: { text: string; number: string } }

// Where members live (testers: 999 and Samaritans shown to someone in Spain).
const BY_COUNTRY: Record<string, Numbers> = {
  GB: { emergency: '999', talk: { text: 'To talk to someone, Samaritans are free any time on', number: '116 123' } },
  IE: { emergency: '112', talk: { text: 'To talk to someone, Samaritans are free any time on', number: '116 123' } },
  US: { emergency: '911', talk: { text: 'To talk to someone, call or text the 988 Lifeline on', number: '988' } },
  CA: { emergency: '911', talk: { text: 'To talk to someone, call or text', number: '988' } },
  AU: { emergency: '000', talk: { text: 'To talk to someone, Lifeline is there any time on', number: '13 11 14' } },
  NZ: { emergency: '111', talk: { text: 'To talk to someone, call or text', number: '1737' } },
}
const EUROPE = new Set('AT BE BG HR CY CZ DK EE FI FR DE GR HU IT LV LT LU MT NL PL PT RO SK SI ES SE IS NO CH LI'.split(' '))

/** The numbers for where the member lives, and whether that's in Europe (112 works across Europe and in many other countries). */
export function numbersFor(country: string | null): { local: Numbers | undefined; europe: boolean } {
  return { local: country ? BY_COUNTRY[country] : undefined, europe: country ? EUROPE.has(country) : false }
}

export const tel = (n: string) => `tel:${n.replace(/\s/g, '')}`

/** The member's home country, from their saved profile. Null when signed out or not known yet. */
export function useHomeCountry(): string | null {
  const { session } = useSession()
  const id = session?.user.id
  const [country, setCountry] = useState<string | null>(() => (id ? (peek<MyProfile>(`profile:${id}`)?.profile.home_city?.country_code ?? null) : null))
  useEffect(() => {
    if (!id || country) return
    supabase
      .from('profiles')
      .select('home_city:cities!profiles_home_city_id_fkey(country_code)')
      .eq('id', id)
      .maybeSingle()
      .then(
        ({ data }) => setCountry((data?.home_city as { country_code?: string } | null)?.country_code ?? null),
        () => undefined,
      )
  }, [id, country])
  return country
}

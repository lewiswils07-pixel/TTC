// How complete a profile is, and what to add next (sign-up review item 14).
// Each part makes suggestions work better or helps others say yes.
import { hasCard, type Card } from './card'
import { INTERESTS_MIN } from './options'
import { stepLink } from './onboarding'
import type { Profile } from './profile'

export type StrengthPart = { label: string; done: boolean; to: string }

/** `card` is null until the back of the card is live in the database, and then counts as a part. */
export function profileStrength(p: Profile, interestCount: number, hasTrip: boolean, card: Card | null = null): { percent: number; parts: StrengthPart[] } {
  const parts: StrengthPart[] = [
    { label: 'Add a photo', done: !!p.photo_path, to: stepLink('photo') },
    { label: 'Write a few words about you', done: !!p.bio, to: stepLink('photo') },
    { label: `Pick at least ${INTERESTS_MIN} interests`, done: interestCount >= INTERESTS_MIN, to: stepLink('interests') },
    ...(card ? [{ label: 'Fill in the back of your card', done: hasCard(card), to: stepLink('card') }] : []),
    { label: 'Say how you travel', done: !!(p.pace && p.budget), to: stepLink('travel') },
    { label: 'Answer the rest of your travel style', done: !!(p.travel_style && p.moving && p.travel_often && p.booking && p.group_size), to: stepLink('travel') },
    { label: 'Add a trip', done: hasTrip, to: '/trips/new' },
  ]
  const percent = Math.round((parts.filter((x) => x.done).length / parts.length) * 100)
  return { percent, parts }
}

/** "Done: add a photo, pick 5 interests and add a trip" for the finished steps, as one easy sentence. */
export function doneText(labels: string[]): string {
  const lower = labels.map((l) => l.charAt(0).toLowerCase() + l.slice(1))
  const list = lower.length > 1 ? `${lower.slice(0, -1).join(', ')} and ${lower[lower.length - 1]}` : (lower[0] ?? '')
  return `Done: ${list}`
}

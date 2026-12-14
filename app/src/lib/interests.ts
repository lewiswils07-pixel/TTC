// Searching the interests list: by name, by category, and by other words people use
// ("cinema" finds Film). Used by the interest picker on the web and in the iPhone app.
import type { Interest } from './profile'

export const fold = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')

/** Other words people search with, and the interests they mean (by slug). */
const ALSO: Record<string, string[]> = {
  cinema: ['film'],
  movies: ['film'],
  theater: ['theatre'],
  reading: ['literature'],
  singing: ['choir', 'music-making'],
  games: ['quizzes-games', 'gaming'],
  football: ['watching-sport'],
  rugby: ['watching-sport'],
  drinks: ['wine', 'cocktails', 'whisky-spirits', 'craft-beer', 'traditional-pubs'],
  beer: ['craft-beer', 'traditional-pubs'],
  sea: ['beaches', 'sailing', 'snorkelling', 'ocean-cruises'],
  boats: ['boat-trips', 'sailing', 'river-cruises', 'ocean-cruises'],
  churches: ['sacred-sites'],
  heritage: ['history', 'castles-stately-homes', 'stately-homes', 'archaeology'],
  nature: ['wildlife', 'birdwatching', 'national-parks', 'gardens'],
  food: ['local-cuisine', 'fine-dining', 'street-food', 'food-markets', 'cooking-classes'],
  wellbeing: ['spa', 'yoga', 'pilates', 'meditation'],
  sewing: ['crafts', 'knitting'],
}

export function matchesInterest(i: Interest, q: string): boolean {
  if (fold(i.label).includes(q) || i.slug.includes(q) || (i.category_label && fold(i.category_label).includes(q))) return true
  return Object.entries(ALSO).some(([word, slugs]) => word.startsWith(q) && q.length >= 3 && slugs.includes(i.slug))
}

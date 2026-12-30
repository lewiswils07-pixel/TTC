// How a group looks in Groups for you and Popular right now, shared by the web and iPhone apps (Lewis, 30 Dec: more imagery,
// less text, even tiles). Places use their city photo; an interest gets a picture of its own: an icon on a brand colour.

export type GroupIcon =
  | 'landmark'
  | 'castle'
  | 'palette'
  | 'music'
  | 'drama'
  | 'utensils'
  | 'wine'
  | 'coffee'
  | 'mountain'
  | 'waves'
  | 'flower'
  | 'bird'
  | 'trees'
  | 'bike'
  | 'leaf'
  | 'camera'
  | 'book'
  | 'dumbbell'
  | 'sun'
  | 'sparkles'

const ICONS: [RegExp, GroupIcon][] = [
  [/castle|stately/, 'castle'],
  [/museum|archaeolog|histor|sacred|church|heritage|landmark/, 'landmark'],
  [/\bart|galler|design|architect|craft|knit|paint|sketch|pottery/, 'palette'],
  [/music|concert|choir|opera|gig|jazz|festival/, 'music'],
  [/theatre|film|cinema|comedy|ballet|danc/, 'drama'],
  [/wine|beer|pub|cocktail|whisky|spirit|gin/, 'wine'],
  [/coffee|\btea\b|caf/, 'coffee'],
  [/dining|cuisine|food|cook|market|baking|tapas|restaurant/, 'utensils'],
  [/mountain|hik|walk|trek|climb/, 'mountain'],
  [/kayak|sail|boat|cruise|swim|snorkel|surf|beach|lake|river|\bsea|diving|paddle|island/, 'waves'],
  [/garden|flower/, 'flower'],
  [/wildlife|bird|safari/, 'bird'],
  [/park|forest|nature|camp|outdoor/, 'trees'],
  [/cycl|bike/, 'bike'],
  [/yoga|spa\b|pilates|medit|well/, 'leaf'],
  [/photo/, 'camera'],
  [/read|literat|book|language|writ|learn|quiz/, 'book'],
  [/golf|tennis|sport|run|fitness|gym|ski/, 'dumbbell'],
  [/sun|warm/, 'sun'],
]

/** Rich brand colours for the tiles: burgundy, deep gold, sage, sea and plum. */
const TONES: readonly [string, string][] = [
  ['#8E1B2B', '#561019'],
  ['#A8741F', '#6B4612'],
  ['#4F6B55', '#2E4334'],
  ['#2F5D73', '#1B3746'],
  ['#6B3B5E', '#41223A'],
]

/** The picture for an interest group: an icon and two colours for its background. */
export function interestArt(name: string): { icon: GroupIcon; from: string; to: string } {
  const label = name.toLowerCase()
  const icon = ICONS.find(([test]) => test.test(label))?.[1] ?? 'sparkles'
  let hash = 0
  for (const ch of label) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0
  const [from, to] = TONES[hash % TONES.length]
  return { icon, from, to }
}

/** One short line under a suggested group's name. */
export function groupCount(g: { kind: 'place' | 'interest'; members: number; fans: number }): string {
  if (g.members > 0) return `${g.members} in the group`
  if (g.fans > 1) return g.kind === 'place' ? `${g.fans} going` : `${g.fans} into this`
  return 'New group'
}

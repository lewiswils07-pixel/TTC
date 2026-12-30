// Colours, type and spacing for the iPhone app. Colours come from ../app/brand.json, like the web app's.
import brand from '../../app/brand.json'

const c = brand.colors.light

export const colors = {
  ...c,
  /** Soft burgundy and gold washes, as on the web app (tokens.css). */
  accentTint: '#F5E4E1',
  goldTint: '#F7EBC8',
  photoA: '#EADCC5',
  photoB: '#D6BF9C',
  /** Secondary button edge you can see (about 3:1 on the page), as on the web app (designers, 26 Dec). */
  edge: '#9C9186',
}

/** Font names loaded in src/app/_layout.tsx. On iPhone each weight is its own font. */
export const fonts = {
  serif: 'Newsreader_500Medium',
  body: 'Figtree_400Regular',
  medium: 'Figtree_500Medium',
  semibold: 'Figtree_600SemiBold',
  bold: 'Figtree_700Bold',
}

export const space = { 1: 4, 2: 8, 3: 12, 4: 16, 5: 24, 6: 32, 7: 48 } as const
export const radius = { sm: 8, md: 14, lg: 20, pill: 999 } as const

export const shadow = {
  shadowColor: '#241F1E',
  shadowOpacity: 0.1,
  shadowRadius: 12,
  shadowOffset: { width: 0, height: 4 },
} as const

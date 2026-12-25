// The Sodalis logos, drawn from the same outlines as the web app (../app/src/lib/logo.ts).
import Svg, { Path } from 'react-native-svg'
import { MONOGRAM, PRIMARY_LOGO } from '@lib/logo'
import { colors } from '../theme'

const ratio = (viewBox: string) => {
  const [, , w, h] = viewBox.split(' ').map(Number)
  return w / h
}

export function Logo({ height = 44, color = colors.accent }: { height?: number; color?: string }) {
  return (
    <Svg width={height * ratio(PRIMARY_LOGO.viewBox)} height={height} viewBox={PRIMARY_LOGO.viewBox} accessibilityLabel="Sodalis Collective">
      <Path d={PRIMARY_LOGO.d} fill={color} />
    </Svg>
  )
}

export function Monogram({ size = 40, color = colors.accent }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox={MONOGRAM.viewBox} accessibilityElementsHidden>
      <Path d={MONOGRAM.d} fill={color} />
    </Svg>
  )
}

// The picture for an interest group: its icon in gold on a rich brand colour (as the web app's GroupArt, without the gradient).
import {
  Bike,
  Bird,
  BookOpen,
  Camera,
  Castle,
  Coffee,
  Drama,
  Dumbbell,
  Flower2,
  Landmark,
  Leaf,
  Mountain,
  Music,
  Palette,
  Sparkles,
  Sun,
  Trees,
  UtensilsCrossed,
  Waves,
  Wine,
  type LucideIcon,
} from 'lucide-react-native'
import { View, type StyleProp, type ViewStyle } from 'react-native'
import { interestArt, type GroupIcon } from '@lib/groupLook'
import { colors } from '../theme'

const ICONS: Record<GroupIcon, LucideIcon> = {
  landmark: Landmark,
  castle: Castle,
  palette: Palette,
  music: Music,
  drama: Drama,
  utensils: UtensilsCrossed,
  wine: Wine,
  coffee: Coffee,
  mountain: Mountain,
  waves: Waves,
  flower: Flower2,
  bird: Bird,
  trees: Trees,
  bike: Bike,
  leaf: Leaf,
  camera: Camera,
  book: BookOpen,
  dumbbell: Dumbbell,
  sun: Sun,
  sparkles: Sparkles,
}

export function GroupArt({ name, style }: { name: string; style?: StyleProp<ViewStyle> }) {
  const { icon, from } = interestArt(name)
  const Icon = ICONS[icon]
  return (
    <View style={[{ backgroundColor: from, alignItems: 'center', justifyContent: 'center' }, style]}>
      <Icon size={40} strokeWidth={1.5} color={colors.gold} />
    </View>
  )
}

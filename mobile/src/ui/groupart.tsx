// The picture for an interest group: a real photo of it over its icon in gold on a brand colour (as the web app's GroupArt).
import { Image } from 'expo-image'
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
import { sized, useCityPhoto } from '@lib/cityPhotos'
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
  const photo = useCityPhoto(name)
  const Icon = ICONS[icon]
  return (
    <View style={[{ backgroundColor: from, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }, style]}>
      <Icon size={40} strokeWidth={1.5} color={colors.gold} />
      {photo && (
        <Image source={{ uri: sized(photo, 400) }} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }} contentFit="cover" transition={250} accessibilityIgnoresInvertColors />
      )}
    </View>
  )
}

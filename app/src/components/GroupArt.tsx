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
} from 'lucide-react'
import { interestArt, type GroupIcon } from '../lib/groupLook'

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

/** The picture for an interest group: its icon in gold on a rich brand colour. */
export function GroupArt({ name, className = '' }: { name: string; className?: string }) {
  const { icon, from, to } = interestArt(name)
  const Icon = ICONS[icon]
  return (
    <span className={`group-art-fill ${className}`} style={{ background: `linear-gradient(150deg, ${from}, ${to})` }} aria-hidden="true">
      <Icon size={40} strokeWidth={1.5} />
    </span>
  )
}

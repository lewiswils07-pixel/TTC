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
import { sized, useCityPhoto } from '../lib/cityPhotos'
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

/** The picture for an interest group: a real photo of it (food for Fine dining, a castle for Castles) found the same way as
 *  city photos (Lewis, 30 Dec), over its icon in gold on a brand colour while it loads or when there's none. */
export function GroupArt({ name, className = '' }: { name: string; className?: string }) {
  const { icon, from, to } = interestArt(name)
  const photo = useCityPhoto(name)
  const Icon = ICONS[icon]
  return (
    <span className={`group-art-fill ${className}`} style={{ background: `linear-gradient(150deg, ${from}, ${to})` }} aria-hidden="true">
      <Icon size={40} strokeWidth={1.5} />
      {photo && <img src={sized(photo, 400)} alt="" loading="lazy" onLoad={(e) => e.currentTarget.classList.add('is-loaded')} />}
    </span>
  )
}

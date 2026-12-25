// A member on Who's going: their photo, name, age and home, badges, and what you share.
// The same wording as the web app's card (../app/src/routes/forYou/PersonCard.tsx).
import { Image } from 'expo-image'
import { Blend, MapPin, Route, Tag } from 'lucide-react-native'
import { Text, View } from 'react-native'
import { nearYou, type FeedPerson } from '@lib/feed'
import { homeLabel, LOTS_IN_COMMON, listLabels } from '@lib/matching'
import type { MemberExtras } from '@lib/member'
import { sharedStyle } from '@lib/member'
import { ageLabel } from '@lib/options'
import { usePhotoUrl } from '@lib/photo'
import type { MyProfile } from '@lib/profile'
import { Badge, H2, P, s as kit } from './kit'
import { colors, fonts, radius, space } from '../theme'

export function PersonHead({ person, myHome, big = false }: { person: FeedPerson; myHome: string | null; big?: boolean }) {
  const photo = usePhotoUrl(person.photo_path)
  const width = big ? 132 : 104
  return (
    <View style={{ flexDirection: 'row', gap: space[4], alignItems: 'flex-start' }}>
      <View style={{ width, height: (width * 4) / 3, borderRadius: radius.md, overflow: 'hidden', backgroundColor: colors.photoA, alignItems: 'center', justifyContent: 'center' }}>
        {photo ? (
          <Image source={{ uri: photo }} style={{ width: '100%', height: '100%' }} contentFit="cover" transition={150} accessibilityIgnoresInvertColors />
        ) : (
          <Text style={{ fontFamily: fonts.serif, fontSize: 44, color: '#FFF' }}>{person.display_name.slice(0, 1).toUpperCase()}</Text>
        )}
      </View>
      <View style={{ flex: 1, gap: space[2] }}>
        <H2>{person.display_name}</H2>
        <P muted>{[person.birth_year && ageLabel(person.birth_year), homeLabel(person)].filter(Boolean).join(' · ')}</P>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space[2] }}>
          {person.verified && <Badge text="Verified" />}
          {person.score >= LOTS_IN_COMMON && <Badge gold text="Lots in common" icon={<Blend size={15} color={colors.goldInk} />} />}
          {nearYou(person, myHome) && <Badge text="Near you" icon={<MapPin size={15} color={colors.inkSoft} />} />}
          {person.online && <Badge text="Active today" icon={<View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: colors.success }} />} />}
        </View>
      </View>
    </View>
  )
}

/** "What you share": interests, places and travel style in plain words. */
export function WhatYouShare({ person, extras, mine }: { person: Pick<FeedPerson, 'shared_interests' | 'shared_places'>; extras: MemberExtras | null; mine: MyProfile['profile'] | undefined }) {
  const style = sharedStyle(extras, mine)
  const shares = [
    person.shared_interests.length > 0 && {
      Icon: Tag,
      label: 'Interests',
      text: listLabels(
        person.shared_interests.map((x) => x.toLowerCase()),
        4,
      ),
    },
    person.shared_places.length > 0 && { Icon: MapPin, label: 'Places', text: `you both want to see ${listLabels(person.shared_places, 3)}` },
    style.length > 0 && { Icon: Route, label: 'Travel style', text: listLabels(style, 3) },
  ].filter((x) => !!x)
  if (!shares.length) return null
  return (
    <View style={{ gap: space[3] }}>
      <Text style={{ fontFamily: fonts.bold, fontSize: 14, color: colors.muted }}>What you share</Text>
      {shares.map(({ Icon, label, text }) => (
        <View key={label} style={{ flexDirection: 'row', gap: space[3], alignItems: 'flex-start' }}>
          <View style={{ width: 34, height: 34, borderRadius: 10, backgroundColor: colors.accentTint, alignItems: 'center', justifyContent: 'center' }}>
            <Icon size={18} color={colors.accent} />
          </View>
          <P style={{ flex: 1 }}>
            <Text style={kit.strong}>{label}</Text> · {text}
          </P>
        </View>
      ))}
    </View>
  )
}

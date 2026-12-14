// A place's photo filling its box, over warm branded art while it loads or when there's none (as the web app's CityPhoto).
import { Image } from 'expo-image'
import { Text, View, type StyleProp, type ViewStyle } from 'react-native'
import { sized, useCityPhoto } from '@lib/cityPhotos'
import { colors, fonts } from '../theme'

export function CityPhoto({
  city,
  country,
  region,
  width = 400,
  code = false,
  style,
}: {
  city: string
  country?: string | null
  region?: string | null
  width?: number
  code?: boolean
  style?: StyleProp<ViewStyle>
}) {
  const photo = useCityPhoto(city, country, region)
  return (
    <View style={[{ backgroundColor: photo?.color ?? colors.photoB, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' }, style]}>
      {code && <Text style={{ fontFamily: fonts.serif, fontSize: 34, letterSpacing: 2, color: colors.gold }}>{city.slice(0, 3).toUpperCase()}</Text>}
      {photo && (
        <Image source={{ uri: sized(photo, width) }} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }} contentFit="cover" transition={250} accessibilityIgnoresInvertColors />
      )}
    </View>
  )
}

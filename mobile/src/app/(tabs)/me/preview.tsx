// "See your card as others do": your card in other members' suggestions, front and back (as the web app's /profile/preview).
import { Stack } from 'expo-router'
import { Image } from 'expo-image'
import { useEffect, useState } from 'react'
import { Text, View } from 'react-native'
import { peek, remember } from '@lib/cache'
import { cityLabel } from '@lib/cities'
import { ageFromDate, ageLabel } from '@lib/options'
import { usePhotoUrl } from '@lib/photo'
import { listInterests, type Interest } from '@lib/profile'
import { useSession } from '@lib/session-context'
import { useMyProfile } from '@lib/useMyProfile'
import { CardBack, ProfileExtras } from '../../../ui/extras'
import { Button, Card, H1, H2, Loading, P, Page, s as kit } from '../../../ui/kit'
import { go } from '../../../ui/links'
import { colors, fonts, radius, space } from '../../../theme'

export default function CardPreview() {
  const { session } = useSession()
  const { data } = useMyProfile(session!.user.id)
  const [interests, setInterests] = useState<Interest[]>(() => peek('interests') ?? [])
  useEffect(() => {
    remember('interests', listInterests()).then(setInterests, () => undefined)
  }, [])
  const photo = usePhotoUrl(data?.profile.photo_path)
  if (!data) return <Loading label="Loading your card…" />
  const { profile, interestIds, card } = data
  const name = profile.display_name ?? ''
  const age = profile.birth_date ? ageFromDate(profile.birth_date) : profile.birth_year ? ageLabel(profile.birth_year) : null
  const mine = interests.filter((i) => interestIds.includes(i.id))

  return (
    <>
      <Stack.Screen options={{ title: 'Your card' }} />
      <Page>
        <H1>How others see you</H1>
        <P muted>
          This is your card in other members’ suggestions. They also see why we suggest you, such as interests you share or a trip at the same time. Your date of birth, email and exact location are
          never shown.
        </P>
        <Card style={{ padding: 0, overflow: 'hidden' }}>
          <View style={{ aspectRatio: 3 / 4, backgroundColor: colors.photoA, alignItems: 'center', justifyContent: 'center' }}>
            {photo ? (
              <Image source={{ uri: photo }} style={{ width: '100%', height: '100%' }} contentFit="cover" />
            ) : (
              <Text style={{ fontFamily: fonts.serif, fontSize: 90, color: '#fff' }}>{name.slice(0, 1).toUpperCase()}</Text>
            )}
            <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, padding: space[4], backgroundColor: 'rgba(36,31,30,0.55)' }}>
              <Text style={{ fontFamily: fonts.serif, fontSize: 28, color: '#fff' }}>
                {name}
                {age !== null && <Text style={{ fontFamily: fonts.body }}>, {age}</Text>}
              </Text>
              {profile.home_city && <Text style={{ fontFamily: fonts.medium, fontSize: 16, color: '#fff' }}>{cityLabel(profile.home_city)}</Text>}
            </View>
          </View>
          <View style={{ padding: space[4], gap: space[4] }}>
            {mine.length > 0 && (
              <View style={{ gap: space[2] }}>
                <Text style={{ fontFamily: fonts.bold, fontSize: 14, color: colors.muted }}>Interests</Text>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space[2] }}>
                  {mine.map((i) => (
                    <View key={i.id} style={{ paddingHorizontal: 12, paddingVertical: 6, borderRadius: radius.pill, backgroundColor: colors.paperTint }}>
                      <Text style={[kit.hint, { color: colors.ink }]}>{i.label}</Text>
                    </View>
                  ))}
                </View>
              </View>
            )}
            {data.more && <ProfileExtras name={name} extras={{ photo_book: data.more.photo_book, holiday_prefs: data.more.holiday_prefs, room_sharing: profile.room_sharing }} />}
            {profile.travelling_with && <P>Travels with: {profile.travelling_with}</P>}
          </View>
        </Card>
        {card && card.card_answers.length > 0 && (
          <Card style={{ gap: space[3] }}>
            <H2>When they turn your card over</H2>
            <CardBack name={name} answers={card.card_answers} />
          </Card>
        )}
        <P muted>Once you’re connected, they can also see your bio and how you like to travel.</P>
        <Button kind="secondary" title="Edit my profile" onPress={() => go('/onboarding?step=1')} />
      </Page>
    </>
  )
}

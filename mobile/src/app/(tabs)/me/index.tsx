// Me: your profile at the top, Sodalis+, your account, and the safety guides.
import { router, Stack } from 'expo-router'
import { BookOpen, Coffee, FileText, LifeBuoy, Lock, Pencil, Settings, ShieldCheck, SlidersHorizontal } from 'lucide-react-native'
import { Text, View } from 'react-native'
import { brand } from '@lib/brand'
import { stepLink } from '@lib/onboarding'
import { ageFromDate, ageLabel } from '@lib/options'
import { useSession } from '@lib/session-context'
import { useMyProfile } from '@lib/useMyProfile'
import { Avatar, Button, Card, H2, Label, Loading, Notice, P, Page, Row, s as kit } from '../../../ui/kit'
import { Monogram } from '../../../ui/logo'
import { openWeb } from '../../../ui/web'
import { colors, fonts, space } from '../../../theme'

const icon = { size: 22, color: colors.inkSoft }

export default function Me() {
  const { session } = useSession()
  const { data, error } = useMyProfile(session!.user.id)
  if (error) return <Notice text={error} />
  if (!data) return <Loading label="Loading your profile…" />
  const { profile } = data
  return (
    <>
      <Stack.Screen options={{ title: 'Me', headerLargeTitleEnabled: true }} />
      <Page>
        <Card style={{ gap: space[4] }}>
          <View style={{ flexDirection: 'row', gap: space[4], alignItems: 'center' }}>
            <Avatar name={profile.display_name ?? '?'} path={profile.photo_path} size={84} rounded={42} />
            <View style={{ flex: 1, gap: 2 }}>
              <H2>{profile.display_name}</H2>
              <P muted>
                {profile.birth_date ? ageFromDate(profile.birth_date) : ageLabel(profile.birth_year)} · {profile.home_city ? profile.home_city.name : 'Home not set'}
              </P>
              {profile.member_number && <Text style={[kit.hint, { color: colors.goldInk, fontFamily: fonts.semibold }]}>Founding member No. {profile.member_number}</Text>}
            </View>
          </View>
          {profile.headline && <P style={{ fontFamily: fonts.serif, fontSize: 19 }}>“{profile.headline}”</P>}
          {profile.bio && <P>{profile.bio}</P>}
          <Button kind="secondary" title="Edit your profile" icon={<Pencil size={18} color={colors.ink} />} onPress={() => openWeb('/profile')} />
          <Button kind="link" title={profile.photo_path ? 'Change photo' : 'Add a photo'} onPress={() => openWeb(stepLink('photo'))} />
        </Card>

        <Card style={{ padding: 0 }}>
          <Row title={brand.plusName} detail="What it adds, and your plan" icon={<Monogram size={26} />} onPress={() => router.push('/me/plus')} last />
        </Card>

        <Label>Your account</Label>
        <Card style={{ padding: 0 }}>
          <Row title="Filters" detail="Who you see on Trips" icon={<SlidersHorizontal {...icon} />} onPress={() => openWeb('/filters')} />
          <Row title="Settings" detail="Sign out, delete your account" icon={<Settings {...icon} />} onPress={() => router.push('/me/settings')} />
          <Row title="Privacy choices" icon={<Lock {...icon} />} onPress={() => openWeb('/settings/privacy')} last />
        </Card>

        <Label>Safety guides</Label>
        <Card style={{ padding: 0 }}>
          <Row title="Meeting up safely" icon={<Coffee {...icon} />} onPress={() => openWeb('/meeting-safely')} />
          <Row title="Community rules" icon={<ShieldCheck {...icon} />} onPress={() => openWeb('/community-rules')} />
          <Row title="Help" icon={<LifeBuoy {...icon} />} onPress={() => openWeb('/help')} last />
        </Card>
        <P muted>To report someone, tap ⋯ on their card or in your chat with them.</P>

        <Label>The small print</Label>
        <Card style={{ padding: 0 }}>
          <Row title="Terms of use" icon={<FileText {...icon} />} onPress={() => openWeb('/terms')} />
          <Row title="Privacy notice" icon={<BookOpen {...icon} />} onPress={() => openWeb('/privacy')} last />
        </Card>
      </Page>
    </>
  )
}

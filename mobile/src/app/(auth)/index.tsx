// The first screen for someone signed out: what Sodalis is, then Join or Sign in.
import { Redirect, router } from 'expo-router'
import { Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { needsPasswordChoice } from '@lib/auth'
import { brand } from '@lib/brand'
import { useSession } from '@lib/session-context'
import { Button, H1, P, s as kit } from '../../ui/kit'
import { Logo } from '../../ui/logo'
import { openWeb } from '../../ui/web'
import { colors, space } from '../../theme'

export default function Welcome() {
  const { session } = useSession()
  // Signed in with a code but closed the app before choosing a password: ask again.
  if (session && needsPasswordChoice(session.user)) return <Redirect href="/sign-in" />
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.paper }}>
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: space[5], gap: space[5] }}>
        <Logo height={96} />
        <H1 style={{ textAlign: 'center' }}>{brand.tagline}</H1>
        <P muted style={{ textAlign: 'center' }}>
          A members’ club for people who love to travel. See who’s going where you are, and plan trips together.
        </P>
      </View>
      <View style={{ paddingHorizontal: space[5], paddingBottom: space[4], gap: space[3] }}>
        <Button title="Join, it’s free" onPress={() => router.push({ pathname: '/sign-in', params: { mode: 'join' } })} />
        <Button title="Sign in" kind="secondary" onPress={() => router.push({ pathname: '/sign-in', params: { mode: 'signin' } })} />
        <Text style={[kit.hint, { textAlign: 'center' }]}>
          By continuing you agree to our{' '}
          <Text style={{ color: colors.accent, textDecorationLine: 'underline' }} onPress={() => openWeb('/terms')}>
            terms
          </Text>
          ,{' '}
          <Text style={{ color: colors.accent, textDecorationLine: 'underline' }} onPress={() => openWeb('/privacy')}>
            privacy notice
          </Text>{' '}
          and{' '}
          <Text style={{ color: colors.accent, textDecorationLine: 'underline' }} onPress={() => openWeb('/community-rules')}>
            community rules
          </Text>
          .
        </Text>
      </View>
    </SafeAreaView>
  )
}

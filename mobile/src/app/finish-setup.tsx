// Someone who signed in but hasn't finished their profile. The step-by-step set-up comes to the iPhone
// app in the next batch; until then it opens on the web app.
import { SafeAreaView } from 'react-native-safe-area-context'
import { View } from 'react-native'
import { signOut } from '@lib/auth'
import { Button, H1, P } from '../ui/kit'
import { Logo } from '../ui/logo'
import { openWeb } from '../ui/web'
import { colors, space } from '../theme'

export default function FinishSetup() {
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.paper }}>
      <View style={{ flex: 1, justifyContent: 'center', padding: space[5], gap: space[4] }}>
        <Logo height={64} />
        <H1>Finish setting up your profile</H1>
        <P muted>A few quick steps so members can see who you are and where you’re going. Sign in on the web app with the same email, then come back here.</P>
        <Button title="Finish on the web app" onPress={() => openWeb('/onboarding')} />
        <Button kind="link" title="Sign out" onPress={() => void signOut()} />
      </View>
    </SafeAreaView>
  )
}

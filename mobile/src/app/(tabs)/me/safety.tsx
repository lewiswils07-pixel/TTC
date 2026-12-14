// Safety: blocked members, telling someone you trust, how to report, privacy choices, guides and who to call.
// The iPhone version of the web app's Profile safety page (../app/src/routes/Profile.tsx SafetyPanel).
import { router, Stack } from 'expo-router'
import { BookOpen, Coffee, Flag, Hand, Lock, Phone, Share2 } from 'lucide-react-native'
import { Text, View } from 'react-native'
import { EmergencyNumbers } from '../../../ui/emergency'
import { Card, Label, P, Page, Row, s as kit } from '../../../ui/kit'
import { go } from '../../../ui/links'
import { colors, space } from '../../../theme'

const icon = { size: 22, color: colors.accent }

export default function Safety() {
  return (
    <>
      <Stack.Screen options={{ title: 'Safety' }} />
      <Page>
        <Card style={{ padding: 0, overflow: 'hidden' }}>
          <Row title="Blocked members" detail="See or unblock anyone you’ve blocked." icon={<Hand {...icon} />} onPress={() => router.push('/me/blocked')} />
          <Row title="Tell someone you trust" detail="Share where and when you’re meeting with a friend." icon={<Share2 {...icon} />} onPress={() => go('/meeting-safely')} />
          <View style={[kit.row, kit.rowLine]}>
            <Flag {...icon} />
            <View style={{ flex: 1 }}>
              <Text style={kit.rowTitle}>Report someone</Text>
              <Text style={kit.hint}>Use “Block or report” on their card, or the ⋯ menu in a chat. We read every report.</Text>
            </View>
          </View>
          <Row title="Privacy choices" detail="Choose which optional tools we use." icon={<Lock {...icon} />} onPress={() => router.push('/me/privacy')} last />
        </Card>
        <Label>Safety guides</Label>
        <Card style={{ padding: 0, overflow: 'hidden' }}>
          <Row title="Meeting up safely" detail="How to plan a first meet-up and travel together with confidence." icon={<Coffee {...icon} />} onPress={() => go('/meeting-safely')} />
          <Row title="Community rules" detail="How we look after each other in the Collective." icon={<BookOpen {...icon} />} onPress={() => go('/community-rules')} last />
        </Card>
        <Card style={{ flexDirection: 'row', gap: space[3], backgroundColor: colors.goldTint }}>
          <Phone {...icon} />
          <View style={{ flex: 1, gap: space[1] }}>
            <Text style={[kit.strong, { fontSize: 17 }]}>If you need help now</Text>
            <EmergencyNumbers />
          </View>
        </Card>
        <P muted style={{ textAlign: 'center' }}>
          A real person reads every report.
        </P>
      </Page>
    </>
  )
}

// Help and contact: common questions, and an email address that reaches a person. Questions from ../app/src/lib/help.ts.
// The question about the paid plan is left out on iPhone (Apple's rules on paying outside the App Store).
import { ChevronDown } from 'lucide-react-native'
import { useState } from 'react'
import { Linking, Pressable, Text, View } from 'react-native'
import { brand } from '@lib/brand'
import { HELP_QUESTIONS } from '@lib/help'
import { EmergencyNumbers } from '../ui/emergency'
import { Button, Card, H1, H2, Label, P, Page, s as kit } from '../ui/kit'
import { go } from '../ui/links'
import { colors, space } from '../theme'

export default function Help() {
  const [open, setOpen] = useState<string | null>(null)
  return (
    <Page>
      <H1>How can we help?</H1>
      <P muted>Answers to common questions, or talk to us.</P>
      <Label>Common questions</Label>
      {HELP_QUESTIONS.filter((x) => !x.plus).map((x) => {
        const shown = open === x.q
        return (
          <Card key={x.q} style={{ padding: 0, overflow: 'hidden' }}>
            <Pressable accessibilityRole="button" accessibilityState={{ expanded: shown }} onPress={() => setOpen(shown ? null : x.q)} style={[kit.row, { minHeight: 56 }]}>
              <Text style={[kit.rowTitle, { flex: 1 }]}>{x.q}</Text>
              <ChevronDown size={20} color={colors.muted} style={shown ? { transform: [{ rotate: '180deg' }] } : undefined} />
            </Pressable>
            {shown && (
              <View style={{ paddingHorizontal: space[4], paddingBottom: space[4], gap: space[2] }}>
                <P>{x.a}</P>
                {x.link && <Button kind="link" title={x.link.label} style={{ alignSelf: 'flex-start', paddingHorizontal: 0 }} onPress={() => go(x.link!.to)} />}
              </View>
            )}
          </Card>
        )
      })}
      {brand.supportEmail && (
        <Card style={{ gap: space[3] }}>
          <H2>Still need a hand?</H2>
          <P>Email us about anything, from a question to something that worried you. A real person reads every message.</P>
          <Button title="Email us" onPress={() => void Linking.openURL(`mailto:${brand.supportEmail}?subject=${encodeURIComponent(`${brand.shortName} help`)}`)} />
        </Card>
      )}
      <Card style={{ gap: space[2], backgroundColor: colors.goldTint }}>
        <Text style={[kit.strong, { fontSize: 17 }]}>If you need help now</Text>
        <EmergencyNumbers />
        <Button kind="link" title="Meeting up safely" style={{ alignSelf: 'flex-start', paddingHorizontal: 0 }} onPress={() => go('/meeting-safely')} />
      </Card>
    </Page>
  )
}

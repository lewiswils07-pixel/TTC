// Privacy choices: turn optional tools on or off. Same wording as the web app's PrivacyChoicesPage (../app/src/routes/Settings.tsx).
import { router, Stack } from 'expo-router'
import { useEffect, useState } from 'react'
import { Text, View } from 'react-native'
import { messageOf } from '@lib/errors'
import { myPrivacyChoices, PRIVACY_TOOLS, savePrivacyChoices, type PrivacyChoices } from '@lib/privacy'
import { useSession } from '@lib/session-context'
import { ActionBar, SwitchRow } from '../../../ui/forms'
import { Card, Label, Loading, P, Page, s as kit } from '../../../ui/kit'
import { colors, radius, space } from '../../../theme'

export default function PrivacyChoicesScreen() {
  const userId = useSession().session!.user.id
  const [choices, setChoices] = useState<PrivacyChoices | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  useEffect(() => {
    myPrivacyChoices().then(
      (c) => setChoices(c ?? { measuring: false, marketing: false }),
      () => setChoices({ measuring: false, marketing: false }),
    )
  }, [])

  if (!choices) return <Loading label="Loading your choices…" />
  const all = PRIVACY_TOOLS.every((t) => choices[t.key])

  async function save() {
    setBusy(true)
    setError(null)
    try {
      await savePrivacyChoices(userId, choices!)
      router.back()
    } catch (e) {
      setError(messageOf(e))
      setBusy(false)
    }
  }

  return (
    <>
      <Stack.Screen options={{ title: 'Privacy choices' }} />
      <Page>
        <P muted>Choose which optional tools we use when you use the app. You can change your mind here at any time.</P>
        <Card style={{ paddingVertical: space[2] }}>
          <SwitchRow title="Allow all" text={all ? 'All tools are on.' : 'Only the tools the app needs are on.'} value={all} onChange={(on) => setChoices({ measuring: on, marketing: on })} />
        </Card>
        <Label>Optional tools</Label>
        <Card style={{ gap: space[2], paddingVertical: space[2] }}>
          <View style={{ flexDirection: 'row', gap: space[3], alignItems: 'flex-start', paddingVertical: space[2] }}>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={kit.rowTitle}>Needed for the app to work</Text>
              <Text style={kit.hint}>These let you sign in, chat and keep your account safe, so they can’t be turned off.</Text>
            </View>
            <View style={{ paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.sm, backgroundColor: colors.paperTint }}>
              <Text style={[kit.hint, { fontSize: 13 }]}>Always on</Text>
            </View>
          </View>
          {PRIVACY_TOOLS.map((t) => (
            <SwitchRow key={t.key} title={t.title} text={t.text} value={choices[t.key]} onChange={(on) => setChoices({ ...choices, [t.key]: on })} />
          ))}
        </Card>
        <P muted>None of these tools track you across other apps and websites.</P>
        <ActionBar title="Save choices" busy={busy} error={error} onPress={save} />
      </Page>
    </>
  )
}

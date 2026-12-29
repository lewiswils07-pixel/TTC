// Report a member (or one of their messages), with the choice to block them too.
import { router, Stack, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { Pressable, Text, View } from 'react-native'
import { messageOf } from '@lib/errors'
import { blockMember, MAX_REPORT_DETAILS, REPORT_REASONS, reportMember, reportMessage, type ReportReason } from '@lib/safety'
import { Button, Field, Notice, P, Page, s as kit } from '../ui/kit'
import { announceBlocked } from '../ui/safety'
import { colors, radius, space } from '../theme'

export default function Report() {
  const { id, name, message } = useLocalSearchParams<{ id: string; name: string; message?: string }>()
  const [reason, setReason] = useState<ReportReason | null>(null)
  const [details, setDetails] = useState('')
  const [tried, setTried] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [sent, setSent] = useState(false)

  async function send(alsoBlock: boolean) {
    setTried(true)
    if (!reason) return
    setBusy(true)
    setError(null)
    try {
      if (message) await reportMessage(Number(message), reason, details)
      else await reportMember(id, reason, details)
      if (alsoBlock) {
        await blockMember(id)
        announceBlocked(id, `Thanks for telling us. We’ll look into it, and you won’t see ${name} again.`)
        router.back()
      } else setSent(true)
    } catch (e) {
      setError(messageOf(e))
    } finally {
      setBusy(false)
    }
  }

  if (sent)
    return (
      <Page>
        <Notice kind="success" text={`Thanks for telling us. We’ll look into it. ${name} isn’t told who reported them.`} />
        <Button title="Done" onPress={() => router.back()} />
      </Page>
    )

  return (
    <Page>
      <Stack.Screen options={{ title: name ? `Report ${name}` : 'Report' }} />
      <Text style={kit.fieldLabel}>What’s happened?</Text>
      <View style={{ gap: space[2] }}>
        {REPORT_REASONS.map((r) => (
          <Pressable
            key={r.value}
            accessibilityRole="radio"
            accessibilityState={{ checked: reason === r.value }}
            onPress={() => setReason(r.value)}
            style={{
              minHeight: 48,
              borderRadius: radius.md,
              borderWidth: 1.5,
              borderColor: reason === r.value ? colors.accent : colors.line,
              backgroundColor: reason === r.value ? colors.accentTint : colors.card,
              justifyContent: 'center',
              paddingHorizontal: space[4],
            }}
          >
            <P>{r.label}</P>
          </Pressable>
        ))}
      </View>
      {tried && !reason && <Text style={kit.fieldError}>Please choose what’s wrong.</Text>}
      <Field
        label="Anything else we should know? (optional)"
        hint={`Only our team sees this. ${MAX_REPORT_DETAILS - details.length} characters left.`}
        value={details}
        onChangeText={setDetails}
        maxLength={MAX_REPORT_DETAILS}
        multiline
        style={{ minHeight: 96, paddingTop: 14, textAlignVertical: 'top' }}
      />
      <P muted>Blocking too means you won’t see each other again. {name} isn’t told who reported them.</P>
      <Notice text={error} />
      <Button kind="danger" title={busy ? 'Sending…' : `Report and block ${name}`} busy={busy} onPress={() => send(true)} />
      <Button kind="secondary" title="Report only" disabled={busy} onPress={() => send(false)} />
    </Page>
  )
}

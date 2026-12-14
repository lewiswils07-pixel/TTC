// Account and data: your sign-in email, choose or change your password, download your data, delete your account.
// Apple asks every app with accounts to let members delete them inside the app. Same wording as the web app's Account.tsx.
import { Stack } from 'expo-router'
import { File, Paths } from 'expo-file-system'
import * as Sharing from 'expo-sharing'
import { TriangleAlert } from 'lucide-react-native'
import { useState } from 'react'
import { Alert, Text, View } from 'react-native'
import { deleteMyAccount, myData, signOutHere } from '@lib/account'
import { CODE_LENGTH, hasPassword, MIN_PASSWORD, ReauthNeeded, setPassword } from '@lib/auth'
import { messageOf } from '@lib/errors'
import { useSession } from '@lib/session-context'
import { checkCode, checkNewPassword } from '@lib/validation'
import { Button, Card, Field, H2, Label, Notice, P, Page, s as kit } from '../../../ui/kit'
import { colors, space } from '../../../theme'

const CONFIRM_WORD = 'DELETE'

export default function Account() {
  const { session } = useSession()
  const [busy, setBusy] = useState<'download' | 'delete' | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [typed, setTyped] = useState('')

  async function download() {
    setBusy('download')
    setError(null)
    try {
      const { name, text } = await myData()
      const file = new File(Paths.cache, name)
      if (file.exists) file.delete()
      file.create()
      file.write(text)
      await Sharing.shareAsync(file.uri, { mimeType: 'application/json', UTI: 'public.json', dialogTitle: 'Save your data' })
    } catch (e) {
      setError(messageOf(e))
    } finally {
      setBusy(null)
    }
  }

  async function remove() {
    setBusy('delete')
    setError(null)
    try {
      await deleteMyAccount(session!.user.id)
      Alert.alert('Your account has been deleted', 'Thank you for being part of the Collective. You’re welcome back any time.')
      await signOutHere()
    } catch (e) {
      setError(messageOf(e))
      setBusy(null)
    }
  }

  return (
    <>
      <Stack.Screen options={{ title: 'Account and data' }} />
      <Page>
        <Label>Signing in</Label>
        <Card style={{ flexDirection: 'row', justifyContent: 'space-between', gap: space[3] }}>
          <Text style={kit.rowTitle}>Email</Text>
          <Text style={[kit.hint, { flexShrink: 1, textAlign: 'right' }]} numberOfLines={1}>
            {session?.user.email}
          </Text>
        </Card>
        <Notice text={error} />
        <PasswordCard had={hasPassword(session?.user)} />

        <Label>Your data</Label>
        <Card style={{ gap: space[3] }}>
          <H2 style={{ fontSize: 22 }}>Download my data</H2>
          <P>A file with everything we hold about you: your profile, trips, connections, the messages you’ve sent and your settings.</P>
          <Button kind="secondary" title={busy === 'download' ? 'Preparing…' : 'Download my data'} busy={busy === 'download'} disabled={busy !== null} onPress={download} />
          <P muted>Choose Save to Files, or send it to yourself.</P>
        </Card>

        <Card style={{ gap: space[3], borderColor: colors.danger }}>
          <View style={{ flexDirection: 'row', gap: space[2], alignItems: 'center' }}>
            <TriangleAlert size={22} color={colors.danger} />
            <H2 style={{ fontSize: 22 }}>Delete my account</H2>
          </View>
          <P>
            This removes your profile, photos, trips, connections and messages for good. People you’ve chatted with will no longer see your messages. If you started a group, another member takes it
            over. It can’t be undone.
          </P>
          {!deleting ? (
            <Button kind="danger" title="Delete my account" onPress={() => setDeleting(true)} />
          ) : (
            <>
              <Field label={`Type ${CONFIRM_WORD} to confirm`} value={typed} onChangeText={setTyped} autoCapitalize="characters" autoCorrect={false} autoComplete="off" />
              <View style={{ flexDirection: 'row', gap: space[3] }}>
                <Button
                  flex
                  kind="secondary"
                  title="Keep my account"
                  disabled={busy !== null}
                  onPress={() => {
                    setDeleting(false)
                    setTyped('')
                  }}
                />
                <Button
                  flex
                  kind="danger"
                  title={busy === 'delete' ? 'Deleting…' : 'Delete for good'}
                  busy={busy === 'delete'}
                  disabled={typed.trim().toUpperCase() !== CONFIRM_WORD || busy !== null}
                  onPress={remove}
                />
              </View>
            </>
          )}
        </Card>
      </Page>
    </>
  )
}

/** Choose or change the password used to sign in. */
function PasswordCard({ had }: { had: boolean }) {
  const [value, setValue] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [saved, setSaved] = useState(false)
  const [tried, setTried] = useState(false)
  // Set when the server wants the emailed code first.
  const [code, setCode] = useState<string | null>(null)
  const changing = had || saved

  async function save() {
    setTried(true)
    if (checkNewPassword(value) || (code !== null && checkCode(code))) return
    setBusy(true)
    setError(null)
    try {
      await setPassword(value, code ?? undefined)
      setSaved(true)
      setValue('')
      setCode(null)
      setTried(false)
    } catch (e) {
      if (e instanceof ReauthNeeded) setCode('')
      else setError(messageOf(e))
    } finally {
      setBusy(false)
    }
  }

  return (
    <Card style={{ gap: space[3] }}>
      <H2 style={{ fontSize: 22 }}>{changing ? 'Change your password' : 'Choose a password'}</H2>
      <P muted>{changing ? 'You sign in with your email and password.' : 'Sign in with a password instead of waiting for an emailed code.'} You stay signed in on each device until you sign out.</P>
      <Field
        label={changing ? 'New password' : 'Password'}
        hint={`At least ${MIN_PASSWORD} characters.`}
        value={value}
        onChangeText={(v) => {
          setValue(v)
          setSaved(false)
          setError(null)
        }}
        secureTextEntry
        textContentType="newPassword"
        autoComplete="new-password"
        error={(tried && checkNewPassword(value)) || error}
      />
      {code !== null && (
        <Field
          label="Code from your email"
          hint={`To keep your account safe, we’ve emailed you a ${CODE_LENGTH}-digit code. Enter it to save your new password.`}
          value={code}
          onChangeText={(v) => {
            setCode(v)
            setError(null)
          }}
          keyboardType="number-pad"
          textContentType="oneTimeCode"
          autoComplete="one-time-code"
          maxLength={CODE_LENGTH + 2}
          error={tried ? checkCode(code) : null}
        />
      )}
      <Button kind="secondary" title={busy ? 'Saving…' : 'Save password'} busy={busy} onPress={save} />
      <Notice kind="success" text={saved ? 'Password saved. Use it next time you sign in.' : null} />
    </Card>
  )
}

// Settings: sign out, and delete your account (Apple asks every app with accounts to offer this inside the app).
import { Stack } from 'expo-router'
import { TriangleAlert } from 'lucide-react-native'
import { useState } from 'react'
import { Alert, Text, View } from 'react-native'
import { deleteMyAccount, signOutHere } from '@lib/account'
import { signOut } from '@lib/auth'
import { messageOf } from '@lib/errors'
import { useSession } from '@lib/session-context'
import { Button, Card, Field, H2, Label, Notice, P, Page, Row } from '../../../ui/kit'
import { openWeb } from '../../../ui/web'
import { colors, space } from '../../../theme'

const CONFIRM_WORD = 'DELETE'

export default function SettingsScreen() {
  const { session } = useSession()
  const [deleting, setDeleting] = useState(false)
  const [typed, setTyped] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  function confirmSignOut() {
    Alert.alert('Sign out?', 'You can sign in again with your email and password, or an emailed code.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign out', style: 'destructive', onPress: () => void signOut() },
    ])
  }

  async function remove() {
    setBusy(true)
    setError(null)
    try {
      await deleteMyAccount(session!.user.id)
      Alert.alert('Your account has been deleted', 'Thank you for being part of the Collective.')
      await signOutHere()
    } catch (e) {
      setError(messageOf(e))
      setBusy(false)
    }
  }

  return (
    <>
      <Stack.Screen options={{ title: 'Settings' }} />
      <Page>
        <Card style={{ padding: 0 }}>
          <Row title="Password and your data" detail="Change your password, download your data" onPress={() => openWeb('/account')} last />
        </Card>
        <Button kind="secondary" title="Sign out" onPress={confirmSignOut} />

        <Label>Danger zone</Label>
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
              <Notice text={error} />
              <View style={{ flexDirection: 'row', gap: space[3] }}>
                <Button
                  flex
                  kind="secondary"
                  title="Keep my account"
                  disabled={busy}
                  onPress={() => {
                    setDeleting(false)
                    setTyped('')
                  }}
                />
                <Button flex kind="danger" title={busy ? 'Deleting…' : 'Delete for good'} busy={busy} disabled={typed.trim().toUpperCase() !== CONFIRM_WORD} onPress={remove} />
              </View>
            </>
          )}
        </Card>
        <Text accessibilityElementsHidden style={{ height: space[4] }} />
      </Page>
    </>
  )
}

// Blocked members: see or unblock anyone you've blocked. Same wording as the web app's Requests page.
import { Stack } from 'expo-router'
import { useCallback, useEffect, useState } from 'react'
import { Alert, Text, View } from 'react-native'
import { peek, remember } from '@lib/cache'
import { messageOf } from '@lib/errors'
import { myBlocks, unblockMember, type BlockedMember } from '@lib/safety'
import { refreshTabCounts } from '@lib/tabCounts'
import { Button, Card, Empty, Loading, Notice, P, Page, s as kit } from '../../../ui/kit'
import { space } from '../../../theme'

export default function Blocked() {
  const [blocked, setBlocked] = useState<BlockedMember[] | null>(() => peek('blocks') ?? null)
  const [busy, setBusy] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [status, setStatus] = useState<string | null>(null)
  const load = useCallback(
    () =>
      remember('blocks', myBlocks()).then(
        (b) => setBlocked(b ?? []),
        (e) => setError(messageOf(e)),
      ),
    [],
  )
  useEffect(() => {
    void load()
  }, [load])

  const unblock = (b: BlockedMember) =>
    Alert.alert(`Unblock ${b.display_name}?`, 'You’ll both see each other again.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Unblock',
        onPress: async () => {
          setBusy(b.profile_id)
          setError(null)
          try {
            await unblockMember(b.profile_id)
            setStatus(`${b.display_name} is unblocked.`)
            refreshTabCounts()
            await load()
          } catch (e) {
            setError(messageOf(e))
          } finally {
            setBusy(null)
          }
        },
      },
    ])

  return (
    <>
      <Stack.Screen options={{ title: 'Blocked members' }} />
      <Page>
        <Notice kind="success" text={status} />
        <Notice text={error} />
        {!blocked && !error && <Loading label="Loading…" />}
        {blocked && blocked.length === 0 && <Empty title="No one blocked" text="If you block someone, you won’t see each other anywhere. You can unblock them here." />}
        {blocked && blocked.length > 0 && (
          <>
            <P muted>You can’t see each other. If you unblock someone, you’ll both see each other again.</P>
            <Card style={{ padding: 0, overflow: 'hidden' }}>
              {blocked.map((b, i) => (
                <View key={b.profile_id} style={[kit.row, i < blocked.length - 1 && kit.rowLine, { gap: space[3] }]}>
                  <Text style={[kit.rowTitle, { flex: 1 }]}>{b.display_name}</Text>
                  <Button kind="link" title="Unblock" accessibilityLabel={`Unblock ${b.display_name}`} busy={busy === b.profile_id} onPress={() => unblock(b)} />
                </View>
              ))}
            </Card>
          </>
        )}
      </Page>
    </>
  )
}

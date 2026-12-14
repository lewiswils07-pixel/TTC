// Share where you're meeting with someone you trust: where and when, a private link, and "I'm back safe"
// (as the web app's /messages/:id/share).
import DateTimePicker from '@react-native-community/datetimepicker'
import { Stack, useLocalSearchParams } from 'expo-router'
import { Shield } from 'lucide-react-native'
import { useCallback, useEffect, useState } from 'react'
import { Linking, Share, Text, TextInput, View } from 'react-native'
import { myConversations, type Conversation } from '@lib/chat'
import { messageOf } from '@lib/errors'
import { roughly, rules } from '@lib/rules'
import { useSession } from '@lib/session-context'
import { checkIn, createShare, emailHref, MAX_NOTE, MAX_PLACE, meetTime, myShares, shareText, shareUrl, stopSharing, textHref, type MeetupShare } from '@lib/share'
import { useChecks } from '@lib/useChecks'
import { useMyProfile } from '@lib/useMyProfile'
import { colors, space } from '../../../../theme'
import { ActionBar, TextArea } from '../../../../ui/forms'
import { Button, Card, Empty, Field, H1, H2, Loading, Notice, P, Page, s as kit } from '../../../../ui/kit'

function checkPlace(place: string): string | null {
  return place.trim().length < 2 ? 'Please say where you’re meeting, such as the name of a café and the town.' : null
}
function checkWhen(when: Date | null): string | null {
  if (!when) return 'Please pick the day and time you’re meeting.'
  const t = when.getTime()
  if (t < Date.now() - 12 * 60 * 60 * 1000) return 'That time has already passed.'
  if (t > Date.now() + rules.meetups.maxDaysAhead * 86_400_000) return `Links are for meet-ups in the next ${roughly(rules.meetups.maxDaysAhead)}.`
  return null
}

export default function ShareMeetup() {
  const conversationId = Number(useLocalSearchParams<{ id: string }>().id)
  const { session } = useSession()
  const { data: mine } = useMyProfile(session!.user.id)
  const [chat, setChat] = useState<Conversation | null | undefined>(undefined)
  const [shares, setShares] = useState<MeetupShare[]>([])
  const [place, setPlace] = useState('')
  const [when, setWhen] = useState<Date | null>(null)
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [status, setStatus] = useState<string | null>(null)
  const { shown, touch, validateAll, reset } = useChecks({ place: checkPlace(place), when: checkWhen(when) })
  const me = mine?.profile.display_name ?? 'I'
  const reload = useCallback(() => myShares(conversationId).then(setShares), [conversationId])

  useEffect(() => {
    Promise.all([myConversations(), myShares(conversationId)]).then(
      ([all, list]) => {
        setChat(all?.find((c) => c.id === conversationId) ?? null)
        setShares(list)
      },
      (e) => setError(messageOf(e)),
    )
  }, [conversationId])

  async function run(key: string, action: () => Promise<void>) {
    setBusy(key)
    setError(null)
    try {
      await action()
    } catch (e) {
      setError(messageOf(e))
    } finally {
      setBusy(null)
    }
  }
  function create() {
    if (!validateAll()) return
    void run('create', async () => {
      await createShare(conversationId, place.trim(), when!, note.trim())
      await reload()
      setPlace('')
      setWhen(null)
      setNote('')
      reset()
      setStatus('Your link is ready. Send it to someone you trust.')
    })
  }

  if (chat === undefined && !error) return <Loading label="Loading…" />
  if (!chat) return <Empty title="Chat not found" text={error ?? 'It may have ended.'} />

  return (
    <>
      <Stack.Screen options={{ title: `Meeting ${chat.display_name}` }} />
      <Page>
        <H1>Share where you’re meeting</H1>
        <P muted>Keep the details in one place, and let someone you trust see them too. They get a private link, and you can tell them when you’re back safe.</P>
        <Notice kind="success" text={status} />
        <Notice text={error} />
        {shares.length > 0 && (
          <>
            <H2>Your links</H2>
            {shares.map((s) => (
              <Card key={s.id} style={{ gap: space[2] }}>
                <Text style={[kit.p, kit.strong]}>{meetTime(s.meet_at)}</Text>
                <P>{s.place}</P>
                <Text style={kit.hint}>With {s.meeting_with.map((p) => p.name).join(', ') || 'your chat'}</Text>
                {s.checked_in_at ? <Notice kind="success" text="You’ve said you’re back safe. Anyone with the link can see this." /> : null}
                <FriendSend share={s} member={me} />
                <View style={{ flexDirection: 'row', gap: space[3] }}>
                  <Button kind="secondary" flex title="Share" disabled={busy !== null} onPress={() => void Share.share({ message: `${shareText(s, me)} ${shareUrl(s.token)}` })} />
                  {!s.checked_in_at && (
                    <Button
                      kind="secondary"
                      flex
                      title="I’m back safe"
                      disabled={busy !== null}
                      onPress={() =>
                        void run(`in-${s.id}`, async () => {
                          await checkIn(s.id)
                          await reload()
                          setStatus('Checked in. The person you sent it to can see you’re back safe.')
                        })
                      }
                    />
                  )}
                </View>
                <Button
                  kind="link"
                  title="Stop sharing this link"
                  disabled={busy !== null}
                  onPress={() =>
                    void run(`stop-${s.id}`, async () => {
                      await stopSharing(s.id)
                      await reload()
                      setStatus('Link stopped. It no longer shows anything.')
                    })
                  }
                />
              </Card>
            ))}
          </>
        )}
        {shares.length > 0 && <H2>Share another meet-up</H2>}
        <Card style={{ gap: space[4] }}>
          <Field
            label="Where"
            hint="A busy café or public place is best for a first meet."
            placeholder="For example, the café opposite Leeds station"
            maxLength={MAX_PLACE}
            value={place}
            onChangeText={(v) => {
              setPlace(v)
              if (shown('place')) touch('place')
            }}
            onBlur={() => touch('place')}
            error={shown('place')}
          />
          <View style={{ gap: space[2] }}>
            <Text style={kit.fieldLabel}>When</Text>
            <Text style={kit.hint}>Any day up to {roughly(rules.meetups.maxDaysAhead)} ahead, in your own time.</Text>
            <View style={{ alignItems: 'flex-start' }}>
              {!when ? (
                <Button
                  kind="secondary"
                  title="Pick a day and time"
                  onPress={() => {
                    const next = new Date()
                    next.setHours(next.getHours() + 2, 0, 0, 0)
                    setWhen(next)
                  }}
                />
              ) : (
                <DateTimePicker
                  mode="datetime"
                  display="compact"
                  locale="en-GB"
                  value={when ?? new Date()}
                  minimumDate={new Date()}
                  maximumDate={new Date(Date.now() + rules.meetups.maxDaysAhead * 86_400_000)}
                  themeVariant="light"
                  accentColor={colors.accent}
                  onChange={(_, d) => {
                    if (d) setWhen(d)
                    touch('when')
                  }}
                />
              )}
            </View>
            {!!shown('when') && <Text style={kit.fieldError}>{shown('when')}</Text>}
          </View>
          <TextArea label="Anything else (optional)" maxLength={MAX_NOTE} value={note} onChangeText={setNote} placeholder="For example, I’ll text you by 6pm." />
        </Card>
        <Card style={{ gap: space[2], backgroundColor: colors.goldTint }}>
          <View style={{ flexDirection: 'row', gap: space[2], alignItems: 'center' }}>
            <Shield size={20} color={colors.goldInk} />
            <Text style={[kit.p, kit.strong]}>Someone you trust</Text>
          </View>
          <P muted>
            Next, you can send the link by email or text. It shows {chat.kind === 'group' ? `your group, ${chat.display_name}` : chat.display_name}’s first name, age, home town and member number,
            never their photo or contact details. It stops working two days after you meet.
          </P>
        </Card>
        <ActionBar title={busy === 'create' ? 'Making your link…' : 'Share the details'} busy={busy === 'create'} onPress={create} />
      </Page>
    </>
  )
}

/** Send the link to a friend by email or text, from the phone's own apps. */
function FriendSend({ share, member }: { share: MeetupShare; member: string }) {
  const [email, setEmail] = useState('')
  return (
    <View style={{ gap: space[2] }}>
      <Text style={kit.fieldLabel}>Your friend’s email (optional)</Text>
      <View style={{ flexDirection: 'row', gap: space[2] }}>
        <TextInput
          style={[kit.input, { flex: 1 }]}
          keyboardType="email-address"
          autoCapitalize="none"
          autoComplete="email"
          value={email}
          onChangeText={setEmail}
          accessibilityLabel="Your friend’s email"
        />
        <Button title="Email it" onPress={() => void Linking.openURL(emailHref(share, member, email))} />
      </View>
      <Button kind="secondary" title="Text it to a friend" onPress={() => void Linking.openURL(textHref(share, member))} />
    </View>
  )
}

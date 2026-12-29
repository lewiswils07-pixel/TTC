// Check your ID: the iPhone version of the web app's /verify-id. Didit's check opens in a sheet inside the app.
// (Didit's own built-in iPhone check needs the App Store build, which Expo Go can't run.)
import { Stack, useFocusEffect } from 'expo-router'
import * as WebBrowser from 'expo-web-browser'
import { useCallback, useState } from 'react'
import { finishIdCheck, idCheckLive, idCheckWords, myIdCheck, startIdCheck, type IdCheck } from '@lib/idCheck'
import { Button, Card, H1, Loading, Notice, P, Page } from '../../../ui/kit'
import { colors, space } from '../../../theme'

const TIPS = [
  'Have your passport with you if you can. A driving licence works too.',
  'If your phone asks, hold your passport against the back of it so it can read the chip inside. This is the surest check.',
  'Find good light, without glare on the photo.',
  'Your ID photos go to our checking partner, Didit, not to other members. We only keep whether you passed.',
]

export default function VerifyId() {
  const [live, setLive] = useState<boolean | null>(null)
  const [check, setCheck] = useState<IdCheck | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const load = useCallback(async () => {
    const [on, c] = await Promise.all([idCheckLive(), myIdCheck()])
    setLive(on)
    setCheck(c)
  }, [])
  useFocusEffect(
    useCallback(() => {
      void load()
    }, [load]),
  )

  async function start() {
    setBusy(true)
    setError(null)
    try {
      const url = await startIdCheck()
      await WebBrowser.openBrowserAsync(url, { presentationStyle: WebBrowser.WebBrowserPresentationStyle.PAGE_SHEET, controlsColor: colors.accent, toolbarColor: colors.paper })
      // The sheet is closed: ask how it went.
      await finishIdCheck(null)
      await load()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong. Please try again in a minute.')
    } finally {
      setBusy(false)
    }
  }

  const words = idCheckWords(check)
  return (
    <>
      <Stack.Screen options={{ title: 'ID check' }} />
      <Page>
        <H1>{words.title}</H1>
        <P muted>{words.text}</P>
        {live === null ? (
          <Loading label="Loading…" />
        ) : !live ? (
          <Card>
            <P>ID checks are coming soon. We’ll let you know when you can check yours.</P>
          </Card>
        ) : words.canStart ? (
          <>
            <Card style={{ gap: space[3] }}>
              {TIPS.map((t) => (
                <P key={t}>{t}</P>
              ))}
            </Card>
            <Notice text={error} />
            <Button title={check?.status === 'Declined' ? 'Try again' : 'Check my ID'} busy={busy} onPress={start} />
            {check?.triesLeft === 1 && <P muted>This is your last try this month.</P>}
          </>
        ) : null}
      </Page>
    </>
  )
}

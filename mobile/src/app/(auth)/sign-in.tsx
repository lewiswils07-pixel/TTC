// Join with an emailed code then a password, sign in with a password, or get a code when it's forgotten.
// The same steps and wording as the web app's sign-in (../app/src/routes/SignIn.tsx).
import { Stack, useLocalSearchParams } from 'expo-router'
import { useEffect, useRef, useState, type ComponentRef } from 'react'
import { KeyboardAvoidingView, ScrollView, Text, TextInput, View } from 'react-native'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { useSession } from '@lib/session-context'
import { brand } from '@lib/brand'
import { CODE_LENGTH, hasPassword, MIN_PASSWORD, needsPasswordChoice, ReauthNeeded, sendCode, setPassword, signInWithPassword, skipPassword, verifyCode } from '@lib/auth'
import { messageOf } from '@lib/errors'
import { checkCode, checkEmail, checkNewPassword, checkPassword } from '@lib/validation'
import { useHold } from '../../session'
import { Button, Field, H1, Notice, P, s as kit } from '../../ui/kit'
import { colors, fonts, radius, space } from '../../theme'

const RESEND_SECONDS = 60
const KNOWN_KEY = 'sodalis.signedInBefore'

type Mode = 'signin' | 'join'
type Stage = 'start' | 'code' | 'password'
type CodeReason = 'join' | 'forgot' | 'code'

export default function SignIn() {
  const params = useLocalSearchParams<{ mode?: Mode }>()
  const { session } = useSession()
  const { setHolding } = useHold()
  const [mode, setMode] = useState<Mode>(params.mode ?? 'join')
  const [stage, setStage] = useState<Stage>(session && needsPasswordChoice(session.user) ? 'password' : 'start')
  const [reason, setReason] = useState<CodeReason>('join')
  const [email, setEmail] = useState('')
  const [password, setPasswordValue] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [code, setCode] = useState('')
  const [reauth, setReauth] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [shown, setShown] = useState(false)
  const [wait, setWait] = useState(0)
  const codeBox = useRef<ComponentRef<typeof TextInput>>(null)

  useEffect(() => {
    if (!params.mode) AsyncStorage.getItem(KNOWN_KEY).then((v) => v === '1' && setMode('signin'))
  }, [params.mode])
  useEffect(() => {
    if (wait <= 0) return
    const t = setTimeout(() => setWait((n) => n - 1), 1000)
    return () => clearTimeout(t)
  }, [wait])

  const go = (next: Stage) => {
    setStage(next)
    setError(null)
    setShown(false)
  }
  const done = () => {
    void AsyncStorage.setItem(KNOWN_KEY, '1')
    setHolding(false)
  }

  async function requestCode(why: CodeReason) {
    if (checkEmail(email)) return setShown(true)
    setReason(why)
    setBusy(true)
    setError(null)
    try {
      await sendCode(email)
      go('code')
      setCode('')
      setWait(RESEND_SECONDS)
      setTimeout(() => codeBox.current?.focus(), 300)
    } catch (e) {
      setError(messageOf(e))
    } finally {
      setBusy(false)
    }
  }

  async function submitStart() {
    if (mode === 'join') return requestCode('join')
    setShown(true)
    if (checkEmail(email) || checkPassword(password)) return
    setBusy(true)
    setError(null)
    try {
      await signInWithPassword(email, password)
      done()
    } catch (e) {
      setError(messageOf(e))
      setBusy(false)
    }
  }

  async function verify(digits: string) {
    if (busy) return
    setBusy(true)
    setError(null)
    // Stay on these screens if they still need to choose a password.
    setHolding(true)
    try {
      const signedIn = await verifyCode(email, digits)
      void AsyncStorage.setItem(KNOWN_KEY, '1')
      if (reason === 'forgot' || !hasPassword(signedIn.user)) {
        go('password')
        setBusy(false)
      } else done()
    } catch (e) {
      setHolding(false)
      setError(messageOf(e))
      setBusy(false)
    }
  }

  async function savePassword() {
    setShown(true)
    if (checkNewPassword(newPassword) || (reauth !== null && checkCode(reauth))) return
    setBusy(true)
    setError(null)
    try {
      await setPassword(newPassword, reauth ?? undefined)
      done()
    } catch (e) {
      if (e instanceof ReauthNeeded) setReauth('')
      else setError(messageOf(e))
      setBusy(false)
    }
  }

  async function notNow() {
    setBusy(true)
    await skipPassword()
    done()
  }

  const joining = mode === 'join' && reason === 'join'
  const step =
    stage === 'start'
      ? mode === 'join'
        ? 'Join · 1 of 3'
        : 'Sign in'
      : stage === 'code'
        ? joining
          ? 'Join · 2 of 3'
          : 'Sign in'
        : joining
          ? 'Join · 3 of 3'
          : reason === 'forgot'
            ? 'New password'
            : 'Your password'
  const digits = code.replace(/\D/g, '')

  return (
    <KeyboardAvoidingView behavior="padding" style={{ flex: 1, backgroundColor: colors.paper }}>
      <Stack.Screen options={{ headerTitle: step, headerTitleStyle: { fontFamily: fonts.medium, color: colors.muted } }} />
      <ScrollView contentContainerStyle={{ padding: space[5], paddingTop: 110, gap: space[4] }} keyboardShouldPersistTaps="handled" contentInsetAdjustmentBehavior="never">
        {stage === 'start' && (
          <>
            <H1>{mode === 'join' ? 'What’s your email?' : 'Welcome back'}</H1>
            <P muted>{mode === 'join' ? `We’ll send you a ${CODE_LENGTH}-digit code to check it’s you.` : 'Sign in to see who’s going your way.'}</P>
            <Field
              label="Email address"
              value={email}
              onChangeText={(v) => {
                setEmail(v)
                setError(null)
              }}
              keyboardType="email-address"
              textContentType={mode === 'signin' ? 'username' : 'emailAddress'}
              autoComplete="email"
              autoCapitalize="none"
              autoCorrect={false}
              returnKeyType={mode === 'join' ? 'send' : 'next'}
              onSubmitEditing={mode === 'join' ? submitStart : undefined}
              error={(shown && checkEmail(email)) || (mode === 'join' ? error : null)}
            />
            {mode === 'join' && <P muted>🔒 Never shown to other members.</P>}
            {mode === 'signin' && (
              <>
                <Field
                  label="Password"
                  value={password}
                  onChangeText={(v) => {
                    setPasswordValue(v)
                    setError(null)
                  }}
                  secureTextEntry
                  textContentType="password"
                  autoComplete="current-password"
                  returnKeyType="go"
                  onSubmitEditing={submitStart}
                  error={(shown && checkPassword(password)) || error}
                />
                <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                  <Button kind="link" title="Email me a code instead" disabled={busy} onPress={() => requestCode('code')} />
                  <Button kind="link" title="Forgotten password?" disabled={busy} onPress={() => requestCode('forgot')} />
                </View>
              </>
            )}
            {mode === 'join' && (
              <P muted>
                <Text style={kit.strong}>{brand.name} is for travel friendships.</Text> No romantic approaches, ever. Joining means you agree to keep it that way.
              </P>
            )}
            <Button title={busy ? (mode === 'join' ? 'Sending…' : 'Signing in…') : mode === 'join' ? 'Send my code' : 'Sign in'} busy={busy} onPress={submitStart} />
            <View style={{ flexDirection: 'row', justifyContent: 'center', alignItems: 'center' }}>
              <P muted>{mode === 'join' ? 'Already a member?' : 'New here?'}</P>
              <Button
                kind="link"
                title={mode === 'join' ? 'Sign in' : 'Join, it’s free'}
                onPress={() => {
                  setMode(mode === 'join' ? 'signin' : 'join')
                  setError(null)
                  setShown(false)
                }}
              />
            </View>
          </>
        )}

        {stage === 'code' && (
          <>
            <H1>Check your email</H1>
            <P muted>
              We’ve sent a {CODE_LENGTH}-digit code to <Text style={kit.strong}>{email.trim()}</Text>
            </P>
            <TextInput
              ref={codeBox}
              accessibilityLabel="Your code"
              value={code}
              onChangeText={(v) => {
                setCode(v)
                setError(null)
                const d = v.replace(/\D/g, '')
                if (d.length === CODE_LENGTH) void verify(d)
              }}
              keyboardType="number-pad"
              textContentType="oneTimeCode"
              autoComplete="one-time-code"
              maxLength={CODE_LENGTH + 2}
              style={{
                minHeight: 64,
                borderRadius: radius.md,
                borderWidth: 1,
                borderColor: error ? colors.danger : colors.line,
                backgroundColor: colors.card,
                textAlign: 'center',
                fontFamily: fonts.semibold,
                fontSize: 30,
                letterSpacing: 10,
                color: colors.ink,
              }}
            />
            <P muted>It can take a minute to arrive. Check your junk folder too.</P>
            <Notice text={(shown && checkCode(code)) || error} />
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Button kind="link" title={wait > 0 ? `Send a new code in ${wait}s` : 'Send a new code'} disabled={busy || wait > 0} onPress={() => requestCode(reason)} />
              <Button kind="link" title="Change email" onPress={() => go('start')} />
            </View>
            <Button
              title={busy ? 'Checking…' : 'Continue'}
              busy={busy}
              onPress={() => {
                setShown(true)
                if (!checkCode(code)) void verify(digits)
              }}
            />
          </>
        )}

        {stage === 'password' && (
          <>
            <H1>{reason === 'forgot' ? 'Choose a new password' : 'Choose a password'}</H1>
            <P muted>You’ll only need it if you sign in on a new phone.</P>
            <Field
              label="Password"
              value={newPassword}
              onChangeText={(v) => {
                setNewPassword(v)
                setError(null)
              }}
              secureTextEntry
              textContentType="newPassword"
              autoComplete="new-password"
              error={(shown && checkNewPassword(newPassword)) || error}
            />
            <P style={{ color: newPassword.length >= MIN_PASSWORD ? colors.success : colors.muted }}>
              {newPassword.length >= MIN_PASSWORD ? '✓' : '○'} At least {MIN_PASSWORD} characters
            </P>
            {reauth !== null && (
              <Field
                label="Code from your email"
                hint={`To keep your account safe, we’ve emailed you a ${CODE_LENGTH}-digit code. Enter it to save your password.`}
                value={reauth}
                onChangeText={setReauth}
                keyboardType="number-pad"
                textContentType="oneTimeCode"
                error={shown ? checkCode(reauth) : null}
              />
            )}
            <P muted style={{ textAlign: 'center' }}>
              Once you’re in, you stay signed in.
            </P>
            <Button title={busy ? 'Saving…' : reason === 'forgot' ? 'Save password' : 'Create my account'} busy={busy} onPress={savePassword} />
            <Button kind="link" title="Not now, I’ll use emailed codes" disabled={busy} onPress={notNow} />
          </>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  )
}

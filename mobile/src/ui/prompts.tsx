// The cards at the top of Me: "Finish your profile", notes from the team, "Did you meet?" and "Would you recommend us?".
// Same wording and saving as the web app's routes/profile/Prompts.tsx.
import { Check, ChevronRight } from 'lucide-react-native'
import { useEffect, useState } from 'react'
import { Pressable, Text, TextInput, View } from 'react-native'
import { dismissNotice, myNotices, type Notice as TeamNotice } from '@lib/admin'
import { brand } from '@lib/brand'
import { keep, peek, remember } from '@lib/cache'
import type { Card as CardAnswers } from '@lib/card'
import { messageOf } from '@lib/errors'
import { answerNps, npsDue } from '@lib/kpis'
import { answerMeet, meetPrompts, type MeetPrompt } from '@lib/meet'
import type { Profile } from '@lib/profile'
import { rules } from '@lib/rules'
import { doneText, profileStrength } from '@lib/strength'
import { colors, fonts, radius, space } from '../theme'
import { Avatar, Button, Card, H2, Notice, P, s as kit, tap } from './kit'
import { go } from './links'

/** "Finish your profile": a bar and what's left, ticked as each part is done. Hidden once it's complete. */
export function Strength({ profile, interestCount, hasTrip, card }: { profile: Profile; interestCount: number; hasTrip: boolean; card: CardAnswers | null }) {
  const { percent, parts } = profileStrength(profile, interestCount, hasTrip, card)
  const todo = parts.filter((p) => !p.done)
  const done = parts.filter((p) => p.done)
  if (!todo.length) return null
  return (
    <Card style={{ gap: space[2] }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: space[3] }}>
        <H2 style={{ fontSize: 22 }}>Finish your profile</H2>
        <Text style={{ fontFamily: fonts.bold, fontSize: 14, color: colors.goldInk }}>
          {done.length} of {parts.length} done
        </Text>
      </View>
      {/* No sentence under the title, and a gold bar, as on the web app (Lewis, 30 Dec). */}
      <View
        style={{ height: 8, borderRadius: 4, backgroundColor: colors.line, overflow: 'hidden', marginBottom: space[1] }}
        accessibilityRole="progressbar"
        accessibilityValue={{ min: 0, max: 100, now: percent }}
      >
        <View style={{ width: `${percent}%`, height: '100%', borderRadius: 4, backgroundColor: colors.gold }} />
      </View>
      {todo.map((p, i) => (
        <Pressable
          key={p.label}
          accessibilityRole="button"
          onPress={() => {
            tap()
            go(p.to)
          }}
          style={({ pressed }) => [
            { flexDirection: 'row', alignItems: 'center', gap: space[3], minHeight: 50, borderTopWidth: i > 0 ? 1 : 0, borderTopColor: colors.line },
            pressed && { opacity: 0.6 },
          ]}
        >
          <View style={{ width: 24, height: 24, borderRadius: 12, borderWidth: 2, borderStyle: 'dashed', borderColor: colors.muted }} />
          <Text style={[kit.p, { flex: 1, fontFamily: fonts.medium }]}>{p.label}</Text>
          <ChevronRight size={20} color={colors.muted} />
        </Pressable>
      ))}
      {done.length > 0 && (
        <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: space[3], paddingTop: space[3], borderTopWidth: 1, borderTopColor: colors.line }}>
          <View style={{ width: 24, height: 24, borderRadius: 12, backgroundColor: colors.success, alignItems: 'center', justifyContent: 'center' }}>
            <Check size={15} color="#FFF" strokeWidth={3} />
          </View>
          <Text style={[kit.p, { flex: 1, color: colors.inkSoft }]}>{doneText(done.map((p) => p.label))}</Text>
        </View>
      )}
    </Card>
  )
}

const NOTICE_TEXT: Record<TeamNotice['kind'], { title: string; text: string }> = {
  warning: { title: `A note from the ${brand.shortName} team`, text: 'Please keep to our community rules so everyone feels safe.' },
  suspended: { title: 'Your account is paused', text: 'While it’s paused, other members can’t see you, and you can’t send requests or messages. We’ll be in touch by email.' },
  removed: { title: 'Your account has been closed', text: 'It was closed for breaking our community rules. If you think this is a mistake, reply to any email from us.' },
  reinstated: { title: 'Welcome back', text: 'Your account is active again.' },
}

/** Warnings and account changes from the team. Warnings and "welcome back" can be closed. */
export function TeamNotices() {
  const [notices, setNotices] = useState<TeamNotice[]>(() => peek('notices') ?? [])
  useEffect(() => {
    remember('notices', myNotices()).then(setNotices, () => undefined)
  }, [])
  async function close(id: number) {
    setNotices((list) => {
      const left = list.filter((n) => n.id !== id)
      keep('notices', left)
      return left
    })
    await dismissNotice(id).catch(() => undefined)
  }
  return notices.map((n) => {
    const { title, text } = NOTICE_TEXT[n.kind]
    const closable = n.kind === 'warning' || n.kind === 'reinstated'
    return (
      <Card key={n.id} style={{ gap: space[2], borderColor: n.kind === 'reinstated' ? colors.success : colors.danger, borderWidth: 1 }}>
        <H2>{title}</H2>
        {n.body && <P style={{ fontFamily: fonts.serif }}>“{n.body}”</P>}
        <P>{text}</P>
        {closable && <Button kind="secondary" title="Got it" onPress={() => void close(n.id)} />}
      </Card>
    )
  })
}

/** "Did you meet?" after a trip a connection was about, one person at a time. */
export function MeetPrompts() {
  const [prompts, setPrompts] = useState<MeetPrompt[]>(() => peek('meetPrompts') ?? [])
  const [step, setStep] = useState<'met' | 'again' | 'thanks'>('met')
  const [error, setError] = useState<string | null>(null)
  useEffect(() => {
    remember('meetPrompts', meetPrompts()).then(setPrompts, () => undefined)
  }, [])
  const p = prompts[0]
  if (!p) return null

  async function answer(met: boolean, again: boolean | null = null) {
    setError(null)
    try {
      await answerMeet(p.connection_id, met, again)
      setStep('thanks')
    } catch (e) {
      setError(messageOf(e))
    }
  }
  function next() {
    setPrompts((list) => {
      const left = list.slice(1)
      keep('meetPrompts', left)
      return left
    })
    setStep('met')
  }

  return (
    <Card style={{ gap: space[3] }}>
      <View style={{ flexDirection: 'row', gap: space[3], alignItems: 'center' }}>
        <Avatar name={p.display_name} path={p.photo_path} size={44} rounded={22} />
        <H2 style={{ flex: 1, fontSize: 20 }}>
          {step === 'thanks' ? 'Thank you' : step === 'met' ? `Did you meet ${p.display_name} in ${p.trip_city}?` : `Would you travel with ${p.display_name} again?`}
        </H2>
      </View>
      {step === 'met' && (
        <>
          <P muted>Only our team sees your answer. It helps us suggest good companions.</P>
          <View style={{ flexDirection: 'row', gap: space[3] }}>
            <Button kind="secondary" flex title="No" onPress={() => void answer(false)} />
            <Button flex title="Yes, we met" onPress={() => setStep('again')} />
          </View>
        </>
      )}
      {step === 'again' && (
        <View style={{ flexDirection: 'row', gap: space[2] }}>
          <Button flex title="Yes" onPress={() => void answer(true, true)} />
          <Button kind="secondary" flex title="Not sure" onPress={() => void answer(true, null)} />
          <Button kind="secondary" flex title="No" onPress={() => void answer(true, false)} />
        </View>
      )}
      {step === 'thanks' && (
        <>
          <P>Your answer is saved. If anything went wrong on the trip, you can report {p.display_name} from your chat with them.</P>
          <Button kind="secondary" title="Done" onPress={next} />
        </>
      )}
      <Notice text={error} />
    </Card>
  )
}

function npsSnoozed(): boolean {
  return Date.now() < Number(localStorage.getItem('sodalis.npsSnooze') ?? 0)
}

/** "How likely are you to recommend us?" after 2 weeks, then every 90 days. "Not now" waits a week. */
export function RecommendCard() {
  const [due, setDue] = useState(() => !npsSnoozed() && (peek<boolean>('npsDue') ?? false))
  const [score, setScore] = useState<number | null>(null)
  const [comment, setComment] = useState('')
  const [state, setState] = useState<'ask' | 'busy' | 'thanks'>('ask')
  const [error, setError] = useState<string | null>(null)
  useEffect(() => {
    if (!npsSnoozed()) remember('npsDue', npsDue()).then(setDue, () => undefined)
  }, [])
  if (!due) return null

  function later() {
    localStorage.setItem('sodalis.npsSnooze', String(Date.now() + 7 * 86_400_000))
    keep('npsDue', false)
    setDue(false)
  }
  async function send() {
    if (score === null) return
    setState('busy')
    setError(null)
    try {
      await answerNps(score, comment)
      keep('npsDue', false)
      setState('thanks')
    } catch (e) {
      setError(messageOf(e))
      setState('ask')
    }
  }

  return (
    <Card style={{ gap: space[3] }}>
      <H2 style={{ fontSize: 20 }}>{state === 'thanks' ? 'Thank you' : 'How likely are you to recommend the Collective to a friend?'}</H2>
      {state === 'thanks' ? (
        <P>Your answer helps us make the Collective better.</P>
      ) : (
        <>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }} accessibilityRole="radiogroup" accessibilityLabel="0 is not at all likely, 10 is extremely likely">
            {Array.from({ length: 11 }, (_, n) => (
              <Pressable
                key={n}
                accessibilityRole="radio"
                accessibilityState={{ checked: score === n }}
                onPress={() => {
                  tap()
                  setScore(n)
                }}
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: radius.sm,
                  borderWidth: 1.5,
                  borderColor: score === n ? colors.accent : colors.line,
                  backgroundColor: score === n ? colors.accent : colors.card,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Text style={{ fontFamily: fonts.semibold, fontSize: 16, color: score === n ? colors.onAccent : colors.ink }}>{n}</Text>
              </Pressable>
            ))}
          </View>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text style={kit.hint}>Not likely</Text>
            <Text style={kit.hint}>Very likely</Text>
          </View>
          {score !== null && (
            <View style={kit.field}>
              <Text style={kit.fieldLabel}>Anything you’d like to tell us? (optional)</Text>
              <TextInput multiline maxLength={rules.survey.commentMax} value={comment} onChangeText={setComment} style={[kit.input, { minHeight: 80, paddingTop: 12, textAlignVertical: 'top' }]} />
            </View>
          )}
          <Notice text={error} />
          <View style={{ flexDirection: 'row', gap: space[3] }}>
            <Button kind="secondary" flex title="Not now" onPress={later} />
            <Button flex title="Send" disabled={score === null} busy={state === 'busy'} onPress={() => void send()} />
          </View>
        </>
      )}
    </Card>
  )
}

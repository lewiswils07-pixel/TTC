import { useEffect, useState } from 'react'
import { Check } from 'lucide-react'
import { keep, peek, remember } from '../../lib/cache'
import { Link } from 'react-router'
import { dismissNotice, iAmAdmin, myNotices, type Notice } from '../../lib/admin'
import { answerMeet, meetPrompts, type MeetPrompt } from '../../lib/meet'
import { Avatar } from '../../components/Avatar'
import type { Card } from '../../lib/card'
import { profileStrength } from '../../lib/strength'
import { answerNps, npsDue } from '../../lib/kpis'
import { messageOf } from '../../lib/errors'
import { brand } from '../../lib/brand'
import { rules } from '../../lib/rules'
import { type Profile } from '../../lib/profile'
import { NextIcon } from '../../components/Icons'

/** "Finish your profile": a bar and the full list, ticked as each part is done. Sign-up asks only
 *  the basics, so the rest lives here (testers, 13 Oct). Hidden once it's complete. */
export function Strength({ profile, interestCount, hasTrip, card }: { profile: Profile; interestCount: number; hasTrip: boolean; card: Card | null }) {
  const { percent, parts } = profileStrength(profile, interestCount, hasTrip, card)
  const todo = parts.filter((p) => !p.done)
  const done = parts.filter((p) => p.done)
  if (!todo.length) return null
  return (
    <section className="card strength" aria-labelledby="strength-heading">
      <div className="me-section-head">
        <h2 id="strength-heading" className="card-title">
          Finish your profile
        </h2>
        <span className="strength-value">
          {done.length} of {parts.length} done
        </span>
      </div>
      <p className="hint">A fuller profile helps members feel they already know you.</p>
      <div className="strength-bar" role="progressbar" aria-labelledby="strength-heading" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100}>
        <div style={{ width: `${percent}%` }} />
      </div>
      <ul className="strength-list">
        {todo.map((p) => (
          <li key={p.label}>
            <Link to={p.to}>
              <span className="strength-ring" aria-hidden="true" />
              <span>{p.label}</span>
              <NextIcon />
            </Link>
          </li>
        ))}
        {done.length > 0 && (
          <li className="is-done">
            <span className="strength-tick" aria-hidden="true">
              <Check size={16} strokeWidth={3} />
            </span>
            <span>
              <span className="visually-hidden">Done: </span>
              {done.map((p) => p.label).join(', ')}
            </span>
          </li>
        )}
      </ul>
    </section>
  )
}

const NOTICE_TEXT: Record<Notice['kind'], { title: string; text: string }> = {
  warning: { title: `A note from the ${brand.shortName} team`, text: 'Please keep to our community rules so everyone feels safe.' },
  suspended: {
    title: 'Your account is paused',
    text: 'While it’s paused, other members can’t see you, and you can’t send requests or messages. We’ll be in touch by email.',
  },
  removed: { title: 'Your account has been closed', text: 'It was closed for breaking our community rules. If you think this is a mistake, reply to any email from us.' },
  reinstated: { title: 'Welcome back', text: 'Your account is active again.' },
}

/** Warnings and account changes from the team. Warnings and "welcome back" can be closed; a pause shows while it lasts. */
export function Notices() {
  const [notices, setNotices] = useState<Notice[]>(() => peek('notices') ?? [])

  useEffect(() => {
    remember('notices', myNotices()).then(setNotices)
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
      <section key={n.id} className={`card member-notice member-notice-${n.kind}`} role={closable ? undefined : 'alert'} aria-label={title}>
        <h2>{title}</h2>
        {n.body && <p className="member-notice-body">“{n.body}”</p>}
        <p>{text}</p>
        {closable && (
          <button type="button" className="btn btn-secondary btn-small" onClick={() => close(n.id)}>
            Got it
          </button>
        )}
      </section>
    )
  })
}

/** Link to the review page, for admins only. */
export function AdminLink() {
  const [admin, setAdmin] = useState(() => peek<boolean>('admin') ?? false)
  useEffect(() => {
    remember('admin', iAmAdmin()).then(setAdmin)
  }, [])
  if (!admin) return null
  return (
    <Link className="card link-card" to="/admin">
      <span className="trip-text">
        <strong>Team: reports and insights</strong>
        <span className="trip-meta">Reports, flagged messages and KPIs (team only)</span>
      </span>
      <span className="trip-chevron" aria-hidden="true">
        <NextIcon />
      </span>
    </Link>
  )
}

/** "Did you meet?" after a trip a connection was about, one person at a time. */
export function MeetPrompts() {
  const [prompts, setPrompts] = useState<MeetPrompt[]>(() => peek('meetPrompts') ?? [])
  const [step, setStep] = useState<'met' | 'again' | 'thanks'>('met')
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    remember('meetPrompts', meetPrompts()).then(setPrompts)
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
    <section className="card meet-card" aria-labelledby="meet-title">
      <div className="match-head">
        <Avatar name={p.display_name} path={p.photo_path} size="sm" />
        <h2 id="meet-title">{step === 'thanks' ? 'Thank you' : step === 'met' ? `Did you meet ${p.display_name} in ${p.trip_city}?` : `Would you travel with ${p.display_name} again?`}</h2>
      </div>
      {step === 'met' && (
        <>
          <p className="hint">Only our team sees your answer. It helps us suggest good companions.</p>
          <div className="action-row">
            <button type="button" className="btn btn-secondary" onClick={() => answer(false)}>
              No
            </button>
            <button type="button" className="btn btn-primary" onClick={() => setStep('again')}>
              Yes, we met
            </button>
          </div>
        </>
      )}
      {step === 'again' && (
        <div className="meet-choices">
          <button type="button" className="btn btn-primary" onClick={() => answer(true, true)}>
            Yes
          </button>
          <button type="button" className="btn btn-secondary" onClick={() => answer(true, null)}>
            Not sure
          </button>
          <button type="button" className="btn btn-secondary" onClick={() => answer(true, false)}>
            No
          </button>
        </div>
      )}
      {step === 'thanks' && (
        <>
          <p>Your answer is saved. If anything went wrong on the trip, you can report {p.display_name} from your chat with them.</p>
          <button type="button" className="btn btn-secondary btn-small" onClick={next}>
            Done
          </button>
        </>
      )}
      {error && (
        <p className="notice notice-error" role="alert">
          {error}
        </p>
      )}
    </section>
  )
}

function npsSnoozed(): boolean {
  try {
    return Date.now() < Number(localStorage.getItem('sodalis.npsSnooze') ?? 0)
  } catch {
    // Private browsing: ask anyway.
    return false
  }
}

/** "How likely are you to recommend us?" after 2 weeks, then every 90 days. "Not now" waits a week on this phone. */
export function RecommendCard() {
  const [due, setDue] = useState(() => !npsSnoozed() && (peek<boolean>('npsDue') ?? false))
  const [score, setScore] = useState<number | null>(null)
  const [comment, setComment] = useState('')
  const [state, setState] = useState<'ask' | 'busy' | 'thanks'>('ask')
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!npsSnoozed()) remember('npsDue', npsDue()).then(setDue)
  }, [])

  if (!due) return null

  function later() {
    try {
      localStorage.setItem('sodalis.npsSnooze', String(Date.now() + 7 * 86_400_000))
    } catch {
      // Nothing to save.
    }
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
    <section className="card recommend-card" aria-labelledby="recommend-title">
      <h2 id="recommend-title">{state === 'thanks' ? 'Thank you' : 'How likely are you to recommend the Collective to a friend?'}</h2>
      {state === 'thanks' ? (
        <p>Your answer helps us make the Collective better.</p>
      ) : (
        <>
          <div className="score-row" role="radiogroup" aria-label="0 is not at all likely, 10 is extremely likely">
            {Array.from({ length: 11 }, (_, n) => (
              <button key={n} type="button" role="radio" aria-checked={score === n} className={score === n ? 'score is-chosen' : 'score'} onClick={() => setScore(n)}>
                {n}
              </button>
            ))}
          </div>
          <div className="score-ends" aria-hidden="true">
            <span>Not likely</span>
            <span>Very likely</span>
          </div>
          {score !== null && (
            <label className="field">
              <span>Anything you’d like to tell us? (optional)</span>
              <textarea className="textarea textarea-short" maxLength={rules.survey.commentMax} value={comment} onChange={(e) => setComment(e.target.value)} />
            </label>
          )}
          {error && (
            <p className="notice notice-error" role="alert">
              {error}
            </p>
          )}
          <div className="action-row">
            <button type="button" className="btn btn-secondary" onClick={later}>
              Not now
            </button>
            <button type="button" className="btn btn-primary" disabled={score === null || state === 'busy'} onClick={send}>
              Send
            </button>
          </div>
        </>
      )}
    </section>
  )
}

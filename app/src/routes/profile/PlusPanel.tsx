import { useEffect, useState } from 'react'
import { Check } from 'lucide-react'
import { Link } from 'react-router'
import { Monogram } from '../../components/Layout'
import { messageOf } from '../../lib/errors'
import { brand } from '../../lib/brand'
import { count, rules } from '../../lib/rules'
import { myPriceTest, notePlusInterest, plusPrice, plusYear, plusUntil, pounds, stopMyPlus } from '../../lib/plan'
import { useConfirm } from '../../lib/useConfirm'
import { CloseIcon } from '../../components/Icons'
import { isIOSApp } from '../../lib/native'

/** What Sodalis+ lets them do, and how long they have it. Members in the pricing test see their
 *  test price and a Join button; a tap is only counted, nothing is charged (rules.pricingTest).
 *  In the iPhone app there are no prices or Join button: Apple only allows paid plans through its own payments. */
export function PlusPanel({ from }: { from: string | null }) {
  const [until, setUntil] = useState<string | null | undefined | 'loading'>('loading')
  const [test, setTest] = useState<{ price_pence: number; joined: boolean } | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [stopped, setStopped] = useState(false)
  const { ask, dialog } = useConfirm()
  useEffect(() => {
    plusUntil().then(setUntil, () => setUntil(undefined))
    if (isIOSApp) return
    myPriceTest().then((t) => {
      setTest(t)
      if (t) notePlusInterest('view', from).catch(() => undefined)
    })
  }, [from])

  async function join() {
    setError(null)
    try {
      await notePlusInterest('join', from)
      setTest((t) => t && { ...t, joined: true })
    } catch (e) {
      setError(messageOf(e))
    }
  }

  async function stop() {
    const yes = await ask({
      title: `Stop ${brand.plusName} now?`,
      message: 'You’ll move to the free plan straight away. Your connections, chats and trips all stay.',
      confirmLabel: `Stop ${brand.plusName}`,
      cancelLabel: `Keep ${brand.plusName}`,
    })
    if (!yes) return
    setError(null)
    try {
      await stopMyPlus()
      setUntil(undefined)
      setStopped(true)
    } catch (e) {
      setError(messageOf(e))
    }
  }
  if (until === 'loading') return <div className="skeleton-block" aria-hidden="true" />
  const has = until !== undefined
  const perks = [
    { title: 'Unlimited connection requests', text: 'Say hello to as many members as you like.' },
    { title: 'Unlimited trip plans', text: 'Plan as many trips together as you want.' },
    { title: 'Every group for you', text: `Join as many interest and destination groups as you like, not just ${rules.groups.suggestedFree}.` },
    { title: 'Holiday preference filters', text: 'Find people who like the same kind of stay, length and season.' },
    { title: 'Popular groups', text: `See where members are heading, and start up to ${count(rules.groups.maxOwnedPlus, 'group')} at once.` },
    { title: 'Search members’ tips', text: 'Search and filter tips for every place.' },
  ]
  // Free for everyone, so nobody has to guess what a badge means (testers, 21 Oct).
  const free = [
    'Add your trips and see who’s going',
    `${count(rules.requests.perWeekFree, 'connection request')} a week`,
    'Chat with everyone you connect with',
    `Join open travel groups, and start ${count(rules.groups.maxOwnedFree, 'group')} of your own`,
    `Join ${count(rules.groups.suggestedFree, 'group')} for your interests and trips`,
    'See the exact days you overlap with other members',
    'Filters for gender, age, distance, pace and budget',
    'Members’ tips for every place',
    'All the safety tools',
  ]
  const date = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })
  return (
    <div className="plus-page">
      <div className="plus-hero">
        <Link className="icon-btn plus-close" to="/profile" aria-label="Back to your profile">
          <CloseIcon size={24} />
        </Link>
        <Monogram size={84} />
        <h1>{brand.plusName}</h1>
        <p>More ways to find good company for every trip.</p>
      </div>
      {(has || !isIOSApp) && (
        <section className="card plus-offer" aria-label={`Your ${brand.plusName}`}>
          {has ? (
            <>
              <span className="plus-eyebrow">You have {brand.plusName}</span>
              <h2>{until ? `Free until ${date(until)}` : 'Yours, with no end date'}</h2>
              {until && <p className="hint">When the free months end, you move to the free plan on your own. We never ask for a card, so there’s nothing to cancel.</p>}
              <button type="button" className="btn btn-secondary btn-small" onClick={stop}>
                Stop {brand.plusName} now
              </button>
            </>
          ) : (
            <>
              <span className="plus-eyebrow">Coming soon</span>
              <h2>
                {test ? pounds(test.price_pence) : plusPrice()} <span>a month</span>
              </h2>
              {/* The price test compares monthly prices only, so its members don't see the yearly one. */}
              {!test && (
                <p className="plus-year">
                  or <strong>{plusYear().price} a year</strong> <span className="tag tag-plus">Save {plusYear().save}%</span>
                </p>
              )}
              {test?.joined ? (
                <p className="notice notice-success" role="status">
                  Thanks, you’re on the list. {brand.plusName} isn’t open yet, so nothing has been charged. We’ll tell you when it starts.
                </p>
              ) : (
                <>
                  <p className="hint">{stopped ? 'You’re on the free plan now. ' : ''}When it starts you can stop it any time in one tap.</p>
                  {test && (
                    <button type="button" className="btn btn-primary btn-block" onClick={join}>
                      Join {brand.plusName}
                    </button>
                  )}
                </>
              )}
            </>
          )}
          {error && (
            <p className="notice notice-error" role="alert">
              {error}
            </p>
          )}
        </section>
      )}
      {dialog}
      <h2 className="list-label">Free for everyone</h2>
      <ul className="card plus-free">
        {free.map((f) => (
          <li key={f}>
            <Check size={16} strokeWidth={3} aria-hidden="true" />
            {f}
          </li>
        ))}
      </ul>
      <h2 className="list-label">{brand.plusName} adds</h2>
      <ul className="card plus-perks">
        {perks.map((p) => (
          <li key={p.title}>
            <span className="plus-check" aria-hidden="true">
              <Check size={16} strokeWidth={3} />
            </span>
            <span>
              <strong>{p.title}</strong>
              <span>{p.text}</span>
            </span>
          </li>
        ))}
      </ul>
      <p className="hint center plus-foot">No pressure. The Collective is yours to enjoy for free, whatever you decide.</p>
    </div>
  )
}

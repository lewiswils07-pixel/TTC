import { BackIcon } from '../components/Icons'
import { UsersRound } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import { Layout, Loading, Monogram } from '../components/Layout'
import { firstUnfinishedStep, STEP } from '../lib/onboarding'
import { finishOnboarding, listInterests, type Interest } from '../lib/profile'
import { useSession } from '../lib/session-context'
import { useMyProfile } from '../lib/useMyProfile'
import { BasicsStep } from './onboarding/BasicsStep'
import { TravelStep } from './onboarding/TravelStep'
import { WishStep } from './onboarding/CardSteps'

const STEPS = [
  { title: 'About you', heading: 'About you', intro: 'Other members see your first name, age and home town. Your date of birth and email always stay private.' },
  { title: 'Interests', heading: 'What do you love doing?', intro: 'This helps you find people who’d enjoy the same trip. Change it any time.' },
  { title: 'Your wish list', heading: 'Where would you love to go?', intro: 'Add a few places. Members who dream of the same ones will see you share them.' },
] as const satisfies readonly { title: string; heading: string; intro: string }[]
/** Sign-up is 2 short screens (round 8 testers, 23 Oct: "let me in first, ask the rest later"). The same screens edit the
 *  profile afterwards with the extras added in (a few words, the rest of the travel style, holiday preferences), and the wish
 *  list and card are a third screen, opened from the profile. */
const TOTAL = STEPS.length
export const SIGNUP_STEPS = 2

export function Onboarding() {
  const { session } = useSession()
  const userId = session!.user.id
  const { data, error, reload } = useMyProfile(userId)
  const [interests, setInterests] = useState<Interest[] | null>(null)
  const [params, setParams] = useSearchParams()
  const navigate = useNavigate()

  useEffect(() => {
    listInterests().then(setInterests, () => setInterests([]))
  }, [])

  if (error) {
    return (
      <Layout>
        <p className="error" role="alert">
          {error}
        </p>
        <button className="btn btn-primary" onClick={() => reload()}>
          Try again
        </button>
      </Layout>
    )
  }
  if (!data || !interests) return <Loading />

  const requested = Number(params.get('step'))
  const firstTime = !data.profile.onboarded_at
  // A new member can't skip ahead to the wish list: sign-up ends after step 2.
  const step = requested >= 1 && requested <= (firstTime ? SIGNUP_STEPS : TOTAL) ? requested : firstUnfinishedStep(data)
  const goTo = (n: number) => setParams({ step: String(n) })
  const next = async () => {
    if (firstTime && step >= SIGNUP_STEPS) {
      await finishOnboarding()
      await reload()
      return navigate('/welcome', { replace: true })
    }
    await reload()
    // Opened from elsewhere (like Connect asking for a photo): go back there.
    const returnTo = params.get('return')
    if (returnTo?.startsWith('/') && !returnTo.startsWith('//')) return navigate(returnTo, { replace: true })
    if (firstTime) goTo(step + 1)
    else navigate('/profile', { replace: true })
  }
  const back = firstTime ? (step > 1 ? () => goTo(step - 1) : undefined) : () => navigate('/profile')

  return (
    <Layout>
      <StepFrame step={step} key={step} signingUp={firstTime} onBack={back}>
        {step === STEP.basics && <BasicsStep userId={userId} data={data} onDone={next} />}
        {step === STEP.travel && <TravelStep userId={userId} data={data} interests={interests} onDone={next} />}
        {step === STEP.wishlist && <WishStep userId={userId} data={data} onDone={next} />}
      </StepFrame>
    </Layout>
  )
}

function StepFrame({ step, signingUp, onBack, children }: { step: number; signingUp: boolean; onBack?: () => void; children: ReactNode }) {
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => heading.current?.focus(), [])
  const { title, heading: h1, intro } = STEPS[step - 1]
  // The first screen of sign-up welcomes them and says plainly what the Collective is for (Claude Design, 15 Oct).
  const welcome = signingUp && step === STEP.basics
  return (
    <div className="step">
      <div className="step-top">
        {onBack ? (
          <button type="button" className="icon-btn" onClick={onBack} aria-label="Back">
            <BackIcon />
          </button>
        ) : (
          <span className="step-top-space" />
        )}
        <p className="step-label">{signingUp ? `Step ${step} of ${SIGNUP_STEPS} · ${title}` : 'Edit your profile'}</p>
        <Monogram size={40} />
      </div>
      {signingUp && (
        <div className="step-progress" aria-hidden="true">
          {Array.from({ length: SIGNUP_STEPS }, (_, i) => (
            <span key={i} className={i < step ? 'is-done' : undefined} />
          ))}
        </div>
      )}
      {welcome && (
        <p className="friend-pill">
          <UsersRound size={16} strokeWidth={2} aria-hidden="true" />
          Friendship and travel · not dating
        </p>
      )}
      <h1 ref={heading} tabIndex={-1}>
        {welcome ? 'Welcome to the Collective' : h1}
      </h1>
      <p className="lede">{welcome ? 'Meet people going where you’re going, and find good company for the trip. Let’s start with the basics.' : intro}</p>
      {children}
    </div>
  )
}

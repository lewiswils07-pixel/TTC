import { useEffect, useState, type ReactNode } from 'react'
import { VerifyCard } from '../components/Verified'
import { Ban, Camera, Coffee, Eye, Flag, Gem, Lock, Pencil, Phone, Settings, Share, ShieldCheck, SlidersHorizontal, UserRound } from 'lucide-react'
import { peek, remember } from '../lib/cache'
import { Link, Navigate, useSearchParams } from 'react-router'
import { Layout, Loading, Monogram } from '../components/Layout'
import { BUDGETS, GROUP_SIZES, MOVING, PACES, ROOM_SHARING, TRAVEL_OFTEN, TRAVEL_STYLES, ageFromDate, ageLabel, labelFor } from '../lib/options'
import { listMyTrips } from '../lib/trips'
import { stepLink } from '../lib/onboarding'
import { brand } from '../lib/brand'
import { usePhotoUrl } from '../lib/photo'
import { listInterests, type Interest, type MyProfile } from '../lib/profile'
import { useSession } from '../lib/session-context'
import { useMyProfile } from '../lib/useMyProfile'
import { plusLink } from '../lib/plan'
import { HubRow } from '../components/HubRow'
import { ErrorState } from '../components/EmptyState'
import { EmergencyNumbers } from '../components/EmergencyNumbers'
import { interestedInText } from '../lib/filters'
import { HolidayChips } from '../components/ProfileExtras'
import { BackIcon, NextIcon } from '../components/Icons'
import { PlusPanel } from './profile/PlusPanel'
import { AdminLink, MeetPrompts, Notices, RecommendCard, Strength } from './profile/Prompts'

type HubTab = 'me' | 'safety' | 'plus'

/** The Profile tab as one page: you, what's left to add, how you travel, then account and safety (Claude Design, 15 Oct).
 *  Safety and Sodalis+ open as their own pages from here (?tab=safety, ?tab=plus). */
export function Profile() {
  const { session } = useSession()
  const { data, error, reload } = useMyProfile(session!.user.id)
  const [params] = useSearchParams()
  const tab: HubTab = params.get('tab') === 'safety' || params.get('tab') === 'plus' ? (params.get('tab') as HubTab) : 'me'
  const photo = usePhotoUrl(data?.profile.photo_path)

  if (error) {
    return (
      <Layout tab="profile">
        <ErrorState text={error} onRetry={() => reload()} />
      </Layout>
    )
  }
  if (!data) return <Loading />
  if (!data.profile.onboarded_at) return <Navigate to="/onboarding" replace />

  if (tab === 'plus') {
    return (
      <Layout tab="profile">
        <PlusPanel from={params.get('from')} />
      </Layout>
    )
  }
  if (tab !== 'me') {
    return (
      <Layout tab="profile">
        <Link className="back-link" to="/profile" aria-label="Back to your profile">
          <BackIcon />
        </Link>
        <h1>{tab === 'safety' ? 'Safety' : brand.plusName}</h1>
        {tab === 'safety' ? <SafetyPanel /> : <PlusPanel from={params.get('from')} />}
      </Layout>
    )
  }

  const { profile } = data
  return (
    <Layout tab="profile">
      <h1>Your profile</h1>
      <Notices />
      <section className="card me-card" aria-label="You">
        <div className="me-row">
          <Link className="me-photo" to={stepLink('photo')} aria-label="Change your photo">
            {photo ? (
              <img src={photo} alt="" />
            ) : (
              <span className="me-photo-empty" aria-hidden="true">
                <UserRound size={56} strokeWidth={1.4} />
              </span>
            )}
            <span className="me-camera" aria-hidden="true">
              <Camera size={18} strokeWidth={2} />
            </span>
          </Link>
          <div className="me-who">
            <h2>{profile.display_name}</h2>
            <p>
              {profile.birth_date ? ageFromDate(profile.birth_date) : ageLabel(profile.birth_year)} · {profile.home_city ? profile.home_city.name : 'Home not set'}
            </p>
            {profile.member_number && <p className="me-number">Founding member No. {profile.member_number}</p>}
            <Link className="me-link" to={stepLink('photo')}>
              {profile.photo_path ? 'Change photo' : 'Add a photo'}
            </Link>
          </div>
        </div>
        {profile.headline && <p className="me-headline">“{profile.headline}”</p>}
        {profile.bio && <p className="me-bio">{profile.bio}</p>}
        <Link className="btn btn-secondary btn-block me-preview" to="/profile/preview">
          <Eye size={20} strokeWidth={1.8} aria-hidden="true" />
          See your card as others do
        </Link>
      </section>
      <MyProfilePanel data={data} />
    </Layout>
  )
}

/** A card with a serif title and an Edit link on the right. */
function ProfileSection({ id, title, edit, children }: { id: string; title: string; edit?: string; children: ReactNode }) {
  return (
    <section className="card me-section" aria-labelledby={id}>
      <div className="me-section-head">
        <h2 id={id} className="card-title">
          {title}
        </h2>
        {edit && (
          <Link className="me-edit" to={edit} aria-label={`Edit ${title.toLowerCase()}`}>
            <Pencil size={16} strokeWidth={2} aria-hidden="true" />
            Edit
          </Link>
        )}
      </div>
      {children}
    </section>
  )
}

/** One row in a list card: an icon, the words and a chevron. */
function RowLink({ to, icon, children, danger = false }: { to: string; icon: ReactNode; children: ReactNode; danger?: boolean }) {
  return (
    <li>
      <Link className={danger ? 'row-link is-danger' : 'row-link'} to={to}>
        {icon}
        <span>{children}</span>
        <NextIcon />
      </Link>
    </li>
  )
}

/** Their profile as others see it, plus anything waiting for them. */
function MyProfilePanel({ data }: { data: MyProfile }) {
  const [interests, setInterests] = useState<Interest[]>(() => peek('interests') ?? [])
  const [hasTrip, setHasTrip] = useState<boolean | null>(() => {
    const trips = peek<unknown[] | null>('trips')
    return trips === undefined ? null : !!trips?.length
  })

  useEffect(() => {
    remember('trips', listMyTrips()).then(
      (t) => setHasTrip(!!t?.length),
      () => setHasTrip(false),
    )
  }, [])

  useEffect(() => {
    remember('interests', listInterests()).then(setInterests, () => undefined)
  }, [])

  const { profile, interestIds, preferences } = data
  const myInterests = interests.filter((i) => interestIds.includes(i.id)).map((i) => i.label)
  const style = [
    { label: 'Budget', value: labelFor(BUDGETS, profile.budget) },
    { label: 'Planning', value: labelFor(TRAVEL_STYLES, profile.travel_style) },
    { label: 'Pace', value: labelFor(PACES, profile.pace) },
    { label: 'Moving around', value: labelFor(MOVING, profile.moving) },
    { label: 'How often', value: labelFor(TRAVEL_OFTEN, profile.travel_often) },
    { label: 'Group size', value: labelFor(GROUP_SIZES, profile.group_size) },
    { label: 'Room sharing', value: labelFor(ROOM_SHARING, profile.room_sharing) },
  ].filter((r) => r.value !== 'Not set')
  const icon = { size: 20, strokeWidth: 1.8, 'aria-hidden': true } as const

  return (
    <>
      {hasTrip !== null && <Strength profile={profile} interestCount={interestIds.length} hasTrip={hasTrip} card={data.card} />}
      <VerifyCard userId={profile.id} />
      <MeetPrompts />
      <ProfileSection id="me-interests" title="Interests" edit={stepLink('interests')}>
        {myInterests.length ? (
          <ul className="chip-list">
            {myInterests.map((label) => (
              <li key={label} className="tag">
                {label}
              </li>
            ))}
          </ul>
        ) : (
          <p className="hint">Not added yet.</p>
        )}
      </ProfileSection>
      <ProfileSection id="me-travel" title="How I travel" edit={stepLink('travel')}>
        {style.length ? (
          <dl className="style-rows">
            {style.map((r) => (
              <div key={r.label}>
                <dt>{r.label}</dt>
                <dd>{r.value}</dd>
              </div>
            ))}
          </dl>
        ) : (
          <p className="hint">Say how you like to travel, so the right people find you.</p>
        )}
      </ProfileSection>
      {data.more && Object.keys(data.more.holiday_prefs).length > 0 && (
        <ProfileSection id="me-holiday" title="Holiday preferences" edit={stepLink('travel')}>
          <HolidayChips prefs={data.more.holiday_prefs} />
        </ProfileSection>
      )}
      <ProfileSection id="me-companions" title="Travel companions" edit="/filters">
        <p className="me-companions">{interestedInText(preferences.genders) === 'Everyone' ? 'Anyone, any age' : `${interestedInText(preferences.genders)}, any age`}</p>
        <p className="hint">Who you see on Trips. Change it any time in Filters.</p>
      </ProfileSection>
      <Link className="plus-row" to={plusLink('profile')}>
        <span className="plus-row-icon" aria-hidden="true">
          <Gem size={20} strokeWidth={1.8} />
        </span>
        <span className="plus-row-text">
          <strong>{brand.plusName}</strong>
          <span>Every group for you, and more</span>
        </span>
        <NextIcon />
      </Link>
      <h2 className="list-label">Your account</h2>
      <ul className="row-list">
        <RowLink to="/filters" icon={<SlidersHorizontal {...icon} />}>
          Filters
        </RowLink>
        <RowLink to="/settings" icon={<Settings {...icon} />}>
          Settings
        </RowLink>
        <RowLink to="/settings/privacy" icon={<Lock {...icon} />}>
          Privacy choices
        </RowLink>
        <RowLink to="/requests#blocked" icon={<Ban {...icon} />}>
          Blocked members
        </RowLink>
      </ul>
      <h2 className="list-label">Safety guides</h2>
      <ul className="row-list">
        <RowLink to="/meeting-safely" icon={<Coffee {...icon} />}>
          Meeting up safely
        </RowLink>
        <RowLink to="/meeting-safely#tell-someone" icon={<Share {...icon} />}>
          Tell someone you trust
        </RowLink>
        <RowLink to="/community-rules" icon={<ShieldCheck {...icon} />}>
          Community rules
        </RowLink>
        <RowLink to="/profile?tab=safety" icon={<Flag {...icon} />} danger>
          Report someone
        </RowLink>
      </ul>
      <ul className="row-list me-tour">
        <RowLink to="/connections?tour=1" icon={<Monogram size={28} />}>
          How the Collective works
        </RowLink>
      </ul>
      <RecommendCard />
      <AdminLink />
    </>
  )
}

/** Safety tools and guides in one place. */
function SafetyPanel() {
  const icon = { size: 22, strokeWidth: 1.8, 'aria-hidden': true } as const
  return (
    <>
      <ul className="hub-list">
        <li>
          <HubRow to="/requests#blocked" icon={<Ban {...icon} />} title="Blocked members" text="See or unblock anyone you’ve blocked." />
        </li>
        <li>
          <HubRow to="/meeting-safely" icon={<Share {...icon} />} title="Tell someone you trust" text="Share where and when you’re meeting with a friend." />
        </li>
        <li className="hub-row hub-row-static">
          <span className="hub-icon" aria-hidden="true">
            <Flag {...icon} />
          </span>
          <span className="hub-text">
            <strong>Report someone</strong>
            <span>Use “Block or report” on their card, or the ⋯ menu in a chat. We read every report.</span>
          </span>
        </li>
        <li>
          <HubRow to="/settings/privacy" icon={<Lock {...icon} />} title="Privacy choices" text="Choose which optional tools we use." />
        </li>
      </ul>

      <h2 className="section-title">Safety guides</h2>
      <div className="guide-grid">
        <Link className="guide-card" to="/meeting-safely">
          <strong>Meeting up safely</strong>
          <span>How to plan a first meet-up and travel together with confidence.</span>
        </Link>
        <Link className="guide-card" to="/community-rules">
          <strong>Community rules</strong>
          <span>How we look after each other in the Collective.</span>
        </Link>
      </div>

      <section className="card emergency-card" aria-labelledby="emergency-title">
        <span className="hub-icon" aria-hidden="true">
          <Phone {...icon} />
        </span>
        <div>
          <h2 id="emergency-title">If you need help now</h2>
          <EmergencyNumbers />
        </div>
      </section>
    </>
  )
}

import { useEffect, useState } from 'react'
import { VerifiedBadge } from '../../components/Verified'
import { Link } from 'react-router'
import { CardBack } from '../../components/CardBack'
import { PhotoBookStrip } from '../../components/ProfileExtras'
import { SafetyMenu } from '../../components/SafetyBox'
import { CityPhoto } from '../../components/CityPhoto'
import { BackIcon } from '../../components/Icons'
import { Blend, ChevronRight, MapPin, Plane, Route, Sparkles, Tag, UserPlus, UsersRound } from 'lucide-react'
import { ConnectBox, type Requests } from '../../components/Suggestions'
import { brand } from '../../lib/brand'
import { loadCard, type CardAnswer } from '../../lib/card'
import { monthName, shortDates } from '../../lib/dates'
import { nearYou, NOT_NOW_DAYS, type FeedPerson } from '../../lib/feed'
import { plusLink } from '../../lib/plan'
import { fitWords, homeLabel, listLabels, LOTS_IN_COMMON } from '../../lib/matching'
import { ageLabel, BOOKING, GROUP_SIZES, HOLIDAY_QUESTIONS, labelFor, MOVING, ROOM_SHARING, TRAVEL_OFTEN } from '../../lib/options'
import { usePhotoUrl } from '../../lib/photo'
import { count } from '../../lib/rules'
import { loadExtras, sharedStyle, type MemberExtras } from '../../lib/member'
import { wishlistOf } from '../../lib/trips'
import type { MyProfile } from '../../lib/profile'

type CardProps = {
  person: FeedPerson
  hasPhoto: boolean
  /** Their trip near one of yours, if any. */
  trip?: FeedPerson['trips'][number]
  /** Your own trip's place for that trip (theirs may be somewhere near it). */
  myCity?: string
  myHome: string | null
  /** Your own travel style, to show what you share. */
  mine: MyProfile['profile']
  requests: Requests
  /** Not yet tapped Connect or Not now: explain them under the buttons, just this once. */
  firstTime?: boolean
  onNotNow: () => void
  onSent: (connected: boolean) => void
  onBlocked: (message: string) => void
}

/** One member at a time, like a travel ticket: why they're here at the top, who they are and what you share,
 *  then Read more (their full card on its own page) and Connect or Not now. ⋯ holds block and report (Claude Design, 15 Oct). */
export function PersonCard(props: CardProps & { onOpen: () => void }) {
  const { person, trip, myCity, mine, onOpen, onBlocked } = props
  const [extras, setExtras] = useState<MemberExtras | null>(null)
  useEffect(() => {
    loadExtras(person.profile_id).then(setExtras)
  }, [person.profile_id])
  const id = `person-${person.profile_id}`
  const month = trip && monthName(trip.days?.start ?? trip.start)
  const near = !!(trip && myCity && myCity !== trip.city)
  const banner = trip
    ? {
        title: near ? `Going to ${trip.city} in ${month}` : `Also going to ${trip.city} in ${month}`,
        text: trip.days ? `Your dates overlap ${shortDates(trip.days.start, trip.days.end)}` : near ? `Near your ${myCity} trip` : trip.overlap ? 'There at the same time as you' : 'Near your dates',
      }
    : {
        title: 'Travels the way you do',
        text: person.shared_interests.length ? `${count(person.shared_interests.length, 'interest')} in common` : fitWords(person.score),
      }
  const style = sharedStyle(extras, mine)
  const shares = [
    person.shared_interests.length > 0 && {
      Icon: Tag,
      label: 'Interests',
      text: listLabels(
        person.shared_interests.map((x) => x.toLowerCase()),
        4,
      ),
    },
    person.shared_places.length > 0 && { Icon: MapPin, label: 'Places', text: `you both want to see ${listLabels(person.shared_places, 3)}` },
    style.length > 0 && { Icon: Route, label: 'Travel style', text: listLabels(style, 3) },
  ].filter((x) => !!x)

  return (
    <article className="card going-person" aria-labelledby={id}>
      <div className="going-banner">
        <span className="going-banner-icon" aria-hidden="true">
          {trip ? <Plane size={20} strokeWidth={1.8} /> : <Sparkles size={20} strokeWidth={1.8} />}
        </span>
        <span className="going-banner-text">
          <strong>{banner.title}</strong>
          <span>{banner.text}</span>
        </span>
        <SafetyMenu profileId={person.profile_id} name={person.display_name} onBlocked={onBlocked} />
      </div>
      <div className="going-tear" aria-hidden="true" />
      <PersonHead person={person} myHome={props.myHome} id={id} />
      {extras?.headline && <p className="going-headline">“{extras.headline}”</p>}
      {shares.length > 0 && (
        <div className="going-share">
          <h4>What you share</h4>
          <ul>
            {shares.map(({ Icon, label, text }) => (
              <li key={label}>
                <span className="going-share-icon" aria-hidden="true">
                  <Icon size={19} strokeWidth={1.8} />
                </span>
                <p>
                  <strong>{label}</strong> · {text}
                </p>
              </li>
            ))}
          </ul>
        </div>
      )}
      <button type="button" className="going-more" onClick={onOpen}>
        Read more about {person.display_name}
        <ChevronRight size={20} aria-hidden="true" />
      </button>
      <PersonActions {...props} />
    </article>
  )
}

/** Their photo, name, age and home, and the badges. */
function PersonHead({ person, myHome, id, level = 3 }: { person: FeedPerson; myHome: string | null; id: string; level?: 1 | 3 }) {
  const photo = usePhotoUrl(person.photo_path)
  const H = level === 1 ? 'h1' : 'h3'
  return (
    <div className="going-main">
      <div className={photo ? 'going-photo' : 'going-photo is-empty'} style={photo ? undefined : { ['--hue' as string]: hueOf(person.display_name) }}>
        {photo ? (
          <img src={photo} alt="" />
        ) : (
          <span className="going-initial" aria-hidden="true">
            {person.display_name.slice(0, 1).toUpperCase()}
          </span>
        )}
      </div>
      <div className="going-who">
        <H id={id} tabIndex={level === 1 ? -1 : undefined}>
          {person.display_name}
        </H>
        <p>{[person.birth_year && ageLabel(person.birth_year), homeLabel(person)].filter(Boolean).join(' · ')}</p>
        <div className="going-badges">
          {person.verified && <VerifiedBadge />}
          {person.score >= LOTS_IN_COMMON && (
            <span className="going-badge is-gold">
              <Blend size={16} strokeWidth={2} aria-hidden="true" />
              Lots in common
            </span>
          )}
          {nearYou(person, myHome) && (
            <span className="going-badge">
              <MapPin size={16} strokeWidth={2} aria-hidden="true" />
              Near you
            </span>
          )}
          {person.online && (
            <span className="going-badge">
              <span className="going-dot" aria-hidden="true" />
              Active today
            </span>
          )}
        </div>
      </div>
    </div>
  )
}

/** Not now and Connect, or the note to send with a request. */
function PersonActions({ person, trip, myCity, requests, hasPhoto, firstTime, onNotNow, onSent, page = false }: CardProps & { page?: boolean }) {
  const [connecting, setConnecting] = useState(false)
  const month = trip && monthName(trip.days?.start ?? trip.start)
  const near = !!(trip && myCity && myCity !== trip.city)
  const suggested = !trip
    ? `Hi ${person.display_name}, it looks like we enjoy the same kind of travel. Where are you off to next?`
    : near
      ? `Hi ${person.display_name}, I’m going to ${myCity} in ${month} and saw you’ll be in ${trip.city}. Would you like to meet up?`
      : `Hi ${person.display_name}, I’m going to ${trip.city} in ${month} too. Would you like to meet up while we’re there?`
  if (connecting)
    return (
      <div className={page ? 'person-connect' : undefined}>
        <ConnectBox
          person={person}
          tripId={trip?.mine ?? person.trip_id ?? undefined}
          requests={requests}
          startOpen
          needsPhoto={!hasPhoto}
          suggested={suggested}
          onSent={onSent}
          onCancel={() => setConnecting(false)}
        />
      </div>
    )
  return (
    <div className={page ? 'going-actions person-actions' : 'going-actions'}>
      <div className="action-row">
        <button type="button" className="btn btn-secondary" onClick={onNotNow} aria-label={`Not now: ${person.display_name}`}>
          Not now
        </button>
        {requests.left > 0 ? (
          <button type="button" className="btn btn-primary" onClick={() => setConnecting(true)} aria-label={`Connect with ${person.display_name}`}>
            <UserPlus size={20} strokeWidth={2} aria-hidden="true" />
            Connect
          </button>
        ) : (
          <p className="limit-box">More requests on Monday</p>
        )}
      </div>
      {requests.left <= 0 && !requests.plus && (
        <Link className="limit-plus" to={plusLink('limit')}>
          {brand.plusName} has no weekly limit
        </Link>
      )}
      {!page && firstTime && (
        <p className="hint">
          {trip ? `Connect sends a hello, to plan ${myCity ?? trip.city} together.` : 'Connect sends a friendly hello.'} Not now hides {person.display_name} for {NOT_NOW_DAYS} days, and they’re never
          told.
        </p>
      )}
    </div>
  )
}

/** Someone's full card on its own page, opened from Read more: trips you share, where they'd love to go,
 *  their own words, how they travel and their holiday preferences (Claude Design, 15 Oct). */
export function PersonPage(props: CardProps & { onBack: () => void }) {
  const { person, onBack, onBlocked } = props
  const [places, setPlaces] = useState<string[]>([])
  const [extras, setExtras] = useState<MemberExtras | null>(null)
  const [answers, setAnswers] = useState<CardAnswer[] | 'error' | null>(null)
  useEffect(() => {
    window.scrollTo(0, 0)
    document.getElementById('person-name')?.focus()
    wishlistOf(person.profile_id).then(setPlaces)
    loadExtras(person.profile_id).then(setExtras)
    loadCard(person.profile_id).then(
      (c) => setAnswers(c.card_answers),
      () => setAnswers('error'),
    )
  }, [person.profile_id])
  const name = person.display_name
  const style = extras
    ? [
        { label: 'Moving around', value: extras.moving, options: MOVING },
        { label: 'How often', value: extras.travel_often, options: TRAVEL_OFTEN },
        { label: 'Booking', value: extras.booking, options: BOOKING },
        { label: 'Group size', value: extras.group_size, options: GROUP_SIZES },
        { label: 'Room sharing', value: extras.room_sharing ?? null, options: ROOM_SHARING },
      ].filter((r) => r.value)
    : []
  const holiday = extras?.holiday_prefs
    ? HOLIDAY_QUESTIONS.flatMap((q) => {
        const picked = q.options.filter((o) => extras.holiday_prefs?.[q.key]?.includes(o.value)).map((o) => o.label)
        return picked.length ? [{ label: q.label, value: picked.join(', ') }] : []
      })
    : []

  return (
    <article className="person-page" aria-labelledby="person-name">
      <div className="person-top">
        <button type="button" className="icon-btn" onClick={onBack} aria-label="Back to Trips">
          <BackIcon />
        </button>
        <p className="person-top-title">{name}’s card</p>
        <SafetyMenu profileId={person.profile_id} name={name} onBlocked={onBlocked} />
      </div>
      <PersonHead person={person} myHome={props.myHome} id="person-name" level={1} />
      {extras?.headline && <p className="going-headline is-page">“{extras.headline}”</p>}
      {person.travelling_with && (
        <p className="tip-box">
          <UsersRound size={20} strokeWidth={1.8} aria-hidden="true" />
          <span>Travels with: {person.travelling_with}</span>
        </p>
      )}
      {person.trips.length > 0 && (
        <section className="card person-section" aria-labelledby="person-trips">
          <h2 id="person-trips">Trips you have in common</h2>
          <ul className="going-common">
            {person.trips.map((t) => (
              <li key={t.city + t.start}>
                <CityPhoto city={t.city} width={120} code className="going-trip-photo" />
                <span>
                  <strong>
                    {t.city} · {t.days ? `together ${shortDates(t.days.start, t.days.end)}` : monthName(t.start)}
                  </strong>
                  <span className="hint">{t.exact ? `Their dates ${shortDates(t.start, t.end)}` : t.overlap ? 'There at the same time as you' : 'Near your dates'}</span>
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
      {places.length > 0 && (
        <section className="card person-section" aria-labelledby="person-places">
          <h2 id="person-places">Places they’d love to go</h2>
          <ul className="chip-list">
            {places.map((place) => (
              <li key={place} className={person.shared_places.includes(place) ? 'tag tag-place is-shared' : 'tag tag-place'}>
                {place}
                {person.shared_places.includes(place) && ' · you too'}
              </li>
            ))}
          </ul>
        </section>
      )}
      <section className="card person-section going-words" aria-labelledby="person-words">
        <h2 id="person-words">In their words</h2>
        {answers === null ? (
          <div className="card-back-empty" role="status">
            <span className="visually-hidden">Loading their answers</span>
            <span className="skeleton skeleton-line" aria-hidden="true" />
            <span className="skeleton skeleton-line skeleton-line-short" aria-hidden="true" />
          </div>
        ) : answers === 'error' ? (
          <p className="card-back-empty">We couldn’t load this just now.</p>
        ) : (
          <CardBack name={name} answers={answers} />
        )}
      </section>
      {style.length > 0 && (
        <section className="card person-section" aria-labelledby="person-style">
          <h2 id="person-style">Their travel style</h2>
          <dl className="style-rows">
            {style.map((r) => (
              <div key={r.label}>
                <dt>{r.label}</dt>
                <dd>{labelFor(r.options as readonly { value: string; label: string }[], r.value)}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}
      {(holiday.length > 0 || extras?.holiday_locked) && (
        <section className="card person-section" aria-labelledby="person-holiday">
          <h2 id="person-holiday">Holiday preferences</h2>
          {holiday.length > 0 && (
            <dl className="style-rows">
              {holiday.map((r) => (
                <div key={r.label}>
                  <dt>{r.label}</dt>
                  <dd>{r.value}</dd>
                </div>
              ))}
            </dl>
          )}
          {extras?.holiday_locked && (
            <Link className="plus-teaser" to={plusLink('card')}>
              <span className="tag tag-plus">{brand.plusName}</span> See how {name} likes to holiday
            </Link>
          )}
        </section>
      )}
      {extras && extras.photo_book.length > 0 && (
        <section className="card person-section" aria-labelledby="person-photos">
          <h2 id="person-photos">Photo book</h2>
          <PhotoBookStrip paths={extras.photo_book} name={name} />
        </section>
      )}
      <PersonActions {...props} page />
    </article>
  )
}

/** A steady colour per name for people without a photo (testers, 13 Oct: every empty card was the same maroon block). */
function hueOf(name: string) {
  let h = 0
  for (const c of name) h = (h * 31 + c.charCodeAt(0)) % 360
  return h
}

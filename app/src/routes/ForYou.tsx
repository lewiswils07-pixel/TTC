import { useEffect, useRef, useState } from 'react'
import { Link, Navigate, useSearchParams } from 'react-router'
import { Layout, Loading, Logo } from '../components/Layout'
import { EmptyArt, ErrorState, LoadingState } from '../components/EmptyState'
import { CityPhoto } from '../components/CityPhoto'
import { AddIcon, NextIcon } from '../components/Icons'
import { Map as MapIcon, SlidersHorizontal, UsersRound } from 'lucide-react'
import { Tour } from '../components/Tour'
import { FirstDayGuide } from '../components/FirstDayGuide'
import { FilterButton } from '../components/FilterBar'
import { useRequests } from '../components/Suggestions'
import { monthName, shortDates } from '../lib/dates'
import { messageOf } from '../lib/errors'
import { stepLink } from '../lib/onboarding'
import { peek, remember } from '../lib/cache'
import { clearNotNow, forgetNotNow, loadFeed, NOT_NOW_DAYS, notNowIds, saveNotNow, skipMember, skippedCount, sameTime, unskipAll, unskipMember, type FeedPerson } from '../lib/feed'
import { isNewMember, loadFirstDay, saveFirstDay } from '../lib/firstDay'
import { groupsICanStart, myGroups, type Group } from '../lib/groups'
import { noteFirstMatch } from '../lib/kpis'
import { requestsLeftText } from '../lib/plan'
import { ageBand, INTERESTS_TO_PICK } from '../lib/options'
import { preloadPhotos } from '../lib/photo'
import { roughly } from '../lib/rules'
import { useSession } from '../lib/session-context'
import { listMyTrips, type Trip } from '../lib/trips'
import { useMyProfile } from '../lib/useMyProfile'
import { PersonCard, PersonPage } from './forYou/PersonCard'

/** The Who's going tab: your trips and who's going, travel groups, then people one card at a time
 *  with Connect and Not now. Tap a trip to see only people going there (Lewis, 12 Oct). */
export function ForYou() {
  const { session } = useSession()
  const me = session!.user.id
  const { data, error: profileError } = useMyProfile(me)
  const requests = useRequests()
  const [people, setPeople] = useState<FeedPerson[] | null>(() => {
    const last = peek<FeedPerson[]>('feed')
    if (!last) return null
    const hidden = notNowIds(me)
    return last.filter((p) => !hidden.has(p.profile_id))
  })
  const [myTrips, setMyTrips] = useState<Trip[]>([])
  const [canStart, setCanStart] = useState(0)
  /** A trip tapped at the top: the cards then show only people going there. */
  const [only, setOnly] = useState<string | null>(() => new URLSearchParams(window.location.search).get('trip'))
  const deckRef = useRef<HTMLElement>(null)
  const [error, setError] = useState<string | null>(null)
  const [skipped, setSkipped] = useState(0)
  const [status, setStatus] = useState<{ text: string; undo?: FeedPerson } | null>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const [params, setParams] = useSearchParams()
  const touring = params.get('tour') === '1'
  const [firstDay, setFirstDay] = useState(() => loadFirstDay(me))
  const tick = (change: Parameters<typeof saveFirstDay>[1]) => setFirstDay(saveFirstDay(me, change))

  useEffect(() => {
    heading.current?.focus()
    Promise.all([remember('feed', loadFeed()), skippedCount()]).then(
      ([list, saved]) => {
        const hidden = notNowIds(me)
        setSkipped(Math.max(saved, list.filter((p) => hidden.has(p.profile_id)).length))
        setPeople(list.filter((p) => !hidden.has(p.profile_id)))
        if (list.length) noteFirstMatch()
      },
      (e) => setError(messageOf(e)),
    )
    listMyTrips().then(
      (t) => setMyTrips(t ?? []),
      () => {},
    )
    groupsICanStart().then(setCanStart, () => {})
  }, [me])
  useEffect(() => {
    if (people) preloadPhotos(people.slice(0, 8).map((p) => p.photo_path))
  }, [people])

  if (profileError) {
    return (
      <Layout tab="connections">
        <p className="notice notice-error" role="alert">
          {profileError}
        </p>
      </Layout>
    )
  }
  if (!data) return <Loading />
  if (!data.profile.onboarded_at) return <Navigate to="/onboarding" replace />

  function gone(p: FeedPerson, text: string, undo?: FeedPerson) {
    setPeople((list) => list && list.filter((x) => x.profile_id !== p.profile_id))
    setStatus({ text, undo })
  }

  const showGuide = isNewMember(data.profile.onboarded_at) && !firstDay.hidden

  function notNow(p: FeedPerson) {
    saveNotNow(me, p.profile_id)
    void skipMember(p.profile_id)
    setSkipped((n) => n + 1)
    gone(p, `We won’t show ${p.display_name} again for ${roughly(NOT_NOW_DAYS)}.`, p)
  }

  function undo(p: FeedPerson) {
    forgetNotNow(me, p.profile_id)
    void unskipMember(p.profile_id)
    setSkipped((n) => Math.max(0, n - 1))
    remember('feed', loadFeed()).then((list) => {
      const hidden = notNowIds(me)
      setPeople(list.filter((x) => !hidden.has(x.profile_id)))
    })
    setStatus(null)
  }

  function refresh() {
    setPeople(null)
    remember('feed', loadFeed()).then(
      (list) => {
        const hidden = notNowIds(me)
        setPeople(list.filter((p) => !hidden.has(p.profile_id)))
      },
      (e) => setError(messageOf(e)),
    )
  }

  function showSkipped() {
    clearNotNow(me)
    setSkipped(0)
    setPeople(null)
    unskipAll()
      .then(() => remember('feed', loadFeed()))
      .then(setPeople, (e) => setError(messageOf(e)))
  }

  // Trips are named by your own trip, so someone in nearby Cascais shows under your Lisbon, and every trip of yours has a chip (Ellie, 13 Oct).
  const placeOf = (t: FeedPerson['trips'][number]) => myTrips.find((m) => m.id === t.mine)?.city.name ?? t.city
  const going = (city: string) => (people ?? []).filter((p) => p.trips.some((t) => placeOf(t) === city))
  const places = [...new Set([...myTrips.map((t) => t.city.name), ...(people ?? []).flatMap((p) => p.trips.map(placeOf))])]
  const trips = places.map((city) => ({ city, people: going(city) })).filter((g) => g.people.length || myTrips.some((t) => t.city.name === g.city))
  const myHome = data.profile.home_city?.name ?? null
  // Show the people straight away when a trip is tapped (testers, 13 Oct: the card was off screen).
  function pickTrip(city: string | null) {
    setOnly(city)
    if (city) requestAnimationFrame(() => deckRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }))
  }
  const deck = (only ? going(only) : people) ?? []
  const person = deck[0]
  /** The trip they're shown under: the tapped one, or their best one with you. */
  const tripFor = (p: FeedPerson) => (only ? p.trips.find((t) => placeOf(t) === only) : (sameTime(p) ?? p.trips[0]))
  // Read more opens their full card as its own page; the phone's Back button comes back here (Claude Design, 15 Oct).
  const openId = params.get('person')
  const opened = openId ? people?.find((p) => p.profile_id === openId) : undefined
  function openCard(p: FeedPerson) {
    if (!firstDay.read) tick({ read: true })
    setParams({ person: p.profile_id }, { state: { opened: true } })
  }
  function closeCard() {
    if ((window.history.state as { usr?: { opened?: boolean } } | null)?.usr?.opened) window.history.back()
    else setParams({}, { replace: true })
  }
  const cardProps = (p: FeedPerson) => {
    const t = tripFor(p)
    return {
      person: p,
      trip: t,
      myCity: t && placeOf(t),
      myHome,
      mine: data.profile,
      hasPhoto: !!data.profile.photo_path,
      requests: requests!,
      onNotNow: () => notNow(p),
      onSent: (connected: boolean) => {
        tick({ sent: true })
        gone(
          p,
          connected ? `${p.display_name} had already asked to connect with you, so you’re now connected. Say hello in Chat.` : `Request sent to ${p.display_name}. We’ll let you know when they reply.`,
        )
      },
      onBlocked: (message: string) => gone(p, message),
    }
  }

  if (opened && requests)
    return (
      <Layout tab="connections">
        <PersonPage
          {...cardProps(opened)}
          onBack={closeCard}
          onNotNow={() => {
            closeCard()
            notNow(opened)
          }}
          onSent={(connected) => {
            closeCard()
            cardProps(opened).onSent(connected)
          }}
          onBlocked={(message) => {
            closeCard()
            gone(opened, message)
          }}
        />
      </Layout>
    )

  return (
    <Layout tab="connections">
      {touring && <Tour onClose={() => setParams({}, { replace: true })} />}
      <div className="going-top">
        <span className="going-brand">
          <Logo height={46} />
        </span>
        <h1 ref={heading} tabIndex={-1} className="visually-hidden">
          Trips and who’s going
        </h1>
        <FilterButton userId={me} onChanged={refresh} />
      </div>
      <div role="status">
        {status && (
          <p className="feed-toast">
            <span>{status.text}</span>
            {status.undo && (
              <button type="button" className="btn-link" onClick={() => undo(status.undo!)}>
                Undo
              </button>
            )}
          </p>
        )}
      </div>
      {error && <ErrorState text={`We couldn’t load this just now. ${error}`} onRetry={() => window.location.reload()} />}
      {!error && (!people || !requests) && <LoadingState label="Finding who’s going…" />}

      {people && requests && (
        <>
          <section aria-labelledby="your-trips" className="going-trips-bar">
            <div className="going-head">
              <h2 id="your-trips">Your trips</h2>
              <span className="going-head-links">
                {myTrips.length > 0 && (
                  <Link className="going-head-link" to="/trips">
                    See all
                  </Link>
                )}
                <Link className="going-head-link" to="/trips/new">
                  <AddIcon />
                  Add a trip
                </Link>
              </span>
            </div>
            {trips.length > 0 ? (
              // Tap a trip to meet only the people going there; tap it again for everyone (Lewis, 12 Oct).
              <ul className="going-trip-list">
                {trips.map((g) => {
                  const mine = myTrips.find((t) => t.city.name === g.city)
                  const current = only === g.city
                  return (
                    <li key={g.city}>
                      <button type="button" className={current ? 'going-trip-row is-current' : 'going-trip-row'} aria-pressed={current} onClick={() => pickTrip(current ? null : g.city)}>
                        <CityPhoto city={g.city} width={120} code className="going-trip-photo" />
                        <span className="going-trip-text">
                          <strong>{g.city}</strong>
                          <span>
                            {mine ? shortDates(mine.start_date, mine.end_date) : monthName(g.people[0].trips.find((t) => placeOf(t) === g.city)!.start)}
                            {ageBand(g.people.map((p) => p.birth_year)) && ` · ${ageBand(g.people.map((p) => p.birth_year))}`}
                            {g.people.length > 0 && <span className="visually-hidden">, {g.people.length} to meet</span>}
                          </span>
                        </span>
                      </button>
                    </li>
                  )
                })}
              </ul>
            ) : (
              !showGuide && (
                <Link className="going-add-trip" to="/trips/new">
                  <span>
                    <strong>Where are you off to next?</strong>
                    <span>Add a trip to see who’s going when you are.</span>
                  </span>
                  <NextIcon />
                </Link>
              )
            )}
          </section>

          {showGuide && !(myTrips.length > 0 && firstDay.read && (firstDay.sent || requests.left < requests.limit)) && (
            <FirstDayGuide hasTrip={myTrips.length > 0} read={!!firstDay.read} sent={!!firstDay.sent || requests.left < requests.limit} onHide={() => tick({ hidden: true })} />
          )}

          <section className="going-deck" aria-labelledby="people-title" ref={deckRef}>
            <div className="going-head going-head-deck">
              <div>
                <h2 id="people-title">{only ? `Going to ${only}` : trips.length ? 'Going your way' : 'People like you'}</h2>
                <p>{only ? 'Members there around your dates.' : trips.length ? 'Members on your trips, and others who travel like you.' : 'Members who travel the way you do.'}</p>
              </div>
              {deck.length > 0 && <span className="going-count">{deck.length === 1 ? 'Last one for now' : `${deck.length} people to meet`}</span>}
            </div>
            {person && (
              <div className={deck.length > 1 ? 'going-stack has-next' : 'going-stack'}>
                <PersonCard key={person.profile_id} {...cardProps(person)} onOpen={() => openCard(person)} />
              </div>
            )}
            {deck.length === 0 && only && people.length > 0 && (
              <div className="empty-state">
                <EmptyArt icon={<MapIcon size={18} strokeWidth={2} />} />
                <h3>You’ve seen everyone going to {only}</h3>
                <p>New members join every week.</p>
                <button type="button" className="btn btn-primary btn-block" onClick={() => setOnly(null)}>
                  Show everyone
                </button>
              </div>
            )}
            {people.length === 0 && (
              <div className="empty-state">
                <EmptyArt icon={<MapIcon size={18} strokeWidth={2} />} />
                <h3>You’ve seen everyone for now</h3>
                <p>New members join every week. Widen your filters or add another trip to meet more people going your way.</p>
                <Link className="btn btn-primary btn-block" to="/filters">
                  <SlidersHorizontal size={20} aria-hidden="true" />
                  Widen your filters
                </Link>
                <Link className="btn btn-secondary btn-block" to="/trips/new">
                  <AddIcon />
                  Add a trip
                </Link>
                {data.interestIds.length < INTERESTS_TO_PICK && (
                  <Link className="btn-link" to={stepLink('interests')}>
                    Add more interests
                  </Link>
                )}
                {skipped > 0 && (
                  <button type="button" className="btn-link" onClick={showSkipped}>
                    Show the {skipped} {skipped === 1 ? 'person' : 'people'} you passed on
                  </button>
                )}
              </div>
            )}
            {requests.left <= 3 && <p className="hint going-left">{requestsLeftText(requests)}</p>}
            {trips.length > 0 && (
              <p className="hint going-plus-line">
                <Link className="going-plus-link" to="/connections/same-time">
                  See the exact days you overlap
                </Link>
              </p>
            )}
          </section>

          <TravelGroups canStart={canStart} />
        </>
      )}
    </Layout>
  )
}

/** Your travel groups under the people, with a way to the rest (Claude Design, 15 Oct). */
function TravelGroups({ canStart }: { canStart: number }) {
  const [groups, setGroups] = useState<Group[] | null>(() => peek<Group[]>('groups') ?? null)
  useEffect(() => {
    remember(
      'groups',
      myGroups().then((g) => g ?? []),
    ).then(setGroups, () => setGroups([]))
  }, [])
  const mine = (groups ?? []).filter((g) => g.my_status === 'joined' && !g.is_pair).slice(0, 3)
  return (
    <section className="going-groups" aria-labelledby="groups-title">
      <div className="going-head going-head-deck">
        <div>
          <h2 id="groups-title">Travel groups</h2>
          <p>{mine.length ? 'The groups you’re in.' : canStart > 0 ? 'Plan a trip with a few members, or join an open group.' : 'Join an open group going your way.'}</p>
        </div>
        <Link className="going-head-link" to="/groups">
          See all
        </Link>
      </div>
      {mine.length > 0 && (
        <ul className="row-list going-group-list">
          {mine.map((g) => (
            <li key={g.id}>
              <Link className="going-group" to={`/groups/${g.id}`}>
                <span className="going-group-icon" aria-hidden="true">
                  <UsersRound size={24} strokeWidth={1.8} />
                </span>
                <span className="going-group-text">
                  <strong>{g.name}</strong>
                  <span>{[g.start_date && g.end_date ? shortDates(g.start_date, g.end_date) : g.city, g.members === 1 ? '1 member' : `${g.members} members`].filter(Boolean).join(' · ')}</span>
                </span>
                <span className="btn btn-secondary btn-small" aria-hidden="true">
                  View
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

import { useEffect, useRef } from 'react'
import { Link } from 'react-router'
import { UsersRound } from 'lucide-react'
import { Layout } from '../components/Layout'
import { AddIcon, BackIcon, NextIcon } from '../components/Icons'
import { MyTrips, Wishlist } from '../components/MyTrips'
import { PlanInspiration } from '../components/PlanInspiration'
import { PopularPlaces } from '../components/PopularPlaces'

/** All your trips, opened from the Trips tab (three tabs since 17 Nov). Trips are optional: they add "Also going to…" people to the Trips tab. */
export function Trips() {
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => heading.current?.focus(), [])

  return (
    <Layout tab="trips">
      <div className="trips-top">
        <Link className="back-link" to="/connections" aria-label="Back to Trips">
          <BackIcon />
        </Link>
        <h1 ref={heading} tabIndex={-1}>
          Your trips
        </h1>
        <Link className="btn btn-primary btn-small" to="/trips/new">
          <AddIcon />
          Add a trip
        </Link>
      </div>
      <MyTrips />
      <Link className="card trips-row" to="/groups">
        <span className="trips-row-icon" aria-hidden="true">
          <UsersRound size={24} strokeWidth={1.8} />
        </span>
        <span className="trips-row-text">
          <strong>Travel as a group</strong>
          <span>Join or start a group for a trip</span>
        </span>
        <NextIcon />
      </Link>
      <PopularPlaces />
      <Wishlist />
      <PlanInspiration />
    </Layout>
  )
}

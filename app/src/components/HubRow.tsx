import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { NextIcon } from './Icons'

/** A tappable row with an optional icon, title, one line of text and a chevron. */
export function HubRow({ to, title, text, icon }: { to: string; title: string; text?: string; icon?: ReactNode }) {
  return (
    <Link className="hub-row" to={to}>
      {icon && (
        <span className="hub-icon" aria-hidden="true">
          {icon}
        </span>
      )}
      <span className="hub-text">
        <strong>{title}</strong>
        {text && <span>{text}</span>}
      </span>
      <span className="trip-chevron" aria-hidden="true">
        <NextIcon />
      </span>
    </Link>
  )
}

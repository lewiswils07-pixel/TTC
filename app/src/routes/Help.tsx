import { useEffect, useRef } from 'react'
import { Link } from 'react-router'
import { EmergencyNumbers } from '../components/EmergencyNumbers'
import { Layout } from '../components/Layout'
import { brand } from '../lib/brand'
import { HELP_QUESTIONS } from '../lib/help'
import { PageTop } from '../components/PageBack'

/** Help and contact: common questions, and an email address that reaches a person. */
export function Help() {
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => heading.current?.focus(), [])

  return (
    <Layout>
      <PageTop tag="Help" fallback="/settings" />
      <h1 ref={heading} tabIndex={-1}>
        How can we help?
      </h1>
      <p className="lede">Answers to common questions, or talk to us.</p>
      <h2 className="list-label">Common questions</h2>
      <ul className="help-list faq-list">
        {HELP_QUESTIONS.map((x) => (
          <li key={x.q} className="card">
            <details>
              <summary>{x.q}</summary>
              <p>{x.a}</p>
              {x.link && <Link to={x.link.to}>{x.link.label}</Link>}
            </details>
          </li>
        ))}
      </ul>
      {brand.supportEmail && (
        <section className="card help-contact" aria-labelledby="contact-title">
          <h2 id="contact-title">Still need a hand?</h2>
          <p>Email us about anything, from a question to something that worried you. A real person reads every message.</p>
          <a className="btn btn-dark btn-block" href={`mailto:${brand.supportEmail}?subject=${encodeURIComponent(`${brand.shortName} help`)}`}>
            Email {brand.supportEmail}
          </a>
        </section>
      )}
      <section className="notice emergency-box" aria-labelledby="urgent-title">
        <strong id="urgent-title">If you need help now</strong>
        <EmergencyNumbers />
        <Link to="/meeting-safely">Meeting up safely</Link>
      </section>
    </Layout>
  )
}

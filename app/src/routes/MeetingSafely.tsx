import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { PageTop } from '../components/PageBack'
import { Avatar } from '../components/Avatar'
import { Layout } from '../components/Layout'
import { EmergencyNumbers } from '../components/EmergencyNumbers'
import { myConversations, type Conversation } from '../lib/chat'
import { useSession } from '../lib/session-context'
import { NextIcon } from '../components/Icons'
import { MEETING_TIPS } from '../lib/safetyGuide'

/** "Tell someone you trust", started from here: pick who you're meeting (testers, 13 Oct: the Profile link didn't start anything). */
function TellSomeone() {
  const [people, setPeople] = useState<Conversation[] | null>(null)
  const { session, loading } = useSession()
  useEffect(() => {
    if (loading) return
    // Signed out (this page is public): no chats to ask the server for.
    if (!session) {
      setPeople([])
      return
    }
    myConversations().then(
      (list) => setPeople((list ?? []).filter((c) => c.kind === 'direct' && c.can_message)),
      () => setPeople([]),
    )
  }, [session, loading])
  return (
    <section className="card tell-someone" id="tell-someone" aria-labelledby="tell-title">
      <h2 id="tell-title">Tell someone you trust</h2>
      <p className="hint">Before every meet-up, share where and when with someone you trust. Pick who you’re meeting to make a private link, and tap “I’m back safe” when you’re home.</p>
      {people === null ? null : people.length === 0 ? (
        <p className="hint">Once you’re connected with someone, you can start it here or from your chat with them.</p>
      ) : (
        <ul className="tell-list">
          {people.slice(0, 8).map((c) => (
            <li key={c.id}>
              <Link className="tell-row" to={`/messages/${c.id}/share`}>
                <Avatar name={c.display_name} path={c.photo_path} size="sm" square />
                <span>Meeting {c.display_name}</span>
                <span className="trip-chevron" aria-hidden="true">
                  <NextIcon />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

/** The meeting-up guide, linked from every chat. */
export function MeetingSafely() {
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => heading.current?.focus(), [])

  return (
    <Layout>
      <PageTop tag="Safety guide" fallback="/profile" />
      <h1 ref={heading} tabIndex={-1}>
        Meeting up safely
      </h1>
      <p className="lede">Most members are exactly who they say they are. These habits keep it that way for everyone.</p>
      <ol className="numbered-list">
        {MEETING_TIPS.map((t) => (
          <li key={t.title} className="card">
            <h2>{t.title}</h2>
            <p>{t.text}</p>
          </li>
        ))}
      </ol>
      <TellSomeone />
      <div className="notice emergency-box">
        <strong>If you need help now</strong>
        <EmergencyNumbers />
      </div>
    </Layout>
  )
}

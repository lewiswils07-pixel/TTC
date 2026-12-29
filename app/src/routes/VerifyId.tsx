import { useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router'
import { Layout } from '../components/Layout'
import { PageTop } from '../components/PageBack'
import { DIDIT_ORIGIN, finishIdCheck, idCheckLive, idCheckWords, myIdCheck, startIdCheck, type IdCheck } from '../lib/idCheck'

/** "Check your ID": Didit's check opens over this page, so members stay in the app. Also the page Didit's
 *  "open in a new page" fallback sends members back to. */
export function VerifyId() {
  const heading = useRef<HTMLHeadingElement>(null)
  const [params] = useSearchParams()
  const [check, setCheck] = useState<IdCheck | null>(null)
  const [live, setLive] = useState<boolean | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [frame, setFrame] = useState<string | null>(null)

  useEffect(() => {
    heading.current?.focus()
    let alive = true
    const back = params.get('verificationSessionId') ?? params.get('session_id')
    const returned = back !== null || params.has('status')
    Promise.all([idCheckLive(), returned ? finishIdCheck(back) : null])
      .then(([on]) => Promise.all([on, myIdCheck()]))
      .then(([on, c]) => {
        if (!alive) return
        setLive(on)
        setCheck(c)
      })
    return () => {
      alive = false
    }
  }, [params])

  // Didit tells the page when the check is finished or closed. Its answer is only a hint: our server asks Didit itself.
  useEffect(() => {
    if (!frame) return
    const onMessage = (e: MessageEvent) => {
      if (e.origin !== DIDIT_ORIGIN) return
      const { type, data } = (e.data ?? {}) as { type?: string; data?: { sessionId?: string } }
      if (type === 'didit:completed') void closeFrame(data?.sessionId ?? null)
      else if (type === 'didit:cancelled' || type === 'didit:close_request') void closeFrame(null)
    }
    window.addEventListener('message', onMessage)
    return () => window.removeEventListener('message', onMessage)
  }, [frame])

  async function closeFrame(session: string | null) {
    setFrame(null)
    setBusy(false)
    await finishIdCheck(session)
    setCheck(await myIdCheck())
    heading.current?.focus()
  }

  async function start() {
    setBusy(true)
    setError('')
    try {
      setFrame(await startIdCheck())
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong. Please try again in a minute.')
      setBusy(false)
    }
  }

  const words = idCheckWords(check)
  return (
    <Layout>
      <PageTop tag="ID check" fallback="/profile" />
      <h1 ref={heading} tabIndex={-1}>
        {words.title}
      </h1>
      <p className="lede">{words.text}</p>
      {live === null ? null : !live ? (
        <p className="card">ID checks are coming soon. We’ll let you know when you can check yours.</p>
      ) : words.canStart ? (
        <>
          <ul className="help-list">
            <li>Have your passport with you if you can. A driving licence works too.</li>
            <li>If your phone asks, hold your passport against the back of it so it can read the chip inside. This is the surest check.</li>
            <li>Find good light, without glare on the photo.</li>
            <li>Your ID photos go to our checking partner, Didit, not to other members. We only keep whether you passed.</li>
          </ul>
          {error && (
            <p className="error" role="alert">
              {error}
            </p>
          )}
          <button type="button" className="btn btn-primary btn-block" disabled={busy} onClick={start}>
            {busy ? 'Opening…' : check?.status === 'Declined' ? 'Try again' : 'Check my ID'}
          </button>
          {check?.triesLeft === 1 && <p className="hint">This is your last try this month.</p>}
        </>
      ) : null}
      {frame && (
        <div className="id-frame" role="dialog" aria-modal="true" aria-label="Check your ID">
          <div className="id-frame-top">
            <button type="button" className="btn btn-outline btn-small" onClick={() => void closeFrame(null)}>
              Close
            </button>
            <a className="hint" href={frame}>
              Camera not working? Open in a new page
            </a>
          </div>
          <iframe title="ID check by Didit" src={frame} allow="camera; microphone; fullscreen; autoplay; clipboard-write; encrypted-media" />
        </div>
      )}
    </Layout>
  )
}

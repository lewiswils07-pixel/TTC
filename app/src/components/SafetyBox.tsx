import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { messageOf } from '../lib/errors'
import { blockMember, MAX_REPORT_DETAILS, REPORT_REASONS, reportMember, reportMessage, type ReportReason } from '../lib/safety'
import { Field, FieldError } from './Field'
import { MoreIcon } from './Icons'

type Mode = 'closed' | 'menu' | 'block' | 'report' | 'reported'

/**
 * "Block or report" at the foot of a member's card. Blocking calls
 * onBlocked so the card can go; a report without a block stays on the card.
 * With messageId it reports that message, opening straight on the report form.
 */
export function SafetyBox({
  profileId,
  name,
  onBlocked,
  messageId,
  onCancel,
  startOpen,
  startMode,
  onMode,
}: {
  profileId: string
  name: string
  onBlocked: (message: string) => void
  messageId?: number
  onCancel?: () => void
  /** Opened from a ⋯ menu: starts on the Report / Block choice. */
  startOpen?: boolean
  /** Opened from a "Block" or "Report" row: starts on that step. */
  startMode?: 'block' | 'report'
  /** Told which step is showing, so a sheet can title itself "Report Margaret". */
  onMode?: (mode: Mode) => void
}) {
  const [mode, setMode] = useState<Mode>(messageId ? 'report' : (startMode ?? (startOpen ? 'menu' : 'closed')))
  const [reason, setReason] = useState<ReportReason | null>(messageId ? 'asking_for_money' : null)
  const [details, setDetails] = useState('')
  const [tried, setTried] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const panel = useRef<HTMLDivElement>(null)
  const id = useId()

  useEffect(() => onMode?.(mode), [mode, onMode])
  useEffect(() => {
    if (mode !== 'closed') panel.current?.querySelector<HTMLElement>('button, input')?.focus()
  }, [mode])

  function close() {
    onCancel?.()
    setMode('closed')
    setError(null)
    setTried(false)
  }

  async function run(action: () => Promise<void>, after: () => void) {
    setBusy(true)
    setError(null)
    try {
      await action()
      after()
    } catch (e) {
      setError(messageOf(e))
    } finally {
      setBusy(false)
    }
  }

  const block = () =>
    run(
      () => blockMember(profileId),
      () => onBlocked(`You blocked ${name}. You won’t see each other again.`),
    )

  // Two plain buttons rather than a switch, so it's always clear whether they'll be blocked too.
  function report(alsoBlock: boolean) {
    setTried(true)
    if (!reason) return
    void run(
      async () => {
        if (messageId) await reportMessage(messageId, reason, details)
        else await reportMember(profileId, reason, details)
        if (alsoBlock) await blockMember(profileId)
      },
      () => (alsoBlock ? onBlocked(`Thanks for telling us. We’ll look into it, and you won’t see ${name} again.`) : setMode('reported')),
    )
  }

  if (mode === 'reported') {
    return (
      <div className="safety-box">
        <p className="notice notice-success" role="status">
          Thanks for telling us. We’ll look into it. {name} isn’t told who reported them.
        </p>
        {onCancel && (
          <button type="button" className="btn btn-primary btn-block" onClick={onCancel}>
            Done
          </button>
        )}
      </div>
    )
  }
  if (mode === 'closed') {
    return (
      <button type="button" className="btn-link safety-link" onClick={() => setMode('menu')}>
        Block or report {name}
      </button>
    )
  }

  const errorRow = error && (
    <p className="notice notice-error" role="alert">
      {error}
    </p>
  )

  return (
    <div className="safety-box" ref={panel}>
      {mode === 'menu' && (
        <>
          <div className="safety-choices">
            <button type="button" className="btn btn-secondary" onClick={() => setMode('report')}>
              Report {name}
            </button>
            <button type="button" className="btn btn-secondary" onClick={() => setMode('block')}>
              Block {name}
            </button>
          </div>
          <button type="button" className="btn-link safety-link" onClick={close}>
            Cancel
          </button>
        </>
      )}

      {mode === 'block' && (
        <>
          <p>
            <strong>Block {name}?</strong> You won’t see each other anywhere, and any request or connection between you ends. {name} isn’t told.
          </p>
          {errorRow}
          <div className="action-row">
            <button type="button" className="btn btn-secondary" onClick={close} disabled={busy}>
              Cancel
            </button>
            <button type="button" className="btn btn-danger" onClick={block} disabled={busy}>
              {busy ? 'Blocking…' : `Block ${name}`}
            </button>
          </div>
        </>
      )}

      {mode === 'report' && (
        <>
          <fieldset className="field" aria-describedby={tried && !reason ? `${id}-reason-error` : undefined}>
            <legend>What’s happened?</legend>
            <div className="report-reasons">
              {REPORT_REASONS.map((r) => (
                <label className={reason === r.value ? 'report-reason is-on' : 'report-reason'} key={r.value}>
                  <input type="radio" name={`${id}-reason`} checked={reason === r.value} onChange={() => setReason(r.value)} />
                  <span>{r.label}</span>
                </label>
              ))}
            </div>
            <FieldError id={`${id}-reason-error`} error={tried && !reason ? 'Please choose what’s wrong.' : null} />
          </fieldset>
          <Field name="details" label="Anything else we should know? (optional)" hint={`Only our team sees this. ${MAX_REPORT_DETAILS - details.length} characters left.`}>
            {({ id: fieldId, describedBy }) => (
              <textarea id={fieldId} className="textarea textarea-short" maxLength={MAX_REPORT_DETAILS} aria-describedby={describedBy} value={details} onChange={(e) => setDetails(e.target.value)} />
            )}
          </Field>
          <p className="hint">Blocking too means you won’t see each other again. {name} isn’t told who reported them.</p>
          {errorRow}
          <div className="safety-send">
            <button type="button" className="btn btn-danger btn-block" onClick={() => report(true)} disabled={busy}>
              {busy ? 'Sending…' : `Report and block ${name}`}
            </button>
            <button type="button" className="btn btn-secondary btn-block" onClick={() => report(false)} disabled={busy}>
              Report only
            </button>
            <button type="button" className="btn-link safety-link" onClick={close} disabled={busy}>
              Cancel
            </button>
          </div>
        </>
      )}
    </div>
  )
}

/** A quiet ⋯ button (placed by the card's CSS) that opens Block or report in a sheet from the bottom, so the card never jumps (testers, 13 Oct). */
export function SafetyMenu({ profileId, name, onBlocked }: { profileId: string; name: string; onBlocked: (message: string) => void }) {
  const [open, setOpen] = useState(false)
  const [step, setStep] = useState<Mode>('menu')
  const title = step === 'report' ? `Report ${name}` : step === 'block' ? `Block ${name}` : name
  return (
    <>
      <button type="button" className="icon-btn safety-more" aria-haspopup="dialog" aria-label={`More: block or report ${name}`} title={`Block or report ${name}`} onClick={() => setOpen(true)}>
        <MoreIcon />
      </button>
      {open && (
        <SafetySheet
          name={title}
          onClose={() => setOpen(false)}
          body={
            <SafetyBox
              profileId={profileId}
              name={name}
              onMode={setStep}
              startOpen
              onCancel={() => setOpen(false)}
              onBlocked={(message) => {
                setOpen(false)
                onBlocked(message)
              }}
            />
          }
        />
      )}
    </>
  )
}

/** A sheet from the bottom of the screen, titled with a name. */
export function SafetySheet({ name, body, onClose }: { name: string; body: ReactNode; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  const title = useId()
  useEffect(() => {
    const d = ref.current
    const before = document.activeElement as HTMLElement | null
    if (d && typeof d.showModal === 'function') d.showModal()
    else d?.setAttribute('open', '')
    return () => before?.focus?.()
  }, [])
  return (
    <dialog
      ref={ref}
      className="confirm sheet safety-sheet"
      aria-labelledby={title}
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="confirm-box sheet-box">
        <span className="sheet-handle" aria-hidden="true" />
        <h2 id={title} className="confirm-title">
          {name}
        </h2>
        {body}
      </div>
    </dialog>
  )
}

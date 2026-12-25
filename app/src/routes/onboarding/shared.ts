import { useState } from 'react'
import { messageOf } from '../../lib/errors'
import { type MyProfile } from '../../lib/profile'

/** Shared submit handling: busy state, friendly error, then move on. */
export function useStepSubmit(save: () => Promise<void>, onDone: () => Promise<void>) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  async function submit() {
    setBusy(true)
    setError(null)
    try {
      await save()
      await onDone()
    } catch (err) {
      setError(messageOf(err))
      setBusy(false)
    }
  }
  return { busy, error, setError, submit }
}

export type StepProps = { userId: string; data: MyProfile; onDone: () => Promise<void>; onBack?: () => void }

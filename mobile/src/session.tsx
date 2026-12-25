// Who is signed in. Shares the web app's SessionContext, so shared hooks (useSession) work on the phone too.
import type { Session } from '@supabase/supabase-js'
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { SessionContext } from '@lib/session-context'
import { supabase } from '@lib/supabase'

/** While true, the sign-in screens stay up even though a sign-in exists (a new member choosing a password). */
const HoldContext = createContext<{ holding: boolean; setHolding: (hold: boolean) => void }>({ holding: false, setHolding: () => undefined })

export const useHold = () => useContext(HoldContext)

export function SessionProvider({ children, onReady }: { children: (state: { session: Session | null; holding: boolean }) => ReactNode; onReady: () => void }) {
  const [state, setState] = useState<{ session: Session | null; loading: boolean }>({ session: null, loading: true })
  const [holding, setHolding] = useState(false)
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setState({ session: data.session, loading: false }))
    const { data } = supabase.auth.onAuthStateChange((_event, session) => setState({ session, loading: false }))
    return () => data.subscription.unsubscribe()
  }, [])
  useEffect(() => {
    if (!state.loading) onReady()
  }, [state.loading, onReady])
  if (state.loading) return null
  return (
    <SessionContext.Provider value={state}>
      <HoldContext.Provider value={{ holding, setHolding }}>{children({ session: state.session, holding })}</HoldContext.Provider>
    </SessionContext.Provider>
  )
}

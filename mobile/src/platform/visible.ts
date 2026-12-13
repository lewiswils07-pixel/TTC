// The iPhone version of ../app/src/lib/visible.ts: whether the app is on screen, from iOS.
import { AppState } from 'react-native'

export function isVisible(): boolean {
  return AppState.currentState === 'active'
}

/** Calls `callback` each time the app comes back on screen. Returns a function that stops listening. */
export function onShow(callback: () => void): () => void {
  const sub = AppState.addEventListener('change', (state) => {
    if (state === 'active') callback()
  })
  return () => sub.remove()
}

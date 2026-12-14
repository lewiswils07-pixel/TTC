// Whether the app is on screen. The web app asks the browser; the iPhone app
// (mobile/) swaps this file for its own version that asks iOS.

export function isVisible(): boolean {
  return document.visibilityState === 'visible'
}

/** Calls `callback` each time the app comes back on screen. Returns a function that stops listening. */
export function onShow(callback: () => void): () => void {
  const listener = () => {
    if (isVisible()) callback()
  }
  document.addEventListener('visibilitychange', listener)
  return () => document.removeEventListener('visibilitychange', listener)
}

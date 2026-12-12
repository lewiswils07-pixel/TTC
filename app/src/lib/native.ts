import { Capacitor, SystemBars, SystemBarsStyle } from '@capacitor/core'
import { Haptics, ImpactStyle } from '@capacitor/haptics'
import { SplashScreen } from '@capacitor/splash-screen'
import { brand } from './brand'

/** True inside the phone app (the App Store build), false in a browser. */
export const isNativeApp = Capacitor.isNativePlatform()

/** True inside the iPhone app. Apple only allows paid plans through its own in-app purchase,
 *  so prices and "join" buttons for Sodalis+ are hidden here (the web app keeps them). */
export const isIOSApp = Capacitor.getPlatform() === 'ios'

/** The address to put in links people send to others. Inside the phone app the page's own
 *  address is a private one (capacitor://localhost), so use the live web app instead. */
export const publicOrigin = (): string => (isNativeApp ? brand.appUrl : window.location.origin)

/** A light tap the member can feel, for main buttons and tabs. Does nothing in a browser. */
export function tap(): void {
  if (isNativeApp) void Haptics.impact({ style: ImpactStyle.Light }).catch(() => undefined)
}

/** Phone-app-only setup. Does nothing in a normal browser. */
export async function setupNative(): Promise<void> {
  if (!isNativeApp) return
  document.documentElement.classList.add('is-native')
  // The app is light mode only, so the clock and battery are always dark, even when the phone is in dark mode.
  await SystemBars.setStyle({ style: SystemBarsStyle.Light }).catch(() => undefined)
  // The launch screen stays up until the first screen has drawn, so there's no white flash.
  requestAnimationFrame(() => requestAnimationFrame(() => void SplashScreen.hide({ fadeOutDuration: 250 }).catch(() => undefined)))
}

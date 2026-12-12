import type { CapacitorConfig } from '@capacitor/cli'
import brand from './brand.json' with { type: 'json' }

// The iPhone app wraps the same web build (dist/). Name, store id and colours come
// from brand.json. After changing any of them, run `npm run cap:sync`.
const paper = brand.colors.light.paper

const config: CapacitorConfig = {
  appId: brand.appId,
  appName: brand.name,
  webDir: 'dist',
  // Cream behind the page, so a fast scroll past the top or bottom never shows white.
  backgroundColor: paper,
  ios: {
    // The page handles the notch and home bar itself (--safe-* in src/styles/tokens.css).
    contentInset: 'never',
    backgroundColor: paper,
    // Shown to websites the app talks to, so they can tell the app from Safari.
    appendUserAgent: 'SodalisApp',
  },
  plugins: {
    // Report notch and home-bar sizes to the page as CSS variables (--safe-area-inset-*).
    SystemBars: { insetsHandling: 'css', initialViewportFitValueHint: 'cover' },
    // Shrink the page above the on-screen keyboard so fields stay visible.
    Keyboard: { resize: 'body', resizeOnFullScreen: true },
    // The launch screen (logo on cream) stays until the first screen is drawn: src/lib/native.ts hides it.
    SplashScreen: { launchAutoHide: false, backgroundColor: paper, showSpinner: false },
  },
}

export default config

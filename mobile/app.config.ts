/// <reference types="node" />
// The iPhone app's settings. Name, store id and colours come from ../app/brand.json, and the
// Supabase address and public key from ../app/.env, so the web app and the iPhone app never disagree.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import type { ExpoConfig } from 'expo/config'
import brand from '../app/brand.json'

/** The public (browser) settings from the web app's .env file. Never put secret keys there. */
function webEnv(): Record<string, string> {
  const text = readFileSync(join(__dirname, '../app/.env'), 'utf8')
  return Object.fromEntries(
    text
      .split('\n')
      .filter((line: string) => /^\w+=/.test(line))
      .map((line: string) => [line.slice(0, line.indexOf('=')), line.slice(line.indexOf('=') + 1).trim()]),
  )
}

const env = webEnv()
const paper = brand.colors.light.paper

const config: ExpoConfig = {
  // The home-screen name. The App Store listing uses the full name.
  name: brand.shortName,
  slug: 'sodalis',
  scheme: 'sodalis',
  version: '1.0.0',
  orientation: 'portrait',
  icon: './assets/icon.png',
  userInterfaceStyle: 'light',
  backgroundColor: paper,
  ios: {
    bundleIdentifier: brand.appId,
    supportsTablet: false,
    infoPlist: { ITSAppUsesNonExemptEncryption: false },
  },
  plugins: [
    'expo-router',
    ['expo-splash-screen', { image: './assets/splash-icon.png', imageWidth: 240, resizeMode: 'contain', backgroundColor: paper }],
    'expo-font',
    'expo-image',
    'expo-web-browser',
    ['expo-image-picker', { photosPermission: 'To choose profile photos from your library.', cameraPermission: 'To take a profile photo, so members can see who they’re chatting with.' }],
    ['expo-location', { locationWhenInUsePermission: 'To set your home town and show how far away members are. Your exact spot is never shown.' }],
    '@react-native-community/datetimepicker',
  ],
  extra: {
    supabaseUrl: env.VITE_SUPABASE_URL,
    supabaseAnonKey: env.VITE_SUPABASE_ANON_KEY,
  },
}

export default config

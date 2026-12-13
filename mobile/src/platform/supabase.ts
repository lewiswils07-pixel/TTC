// The iPhone app's Supabase connection. The web app's version (../app/src/lib/supabase.ts) is swapped
// for this one by metro.config.js, so every shared database call goes through here.
import 'react-native-url-polyfill/auto'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { createClient } from '@supabase/supabase-js'
import Constants from 'expo-constants'
import { AppState } from 'react-native'

const extra = Constants.expoConfig?.extra as { supabaseUrl: string; supabaseAnonKey: string }

// The anon (public) key is the only key the app ever holds. Row-level security decides what it can see.
export const supabase = createClient(extra.supabaseUrl, extra.supabaseAnonKey, {
  auth: { storage: AsyncStorage, persistSession: true, autoRefreshToken: true, detectSessionInUrl: false },
})

// Keep the sign-in fresh only while the app is open, as Supabase recommends for phones.
AppState.addEventListener('change', (state) => {
  if (state === 'active') void supabase.auth.startAutoRefresh()
  else void supabase.auth.stopAutoRefresh()
})

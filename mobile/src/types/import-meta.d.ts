// The web app's ../app/src/lib/supabase.ts reads Vite settings. The iPhone app swaps that file for
// src/platform/supabase.ts, but TypeScript still reads the original, so it needs these names.
interface ImportMetaEnv {
  readonly VITE_SUPABASE_URL: string
  readonly VITE_SUPABASE_ANON_KEY: string
}
interface ImportMeta {
  readonly env: ImportMetaEnv
}

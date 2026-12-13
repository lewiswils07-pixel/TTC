# Sodalis iPhone app (Expo)

The iPhone app, written in React Native with Expo, so it can be tried on a phone with the free **Expo Go** app.

It shares the web app's data code, rules and brand rather than copying them:

- `../app/src/lib` (database calls, matching, wording helpers) is imported as `@lib/...`.
- `../app/rules.json` and `../app/brand.json` give the same limits, name and colours.
- `../app/.env` gives the same Supabase project (public key only).
- `metro.config.js` swaps the two web-only files (`supabase.ts`, `visible.ts`) for the iPhone versions in `src/platform/`.

Screens live in `src/app/` (Expo Router: every file is a screen).

    npm ci              # install
    npm start           # then scan the QR code with the iPhone camera to open it in Expo Go
    npm run tunnel      # the same, when the phone and the Mac aren't on the same Wi-Fi
    npm run typecheck   # checks this app and the shared web files it uses

Not built in yet (they open the web app for now): adding and editing trips, profile set-up and editing, filters,
travel groups, plan board and privacy choices. Push alerts and the App Store build need the paid Apple developer account.

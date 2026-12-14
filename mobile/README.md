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

Every member screen of the web app is built in. The terms, privacy policy and community rules open the web app's pages in a
Safari sheet, so there's one copy of that wording. Not here on purpose: the admin pages (use the web app), and any Sodalis+
upgrade link or price (Apple only allows in-app purchase for that). Push alerts and the App Store build need the paid
Apple developer account.

`src/ui/links.ts` turns the web addresses used by the shared code (like `/messages/12`) into the iPhone screens.

# Sodalis Collective website (sodaliscollective.com)

One simple page: what we do, our aim and a waiting-list form (first name + email), plus a short privacy notice. Plain HTML/CSS/JS, no build step.

- Form saves to the Supabase `waitlist` table (already live). See the list in Supabase: Table Editor -> waitlist.
- Colours and fonts match the app (`app/brand.json`, `app/src/assets/fonts`).

## Put it online (Cloudflare Pages, free)

1. Cloudflare dashboard -> Workers & Pages -> Create -> Pages -> Connect to Git -> pick the TTC repo.
2. Project name `sodalis-website`, production branch `main`.
3. Build settings: Framework preset None, build command empty, build output directory `website`.
4. Save and Deploy. Then Custom domains -> add `sodaliscollective.com` (and `www.sodaliscollective.com`).

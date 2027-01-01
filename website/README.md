# Sodalis Collective website (sodaliscollective.com)

One simple page: what we do, our aim and a waiting-list form (first name + email), plus a short privacy notice. Plain HTML/CSS/JS, no build step.

- Form saves to the Supabase `waitlist` table (already live). See the list in Supabase: Table Editor -> waitlist.
- Colours and fonts match the app (`app/brand.json`, `app/src/assets/fonts`).

## Put it online (Cloudflare Workers, free)

Cloudflare now sets new sites up as Workers. `wrangler.jsonc` in this folder holds the settings (files in `.assetsignore` are not published).

1. Cloudflare dashboard -> Workers & Pages -> Create application -> From Git repository -> Continue with GitHub -> pick the TTC repo.
2. Project name `sodalis-website` (must match `name` in wrangler.jsonc). Build command empty. Deploy command left as `npx wrangler deploy`.
3. Advanced settings -> Path (root directory): `website`. Then Deploy.
4. Web addresses: `routes` in wrangler.jsonc attaches sodaliscollective.com and www.sodaliscollective.com on each deploy (the dashboard "Add Domain" box could not find the zone for www).

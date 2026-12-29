# Sodalis Collective

- **Both apps, every time (Lewis, 29 Dec 2026):** any change to what members see goes into the web app (`app/`) and the iPhone app (`mobile/`) in the same PR. The only allowed difference is Apple's rule: no Sodalis+ prices, upgrade links or locked teasers in the iPhone app.
- Rules and numbers live in `app/rules.json` (run `npm run rules` in `app/`). Brand words live in `app/brand.json`. The iPhone app shares `app/src/lib` as `@lib/*`.
- Copy: talk about what members can do. Never write "never dating", "not dating", "Friendship, never dating" or "No one to go with". Say the friendship line once, on the join screen. Keep hints to one line or less.
- Format ts/tsx with `prettier --print-width 200 --no-semi --single-quote` on the files you changed only. CSS is hand-formatted.

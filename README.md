# Sodalis Collective

Travelling friend discovery: find ID-checked adults going where and when you are, and plan trips together. Friendship only.

| Folder | What it is |
|---|---|
| `app/` | The members web app (React + Supabase). Deploys to Cloudflare Pages from `main`. See `app/README.md`. |
| `website/` | The public website (one page + waiting list) for sodaliscollective.com. See `website/README.md`. |
| `supabase/` | Database changes, tests and seed data. |
| `docs/` | Product spec and notes. |

The old marketing website (plain HTML pages) was removed on 30 Nov 2026. It is still in the git history: restore it with `git checkout 09c44a6 -- index.html about.html ...` if it's ever needed.

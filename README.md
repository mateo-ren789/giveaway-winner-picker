# Giveaway Winner Picker

Paste Instagram or TikTok post links. The app loads every comment with the commenters' profile photos, applies your giveaway rules, and draws a winner plus backups with a live, full screen draw.

## How it works

```
Your browser (index.html)
   │  1. POST /api/start      → starts one Apify scraper run per link
   │  2. GET  /api/status     → polls until each run is done (shows live counts)
   │  3. GET  /api/comments   → downloads the comments (username, text, photo link)
   │  4. GET  /api/avatar     → shows profile photos (Instagram and TikTok block hotlinking, so the server passes them through)
   ▼
Vercel serverless functions (api/*.js)  ──►  Apify (Instagram Comments Scraper, TikTok Comments Scraper)
```

* No database. Nothing is stored on the server.
* Comment loading runs on Apify, so a post with thousands of comments doesn't hit Vercel's time limits.
* Paste the post links and the page finds who posted each one (with their photo) and leaves that account out of the draw automatically.
* Instagram and TikTok links can be mixed in the same giveaway.

## Files

| File | What it does |
|---|---|
| `index.html` | The whole picker: links, rules, participants, full screen draw |
| `api/_lib.js` | Shared helpers: Apify calls, access code check, field mapping |
| `api/start.js` | Starts the scraper runs |
| `api/status.js` | Reports progress of each run |
| `api/comments.js` | Returns the comments of a finished run |
| `api/owner.js` | Finds who posted each link, with their profile photo |
| `api/avatar.js` | Passes profile photos through (only Instagram and TikTok photo servers allowed) |
| `package.json` | No dependencies; Node 20 or newer |

## Environment variables (Vercel → Project → Settings → Environment Variables)

| Name | Required | Value |
|---|---|---|
| `APIFY_TOKEN` | yes | Apify → Settings → API & Integrations → Personal API token |
| `MAX_COMMENTS` | no | Cap per post, default 5000 |
| `IG_ACTOR` | no | Default `apify~instagram-comment-scraper` |
| `TT_ACTOR` | no | Default `clockworks~tiktok-comments-scraper` |

Never paste these values into a chat or commit them to GitHub.

## Deploy

1. Push this folder to a GitHub repo (`giveaway-winner-picker`).
2. Vercel → Add New → Project → Import the repo. Framework preset: **Other**. No build command, no output directory.
3. Add the environment variables above, then Deploy.
4. Open the Vercel link, paste your links, press **Load comments**.

Every push to the main branch redeploys automatically.

## Costs

* Apify: pay per result (roughly $1 to $2 per 1,000 comments at the time of writing; check the actor pages). The free monthly credit covers small tests.
* Vercel: Hobby is free for personal, non commercial use; business use should be on Pro.

## Notes

* Uses third party scrapers, which is how "no login" giveaway apps work. It is not Instagram's or TikTok's official API, and either platform can change things that break a scraper for a while. If that happens, swap `IG_ACTOR` or `TT_ACTOR` for another actor and adjust `normalize()` in `api/_lib.js` if the field names differ.
* Profile photo links from Instagram expire after a few days. Load comments on the day of the draw.
* "Check story share for winners" is a rule you can turn on. It adds a button on each winner that opens your Instagram chat with them, plus ✓ and ✕ to mark if they shared.

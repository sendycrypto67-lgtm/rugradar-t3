# Traction and visibility plan: RugRadar T3, until 24 Dec 2026

Judging is 80 percent traction and 20 percent visibility, so
the plan below is built around one idea: the tool must be
free, one click to try, and every try must be countable.
No numbers in this file are invented. Where a number is a
target, it says target. Where a score is shown, it was
checked live first.

Deadline: 24 Dec 2026, 22:59 WIB. That leaves about 26 days
from 28 Nov 2026. The plan is split into three phases:
get the public dashboard reachable, get real users checking
real tokens, then keep the proof tidy for the judges.

## What traction means here

The judges measure traction by T3 credits consumed across
unique DIDs, plus a submitted user dashboard, analytics, or
other proof. That gives us three countable things, in order
of weight:

1. TEE checks across unique DIDs, once the TEE is live.
   This does not exist yet. It is the single most important
   blocker, and it is outside this file.
2. Dashboard checks, counted in `data/checks.jsonl` and
   shown at `GET /api/leaderboard`: total checks, unique
   users, top tokens. Unique users are a hash of IP plus
   user agent, truncated SHA-256. Raw IPs are never stored.
3. GitHub repo activity and X posts with real score cards,
   as supporting proof, not as a replacement for 1 and 2.

Do not report a traction number that was not measured by
one of those three. Do not seed the leaderboard with fake
checks. The board was reset to zero on 28 Nov 2026 so real
users start from a clean count.

## Hosting finding: can the dashboard be static?

Checked live on 28 Nov 2026 at 19:48 WIB, with an Origin
header for `https://sendycrypto67-lgtm.github.io`:

- GoPlus, `https://api.gopluslabs.io/api/v1/token_security/56`:
  OPTIONS answers `Access-Control-Allow-Origin` with the
  requesting origin echoed back, `Access-Control-Allow-Methods:
  GET`, `Access-Control-Allow-Credentials: true`. A GET with
  the same Origin header answers the same way, with code 1
  and the CAKE result present. A browser fetch from GitHub
  Pages should work.
- DexScreener, `https://api.dexscreener.com/tokens/v1/bsc/...`:
  OPTIONS answers `access-control-allow-origin: *` and
  methods GET, HEAD, PUT, PATCH, POST, DELETE. A GET answers
  `access-control-allow-origin: *`, with 1 pair, DEX
  pancakeswap. A browser fetch from any origin should work.

Finding: yes, the public score card can run as a static
site on GitHub Pages. The browser can fetch GoPlus and
DexScreener directly, with no API key and no server in
the middle. `src/scorer.js` is pure, and `src/goplus.js`
uses only `fetch`, so both can be reused in the browser
as ES modules with little change.

Finding, second part: a static site is not a full
replacement for the Node server. Three things still need
a server:

- The leaderboard. A static site has no backend, so it
  cannot count total checks or unique users across
  visitors. Local storage is per browser only and does
  not aggregate. A static board can only show recent
  checks in this browser.
- The TEE check. It needs a signed session from a server
  and a key that must never be in a browser. It cannot
  run from static pages.
- The health endpoint that tells the dashboard whether
  the TEE is active.

Recommendation: use GitHub Pages as the traction front
door for the score card, and keep the Node server as the
source of truth for the leaderboard and the TEE once a
server is available again. Do not build a new hosting
setup in this task. The static version has not been built
yet, and the Pages URL
`https://sendycrypto67-lgtm.github.io/rugradar-t3/` is
not live yet, so do not share it until it is.

One gap to fix before sharing dashboard links widely:
`public/index.html` has no deep link support. A shared
link today goes to the homepage and the visitor still
has to paste the address. Add `?chain=bsc&address=0x...`
support later, so one click opens the score card for
that token. Do not claim deep links work until they do.

## X posts: 3 drafts, no mass spam

Account: @SendyCrypto. That account is safe and verified.
Do not use @houtenz7, it has been suspended since 10 Oct
2026 for inauthentic behaviour. Post sparingly, one token
per post, with a real score card and a link to try it.
No daily spam missions, no mass posting. If a post gets
no engagement, do not repost the same token.

Draft 1, CAKE, ready to post, numbers checked live on
28 Nov 2026 at 19:48 WIB:

```text
Checked CAKE on BSC before buying.

Verdict: WATCH OUT, trust 75/100, grade B.
Reason: mintable, the owner can mint more tokens.
Price $1.54, liquidity $746k, 24h volume $652k, Pancakeswap.

Free check, no signup, no wallet:
https://github.com/sendycrypto67-lgtm/rugradar-t3
```

Draft 2, template for a token that is trending that day.
Do not post this with a token name filled in until the
token has been checked live and the numbers below are
the real numbers from that check:

```text
Checked [TOKEN] on [CHAIN] before buying.

Verdict: [AMAN / WASPADA / BAHAYA], trust [0-100]/100, grade [A-D].
Reason: [one line, from the score card].
Price $[price], liquidity $[liquidity], 24h volume $[volume], [DEX].

Free check, no signup, no wallet:
[dashboard link, once the public URL is live]
```

Draft 3, reply format, for when someone asks in a reply
to check a token for them. Check it first, then reply
with the real result, never with a guessed score:

```text
Checked [TOKEN] on [CHAIN]: [AMAN / WASPADA / BAHAYA], trust [0-100]/100, grade [A-D].
[One line reason, or "No risky findings."]
Try it yourself: [dashboard link, once the public URL is live]
```

Rules for all three drafts:

- One token, one real check, one link. No thread of
  five tokens, no list of ten scores.
- Never write "safe" for a token that is WASPADA or
  BAHAYA, and never write "guaranteed safe" for any token.
  The report is a baseline, not financial advice.
- If GoPlus does not know a token, say the data is not
  available, do not post a score for it.
- Keep the repo link until the public dashboard URL is
  live, then switch the link to the dashboard.

## Telegram bot: second channel, blocked for now

The RugRadar Telegram bot, @RugRadarHQbot, is the second
traction channel. Same scoring, English and Bahasa
Indonesia, 10 checks per user per day, with a photo
report showing the token logo and the market section.

Status: down. The old Altare VPS was deleted on 28 Nov
2026, and SSH to the new server `topnod-test-2` is still
reset by the proxy. The code is in
`~/workspace/token-check-bot/`, and it does not need to
change for the TEE submission, because the web dashboard
is the submitted product.

When SSH works again:

1. Redeploy the bot from the local code, run its tests,
   and check one live token.
2. Add one line to the bot report pointing to the public
   dashboard, so bot users become dashboard users and
   their checks count in the same leaderboard.
3. Do not change the bot's rate limit or language flow
   for this competition. The bot is a channel, not a new
   product.

## Timeline to 24 Dec 2026

- 28 Nov to 30 Nov: TEE live in Freebuff, contract
  registered, `tee_active: true` verified, demo video
  recorded. Submit the draft in SUBMISSION.md to DoraHacks
  as soon as the video link exists, do not wait for
  traction to be large first.
- 1 Dec to 7 Dec: public dashboard reachable, either on
  GitHub Pages for the score card or on the Node server.
  Post draft 1 (CAKE) and one trending token check per
  week at most. Fix deep links.
- 8 Dec to 14 Dec: redeploy the Telegram bot if SSH
  works, link bot checks to the dashboard, collect the
  first leaderboard screenshot.
- 15 Dec to 24 Dec: no new features. Keep posting one
  real check per week at most, keep the leaderboard tidy,
  and update the submission with the final traction
  numbers before the deadline at 22:59 WIB on 24 Dec.

## Proof pack for the judges

Collect these in one folder before submitting, and
update them once before the deadline:

- `GET /api/leaderboard` output, saved as JSON, with
  the date in the filename.
- `GET /api/health` output showing `tee_active: true`,
  once the TEE is live. Do not include a health output
  showing `false` as proof that it is live.
- A screenshot of the CAKE score card on the public
  dashboard.
- The TEE contract ID, tenant DID, org DID, and agent
  DID. All four are safe to share. No keys, ever.
- Links to the X posts that were actually posted, with
  their real engagement. Do not include drafts as proof.
- GitHub repo link, commit history, and the demo video
  link.

## What is not in this plan

- No paid ads, no airdrop for checks, no bot followers,
  no mass posting. The competition is not open to bounty
  hunters or to projects that spam with AI, and fake
  traction would hurt the submission more than a small
  honest number would.
- No new product features before the deadline. The
  dashboard, the scorer, and the TEE contract are the
  product. Traction comes from people using them, not
  from adding a new page.

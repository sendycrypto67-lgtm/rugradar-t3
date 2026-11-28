# Video script: RugRadar T3 demo, 2 minutes, 6 slides

Target length: 2 minutes, about 120 seconds, about 20 seconds
per slide. Narration in simple English, because the judges and
the Terminal 3 team read English. On screen text is also in
English. The demo token is CAKE on BSC throughout, because its
check is already verified live.

Honesty rule for this video: do not fake the TEE. Until the TEE
check is live and `GET /api/health` answers `tee_active: true`,
say on screen and in narration that the score is calculated
locally with the same rules as the TEE contract, and that the
TEE check is the next step. Once the TEE is live, re-record
slides 4 and 5 with the real TEE output, and remove the
"local scorer" label from those slides.

Recording setup: screen record the local dashboard at
http://localhost:3000 and a terminal, 1920x1080 if possible.
Record the narration after the screen recording, in a quiet
room, one take per slide. No background music. No face cam
is needed. Keep the cursor still except when typing or
clicking.

## Slide 1, 0:00 to 0:20, The problem

On screen: title "RugRadar T3", subtitle "Check any token
before you buy it", and a screenshot of a token chart with
the words "honeypot, high tax, mintable" crossed out.

Narration: "Before you buy a token, you want one clear
answer. Is it safe, risky, or dangerous? Most tools give you
a wall of raw flags, or they ask for a wallet and a signup.
And your own buying rule, like never buy if the top holder
owns more than ten percent, has nowhere private to live."

## Slide 2, 0:20 to 0:40, The public check

On screen: live recording of the dashboard. Type BSC, paste
`0x0e09fabb73bd3ade0a17ecc321fd13a19e81ce82`, click Check
token. The score card appears.

Narration: "RugRadar T3 is free, with no signup and no
wallet. Paste a contract address, pick a chain, and you get
a score card. Security data comes live from GoPlus, market
data comes live from DexScreener."

## Slide 3, 0:40 to 1:00, The CAKE score card

On screen: the CAKE score card, frozen, with the verdict
and the market lines highlighted one by one.

Narration: "Here is CAKE on BSC. Verdict: Watch out. Trust
75 out of 100, grade B, risk 25. The reason is mintable, the
owner can mint more tokens. Price 1 dollar 54, liquidity
about 746 thousand dollars, volume in 24 hours about 652
thousand dollars, on Pancakeswap. One card, one clear
answer."

Note: re-check the numbers on the day of recording. The
numbers above are from 28 Nov 2026 at 19:48 WIB. If the
price or liquidity has moved, use the live numbers on
screen and change the narration to match them. Do not read
old numbers over new screenshots.

## Slide 4, 1:00 to 1:20, The private policy in the TEE

On screen: terminal showing `tee-contract/examples/policy.json`,
then a simple diagram: user policy goes into a sealed box
labelled TEE, the agent asks a question, the box answers
only yes or no.

Narration: "Now the private part. You can store your own
risk policy, for example buy tax at most ten percent, top
holder at most ten percent, reject honeypots, liquidity at
least one thousand dollars. That policy is sealed inside a
Terminal 3 TEE contract. The agent that asks, is this token
OK to buy under my policy, only ever gets back yes or no,
a score band, and a verdict. It never sees your policy."

On screen label, until the TEE is live: "Policy sealed by
design. Live TEE check in progress." After the TEE is live,
replace that label with the real check output from
`node src/t3/run-check.mjs bsc 0x0e09fabb73bd3ade0a17ecc321fd13a19e81ce82`
and read the real `acceptable` result in the narration.

## Slide 5, 1:20 to 1:40, Dashboard and leaderboard

On screen: live recording of the leaderboard section and
`GET /api/leaderboard` in the terminal, showing total
checks, unique users, and top tokens.

Narration: "Every check is counted, so traction is real
data, not a claim. The leaderboard shows total checks,
unique users, and the most checked tokens. That is the
evidence we submit to the judges, along with the T3
credits used across unique DIDs once the TEE check is
live."

Note: if the leaderboard is still at zero on recording day,
say so plainly: "The public board starts at zero today,
and every check you see here adds to it." Do not seed the
board with fake checks.

## Slide 6, 1:40 to 2:00, Closing

On screen: repo link
https://github.com/sendycrypto67-lgtm/rugradar-t3, the
dashboard, and the words "Free. No signup. No wallet."

Narration: "RugRadar T3. Free token trust scores, with
your private risk policy sealed in a Terminal 3 enclave.
Try it, check a token before you buy, and find the code
at github.com/sendycrypto67-lgtm/rugradar-t3. Thank you."

## Shots to record, checklist

Recordable now, from the local dashboard and terminal:

- [ ] Slide 1 title card, static, 5 seconds of clean footage
- [ ] Slide 2 live dashboard check for CAKE on BSC, full
  flow from paste to score card
- [ ] Slide 3 frozen CAKE score card, with verdict, trust,
  grade, price, liquidity, volume, DEX visible
- [ ] Slide 4 `tee-contract/examples/policy.json` in the
  terminal, plus the sealed box diagram (draw it as a
  simple slide, do not animate it in code)
- [ ] Slide 5 leaderboard section and `GET /api/leaderboard`
  output in the terminal
- [ ] Slide 6 closing card with the repo link
- [ ] Narration, one take per slide, simple English

Not recordable until the TEE is live, do not fake these:

- [ ] `GET /api/health` answering `tee_active: true`
- [ ] `node src/t3/run-check.mjs bsc 0x0e09fabb73bd3ade0a17ecc321fd13a19e81ce82`
  printing a real TEE `acceptable` result that matches the
  local WASPADA 75 grade B score
- [ ] Dashboard score card showing "TEE check: active"
  instead of "not_active"
- [ ] Contract ID on screen, once it is registered. The
  contract ID is safe to show. The API key is never shown.

## After recording

- [ ] Watch the full video once, check that every number
  read in the narration matches the number on screen.
- [ ] Check that no API key, private key, or `.env` content
  appears in any frame, including terminal history.
- [ ] Upload the video, get its link, and put the link in
  SUBMISSION.md before submitting to DoraHacks.
- [ ] Keep the video to about 2 minutes. If it runs over
  2 minutes 30 seconds, cut narration, do not speed up the
  footage.

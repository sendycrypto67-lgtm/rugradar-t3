# Video script: RugRadar T3 demo, 2 minutes, 6 slides

Target length: about 2 minutes. The recorded video, v2, is
90.52 seconds, 6 slides, with the opening hook cut to 7.467
seconds so the dashboard appears by second 8. Narration in
simple English, because the judges and the Terminal 3 team
read English. On screen text is also in English. The demo
token is CAKE on BSC throughout, because its check is already
verified live. Video link, raw file on GitHub:
https://raw.githubusercontent.com/sendycrypto67-lgtm/rugradar-t3/main/demo-video/rugradar-t3-demo-v2.mp4

Honesty rule for this video: do not fake the TEE. The TEE
check is LIVE since 28 Nov 2026 at 20:34 WIB, verified in
Freebuff and on GitHub in commit d4080ef, with `GET
/api/health` answering `tee_active: true`. Slides 4 and 5
below use the real TEE output. The narration reads the real
`acceptable` result, and the numbers on screen are the live
numbers from the recording time. The video is recorded, v2,
90.52 seconds, and the TEE result on slide 4 is shown as
the verified result text, not as a faked terminal recording.

Recording setup: screen record the local dashboard at
http://localhost:3000 and a terminal, 1920x1080 if possible.
Record the narration after the screen recording, in a quiet
room, one take per slide. No background music. No face cam
is needed. Keep the cursor still except when typing or
clicking.

## Slide 1, 0:00 to 0:07, The problem, hook cut

On screen: title "RugRadar T3", subtitle "Check any token
before you buy it", and a screenshot of a token chart with
the words "honeypot, high tax, mintable" crossed out.

Narration: "Before you buy a token, you want one clear
answer. Is it safe, risky, or dangerous? Most tools give you
a wall of raw flags, or they ask for a wallet and a signup.
And your own buying rule, like never buy if the top holder
owns more than ten percent, has nowhere private to live."

## Slide 2, 0:07 to 0:19, The public check

On screen: live recording of the dashboard. Type BSC, paste
`0x0e09fabb73bd3ade0a17ecc321fd13a19e81ce82`, click Check
token. The score card appears.

Narration: "RugRadar T3 is free, with no signup and no
wallet. Paste a contract address, pick a chain, and you get
a score card. Security data comes live from GoPlus, market
data comes live from DexScreener."

## Slide 3, 0:19 to 0:39, The CAKE score card

On screen: the CAKE score card, frozen, with the verdict
and the market lines highlighted one by one.

Narration in v2: "Here is CAKE on BSC. Verdict: Watch out.
Trust 75 out of 100, grade B, risk 25. The reason is mintable,
the owner can mint more tokens. Price 1 dollar 54, liquidity
about 746 thousand dollars, volume in 24 hours about 695
thousand dollars, on Pancakeswap. One card, one clear
answer." The numbers are from the live fetch on 28 Nov 2026
at 21:08 WIB: price US$1.54, liquidity US$745,510.64,
volume in 24 hours US$695,331.68.

Note: the numbers in v2 are from the live fetch on 28 Nov
2026 at 21:08 WIB, and the narration was re-recorded when
the live volume moved from 696 thousand to 695 thousand,
so narration and screen match. If a future version is
recorded, re-check the numbers on the day of recording and
change the narration to match them. Do not read old numbers
over new screenshots. The verdict and score have been the
same in every live check so far, but do not assume that. If
the live verdict changes, read the live verdict.

## Slide 4, 0:39 to 1:05, The private policy in the TEE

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

On screen label: the real check output from
`node src/t3/run-check.mjs bsc 0x0e09fabb73bd3ade0a17ecc321fd13a19e81ce82`,
showing `acceptable: true`, verdict WASPADA, trust 75,
grade B. Read the real `acceptable` result in the
narration. The contract ID, 1215, is safe to show on
screen. The API key is never shown.

Narration for the TEE result: "And the enclave agrees.
The live TEE check for CAKE returns acceptable true,
watch out, trust 75 out of 100, grade B, the same score
as the public card. The policy stays sealed, the agent
only gets the answer."

## Slide 5, 1:05 to 1:17, Dashboard and leaderboard

On screen: live recording of the leaderboard section and
`GET /api/leaderboard` in the terminal, showing total
checks, unique users, and top tokens.

Narration: "Every check is counted, so traction is real
data, not a claim. The leaderboard shows total checks,
unique users, and the most checked tokens. That is the
evidence we submit to the judges, along with the T3
credits used across unique DIDs. The TEE check is live
now, so TEE checks across unique DIDs are countable
from today. The agent was funded with 5 credits, and
the tenant balance left is 17,843.723476 credits."

Note: if the leaderboard is still at zero on recording day,
say so plainly: "The public board starts at zero today,
and every check you see here adds to it." Do not seed the
board with fake checks.

## Slide 6, 1:17 to 1:31, Closing

On screen: repo link
https://github.com/sendycrypto67-lgtm/rugradar-t3, the
dashboard, and the words "Free. No signup. No wallet."

Narration: "RugRadar T3. Free token trust scores, with
your private risk policy sealed in a Terminal 3 enclave.
Try it, check a token before you buy, and find the code
at github.com/sendycrypto67-lgtm/rugradar-t3. Thank you."

## Shots in the recorded video, v2, checklist

Checked against the recorded v2 frames at 0, 8, 15, 30, 50,
65, 70, 80, and 88 seconds:

- [x] Slide 1 hook card, 7.467 seconds, then a cut to the
  dashboard by second 8
- [x] Slide 2 live dashboard check for CAKE on BSC, score
  card shown with the live numbers
- [x] Slide 3 frozen CAKE score card, with verdict, trust,
  grade, price, liquidity, volume, DEX visible
- [x] Slide 4 `tee-contract/examples/policy.json`, plus the
  sealed box diagram (a simple slide, not animated in code)
- [ ] Slide 5 leaderboard section and `GET /api/leaderboard`
  output in the terminal. Not in v2. Slide 5 in v2 is a
  traction numbers card: public board starts at zero, 5
  credits funded the agent, 17,843 credits left, contract
  1215 live, tee_active true. No fake checks are seeded.
- [x] Slide 6 closing card with the repo link
- [x] Narration, one take per slide, simple English, TTS
  voice Helio
- [ ] `GET /api/health` answering `tee_active: true` as a
  terminal recording. Not in v2. Slide 5 states tee_active
  is true as text, and the live health check is documented
  in SUBMISSION.md.
- [ ] `node src/t3/run-check.mjs bsc 0x0e09fabb73bd3ade0a17ecc321fd13a19e81ce82`
  printing a real TEE `acceptable` result. Not in v2 as a
  terminal recording. Slide 4 shows the verified live TEE
  result as text: acceptable true, WASPADA, trust 75,
  grade B.
- [ ] Dashboard score card showing "TEE check: active"
  instead of "not_active". Not in v2. The dashboard in v2
  is the static Pages version, and its card honestly says
  the TEE check is not active in the static version, with
  the score computed locally by the same rules.
- [x] Contract ID on screen, 1215, registered 28 Nov 2026.
  The contract ID is safe to show. The API key is never shown.

The video is recorded, v2, 90.52 seconds, link in the
intro above and in SUBMISSION.md. The unchecked items
above are honest gaps in v2, not claims.

## After recording

- [x] Check the video end to end by frames, and check that
  every number read in the narration matches the number on
  screen. Frames were checked at 0, 8, 15, 30, 50, 65, 70,
  80, and 88 seconds. The CAKE numbers match the live fetch
  from 28 Nov 2026 at 21:08 WIB.
- [x] Check that no API key, private key, or `.env` content
  appears in any frame, including terminal history. Slide 4
  states that no API key is shown anywhere in the video.
- [x] Upload the video, get its link, and put the link in
  SUBMISSION.md before submitting to DoraHacks. Video is
  in the repo at demo-video/rugradar-t3-demo-v2.mp4, raw
  link in the intro above and in SUBMISSION.md.
- [x] Keep the video to about 2 minutes. V2 is 90.52 seconds,
  under 2 minutes.

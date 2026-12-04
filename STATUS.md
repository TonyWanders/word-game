# Wandering Word — build status

## What was built

**Wandering Word — the word that won't sit still**, a browser word game for
the make.fun bounty "Build a Word Game People Want to Play"
(u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01).

The twist: a Wordle-style guessing game where the hidden five-letter word
**wanders** after every wrong guess — it changes one letter to a word-ladder
neighbour (differing in exactly one position), and the game tells the player
exactly which position moved, in a shift banner and with a pulsing outline
on that tile in the guess history. The player chases a moving target.

- 8 guesses, 2 FREEZE tokens per game (press F or tap FREEZE) to stop the
  next wander; if the word has no neighbour it holds still and says so.
- Wordle-style feedback: green / amber / grey with standard duplicate-letter
  handling, plus a shift note on every past guess.
- 767 hand-typed common five-letter words in `game/src/words.js`, with dense
  ladder clusters so the word almost always has somewhere to wander to.
  Neighbour map built at load (`game/src/neighbours.js`); targets are drawn
  only from words with 2+ neighbours.
- Daily mode (seeded by the date) + Random mode, deterministic from the seed
  (mulberry32). Score on a win: 100 + 10 per guess left + 20 per freeze left.
- Screens: title/how-to (rules, controls, the twist), play (grid, on-screen
  keyboard, freeze button, guesses left, shift banner), end (win/lose, final
  word, score breakdown, play again).
- Synthesised WebAudio bleeps (guess/shift/freeze/win/lose), no audio files.
  System fonts only. No network at play time: every script and style is a
  file under `game/`, no http(s) references anywhere in `game/`.
- Source split by job: `game/src/words.js`, `neighbours.js`, `random.js`,
  `game.js` (pure rules, no DOM), `render.js`, `input.js`, `sound.js`,
  `shots.js`, `main.js`; `game/style.css`; `game/index.html`.
- `main.ts` (Node 22, stdlib only) copies `game/` + `screenshots/` to
  `/output` and writes `dossier.json` with the vendored
  `vendor/makefun-game.ts` (copied unchanged from the kit starter).
  `serve.ts` is the starter's tiny static server. `shots.json` stages the
  three deterministic screenshot scenes.

## How to play

`node serve.ts`, open http://localhost:8080. Type letters, Enter to guess,
Backspace to delete, F to freeze. Mouse/touch works through the on-screen
keyboard. Daily word is the default; Random word is one tap away.

## Local commit

Game commit: `81be76d66f0c17aa34cd18e8001f9b622bf094cf` (all entry files).
This STATUS.md hash line was added in a follow-up commit; the final HEAD
hash is reported to the parent alongside this file.

## Kit check results

`node cli/makefun.mjs check --kit <kit> --repo <repo> --worktree`
(without transcripts — bundling is the parent's job):

- **4 passed, 1 failed, 14 skipped, 5 checked at submission.**
- Passed: competition_open, snapshot (22 files, 350,968 bytes), license_osi
  (MIT), entrypoint (main.ts, node22).
- Failed (expected): transcripts_present — no transcripts were uploaded.
  Every other transcript check skipped for the same reason.
- Checked at submission (site-side): repo_public, repo_owner, repo_created_after_open,
  commit_in_repo, duplicate_snapshot — these pass when the parent creates
  TonyWanders/word-game (after the 2026-12-02T19:40:12Z opening), pushes,
  and submits with the bundle. `.makefun/owner.json` holds wallet
  6LLqaEXymQNDJz3WonT8mKsC4zpp4GHuz7ra2tRrr62E.

## Test evidence

- Node logic tests, `tests/test-game.mjs`: **34 passed, 0 failed.**
  Covers word-list hygiene (767 words, all 5 lowercase letters, no dupes),
  neighbour map correctness (every neighbour differs in exactly one position,
  map is symmetric, every start word has 2+ neighbours), colour scoring
  including duplicate letters, shift always landing on a valid neighbour at
  the named position (200 seeds), freeze preventing the shift and spending a
  token, freeze with no tokens refused, win path + score formula, lose path
  after 8 wrong guesses, determinism (same seed = same word path; daily seed
  stable per date), invalid guesses rejected without costing a turn, RNG
  repeatability.
- Browser renders: served with `node serve.ts` (port 8901) and loaded in
  headless Chromium (cached Playwright build chromium-1248) at
  `?shot=start&seed=1`, `?shot=play&seed=1`, `?shot=end&seed=1`, plus a
  plain load with no query string. **No console errors on any load**, no
  network requests beyond localhost (grep confirms no `http` in `game/`).
- Screenshots read back visually and confirmed readable: title screen shows
  the twist, rules, controls and both mode buttons; play screen shows three
  coloured guess rows, the "The word shifted! Position 3 changed." banner,
  the half-typed STO row, freeze button, and the full on-screen keyboard;
  end screen shows "You caught it!", the final word STICK, and the score
  breakdown totalling 180.
- Screenshots (1280x800, JPEG): `1-start.jpg` 102,260 bytes,
  `2-play.jpg` 71,042 bytes, `3-end.jpg` 52,552 bytes — each under 256 KiB.
- `main.ts` run: `MAKEFUN_OUTPUT_DIR=/tmp/out-test node main.ts` exited 0,
  wrote `dossier.json` (350,173 bytes, under the 1.5 MiB cap) with no refusals.

## Sealed-recording note

A sealed `makefun record` session was attempted first and the site refused it
(HTTP 400: the competition "does not take recorded transcripts: its entries
upload their transcripts (a bundle or loose files)"). This is a **bundle**
competition, not a strict-transcripts one. Everything here was built in this
subagent session, which started after the competition opened
(2026-12-02T19:40:12Z), so thinking_in_window is fine. The parent bundles
this session's files with `--muse-usage` at submit time. No submission, no
GitHub repo, and no push were made from this session.

## Assumptions / blockers

- The parent will create the GitHub repo as **TonyWanders/word-game**
  (README badges and this note assume that owner/repo).
- No blockers. Build only — submission is a separate step done by the parent.

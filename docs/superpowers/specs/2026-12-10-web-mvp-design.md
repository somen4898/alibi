# Web MVP: design

Status: **approved 2026-12-10** (user delegated decisions; Opus-reviewed). **`docs/decisions.md` → "Opus review" section overrides anything below where they conflict.**
Context:
- `docs/vision.md`: why, goals and anti-goals.
- `docs/superpowers/specs/2026-12-09-case-engine-design.md`: the engine, already built.
- `docs/superpowers/specs/2026-12-10-whelk-bay-setting-design.md`: setting, words, cast and mascot, written in parallel.
- `docs/research/05-frontend-stack.md`: stack research.

## What this is

The first playable version of the game, as a website. A player opens it on their phone, plays today's Whelk Bay case, shares a spoiler-free result, and comes back tomorrow. There's **no backend**: the engine runs in the browser, and the cases are static files.

It's for us and a first wave of testers, then the "100 strangers finish a case" launch goal in the vision. Accounts, cross-device streaks, ranking against other players and email reminders come in the Supabase phase, not here.

## Goals

1. Today's case is playable start to finish on a phone, one-handed, with no account.
2. Players understand the rules from the game itself. Clues highlight who they cover, and a blocked move explains why it isn't provable yet.
3. Hints come in three steps from the crab, and the after-solve replay shows the logic.
4. A share card that explains itself, and a streak kept on the device.
5. Accessibility from day one:
   - nothing is shown by colour alone
   - tap targets of 44px or more
   - fully playable by keyboard
   - honours "reduce motion"
   - a high-contrast option
6. Free to host, and free per player.

## Non-goals (this phase)

- **No backend, accounts, cross-device streaks or global stats.** That's the Supabase phase. Ranking against other players needs everyone's results, which a static site can't collect.
- **No retention measurement.** Without a backend we can't count how many players come back, so the vision's return-rate targets are measured from the Supabase phase on. This phase only gets visit counts, from Cloudflare Web Analytics (free, no cookies).
- **No archive, paid packs or ads.**
- **No animated (Rive) mascot.** the crab uses static SVG expressions. Rive is about 380 KB, so it waits until there's art worth it.
- **No push notifications,** which iPhones only allow for installed web apps.

## Anti-goals

- A tap that feels laggy. The engine check is about 30 ms at 6× slowdown, and the UI must not add to that.
- Anything that implies a guess was right or wrong before it's provable. A blocked move reveals nothing.
- A mascot that pops up uninvited.
- Losing someone's streak because of our own bug.

## Approaches considered (stack)

- **Vite + Svelte 5, a plain single-page app (picked).** It's the least code for one board and about four screens, and its templates read closest to HTML, which suits a Python developer. It compiles to a small bundle and has built-in accessibility warnings. A test build confirmed Vite imports the engine's `.ts` files as they are.
- **Vite + React.** It has the biggest ecosystem, but more ceremony and a bigger bundle for no gain here. The only strong reason to pick it would be wanting React on your CV.
- **Plain TypeScript with lit-html.** The smallest option, but we'd hand-build state, focus handling and screens ourselves.

(Astro was rejected: there are no content pages to justify it.)

**Hosting:** Cloudflare's static hosting, deployed by GitHub Actions.
- Its docs say requests for static files are free and unlimited.
- Deploying from Actions works with our private repo whatever Cloudflare's own git integration supports.
- GitHub Pages needs a public repo on the free plan.
- Vercel's free plan is for personal or non-commercial use only.

## How it's built

### Repo layout
- `web/`: the Vite + Svelte app.
- It imports the engine through its public entry point (below).
- It has its own `package.json`. Vitest is used for logic and component tests, and Playwright for end-to-end tests against the built site.
- The type-check covers both `web` and `engine`.

### Engine prerequisites (first task)
The final engine review deferred one item to this phase:
- **`compileCase(c: CaseFile, map: MapDef)`**, returning `{ roster, logic: Map<number, Compiled>, start: Knowledge }`, in `engine/src/case.ts`. `verifyCase` and the generator use it, which replaces the three inline copies.
- **`engine/src/index.ts`**, which exports the public API: `parseMap`, `compileCase`, `isProvable`, `counterexample`, `easiestStep`, `hint`, `replay`, `Status`, `Knowledge`, `CaseFile` and types.

The website imports only from this file.

The setting design lists further engine changes: display names for map groups and lines, the Whelk Bay words in clue text, the real cast, flavour lines that don't repeat, the new maps, and regenerated cases. Those belong to the setting plan, not this one. The website reads whatever words and maps the case and map files contain, so the two plans can run in either order.

### Daily cases
- **Release time:** midnight UK time. "Today" means the `Europe/London` date, computed with `Intl.DateTimeFormat`, so British Summer Time is handled. The UI says "new case at midnight UK time".
- **Files:** `/cases/<date>.json` and `/maps/<id>.json` are served as static files, and the site fetches today's case.
- **Future cases stay unpublished.** A scheduled GitHub Action rebuilds and deploys daily, a little before midnight UK, copying only cases dated today or earlier into the build. As a fallback, the client refuses to load a date later than its own "today". Future cases stay in the private repo. A determined player can still read today's answer from the case file; the engine design accepts that for a free daily game.
- **No case for today** (a missed deploy): a friendly "the crab's still setting up today's case" screen, plus yesterday's case if the player hasn't played it.

### Screens
1. **Today's case** (the main screen):
   - a header with the case number, weekday and difficulty, and the "new case" timer
   - the board
   - the clue panel
   - the crab's hint button
   - a counter of moves still to make
2. **Solved:**
   - the crab's reaction and rank
   - the share card, with a copy/share button
   - the streak
   - "Show me how" for the replay
   - the countdown to the next case
3. **How to play:**
   - opened on first visit and from a help button
   - an interactive mini case with about 6 people, hand-written and verified by the engine's `check` command
   - it teaches one idea per step
4. **Landing page** (`/about`, and the first screen for visitors arriving from a shared link who haven't played yet):
   - what the game is in one line
   - today's case number
   - a big "Play today's case" button
   - the crab

   It loads fast and gets a share image (Open Graph) so links preview well in group chats. Returning players skip it.
5. **Settings:** high contrast, reduce motion (it also follows the system setting), and "export / import my streak", a small safeguard against iPhone Safari's 7-day storage wipe.

### Board
- **Inline SVG,** scaled to the screen, drawn from the map's positions and links.
- **Each person is a focusable button** with a label like "Mabel, ice-cream seller, not yet marked".
- **Links are drawn,** so "neighbour" is visible.
- **Marked people** show a shape or icon plus a text label for honest or fiddler, never colour alone.
- **Tapping a clue** highlights its scope: the people it talks about light up on the board, and the clue's words are underlined in matching style.
- **Keyboard:** Tab or arrow keys move between people (arrows follow drawn links where possible), H marks honest, F marks fiddler, and ? asks for a hint.

### A move
1. The player picks a person, then "honest" or "fiddler". Both are big buttons in a small sheet next to the person.
2. The site asks the engine `isProvable(size, visibleClues, knowledge, pos, status)`.
3. **If provable:** the mark sticks, the person's clue is revealed with a short animation (or none under reduce motion), and the crab reacts subtly, at most once every few moves.
4. **If not provable:**
   - nothing is marked and nothing about right or wrong is revealed
   - the sheet says "Not proven yet", with "Why not?"
   - "Why not?" uses `counterexample` to show a concrete arrangement where everything visible still holds but that person is the other way. For example: "Every clue so far still works if Mabel is honest."
   - the share card counts these as **blocked moves**. They aren't called mistakes, because the move may have been correct.
5. **Undo isn't needed.** A provable mark can never be wrong.

### Hints (the crab)
- Three steps, using the engine's `hint`:
  1. "Have a look at these clues": the clues light up.
  2. "Somewhere in the ___": an area of the map.
  3. "It's ___, and here's why": the person, the status and the clues behind it.
- Each step needs a tap. the crab never offers a hint unasked.
- The share card records how many hints were used.

### After solving
- **Replay:** step through the engine's `replay` path, with each step's clues highlighted and one line in the crab's voice.
- **Share card,** plain text that works in any chat app. For example:
  ```
  Whelkwise #12 · Wed · Medium
  🦀 Rock Pooler · 6:41
  🟩🟩🟩🟨🟩🟩🟩🟩  (one square per mark; 🟨 = blocked attempts before it)
  💡 1 hint · 🔥 4-day streak
  <url>
  ```
  The exact squares and rank names come from the setting design. Every symbol must make sense without a legend. If a symbol needs explaining, cut it.

### Streaks and storage
- Saved in `localStorage` under a versioned key: results by case date, the current streak, and one free miss a month.
- The streak counts consecutive case dates solved, not 24-hour periods.
- A broken streak can be repaired once, by solving yesterday's case if it's still available.
- An in-progress case is saved after every mark, so reloading resumes it.

### Visual design (required process: `~/.claude/playbooks/ui.md`)
Every user-facing task in the plan follows the user's UI playbook, and each task names the skill and command it uses. The steps are:

1. **Context:** `impeccable` creates or loads `PRODUCT.md` and `DESIGN.md`. Its `init` runs as the first UI task.
2. **References:** `web-effects-library` does its research pass into `design-references.md`. `ui-ux-pro-max --design-system` covers product-type reasoning and anti-patterns for a daily puzzle game.
3. **Build, with one lead skill per page and never both on the same page:**
   - **The game screens** (case, solved, how-to-play, settings) are app UI, so `impeccable` leads, with `web-effects-library`.
   - **A small landing / "what is this?" page,** where shared links and first-time visitors from social media arrive, is a marketing surface. `taste-skill` (design-taste-frontend) leads it, including its browser gate.
   - `ui-ux-pro-max` supplies the UX and accessibility rules on every page. Where it disagrees on look, the lead skill and `DESIGN.md` win.
4. **Refine:** the matching `impeccable` command (layout, typeset, colorize, animate, harden). `emil-design-eng` covers interaction feel: press states, the mark sheet, clue reveal.
5. **Finish:** `impeccable polish`, `ui-ux-pro-max`'s pre-delivery checklist, and `impeccable audit`, since it ships.

**Motion:**
- The game screens are app UI, so they stay calm: small transitions for marking and revealing, nothing showy.
- For the landing page the playbook says to ask the user once, before building, between the lead skill's recommendation and a WebGL/3D moment. The plan puts that question at the start of the landing-page task.
- The seaside look (palette, type, the crab's art) comes from the setting design's visual brief.
- the crab's MVP art is hand-made SVG at 6–8 expressions. If commissioned art arrives later, it swaps in.

### Installable app (PWA)
- A manifest, icons, and an iPhone home-screen icon.
- A small hand-written service worker that caches the app shell and today's case, so it works offline once loaded.
- A gentle "add to home screen" tip on iPhone after the second solve, because that also protects the streak from Safari's storage wipe.

## Settled after review (my calls, open to change)

1. **The tutorial is a small free-play case with captions, not a scripted mode.**
   - This plan writes a 6-position tutorial map (`tutorial-6`) and a hand-made case, both verified with the engine's `check` command, using the setting's words and cast.
   - Captions are triggered by what the player does: first view ("tap a clue to see who it's about"), first clue tapped, first mark, first blocked move (pointing at "Why not?"), and first hint.
   - Nothing is locked or forced. The Playwright tests play this case.
2. **Release timing.** Midnight UK is 00:00 UTC in winter and 23:00 UTC in summer.
   - The daily deploy runs on two schedules, **23:02 and 00:02 UTC**. Each works out the UK date and publishes cases up to that date, so one run lands just after midnight UK all year round.
   - The workflow can also be run by hand.
   - For the first few minutes after midnight the "still setting up" screen is normal, so it's worded warmly.
   - No case is ever published early. The client's date check is a backup, not the real protection.
3. **Streak rules**, kept to three:
   - (a) A player can play **today's and yesterday's** cases. Yesterday's is the catch-up, and older cases aren't offered.
   - (b) The streak is the number of consecutive case dates with a solve, whenever it was solved.
   - (c) **One missing date per calendar month is forgiven automatically.**

   Hints and blocked moves never affect the streak. A late solve says "solved late" on its share card. There's no separate "repair" mechanic; the catch-up covers it.
4. **Timer.**
   - It measures active play time: it starts when the case board is first shown, pauses while the tab is hidden, and stops at solve.
   - It's saved with the game, so it carries across reloads.
   - Time spent on "how to play", settings or the replay isn't counted.
5. **Share-card counting.**
   - **Hints:** every hint step tapped counts as 1.
   - **Blocked moves:** every blocked attempt counts, including repeats.
   - **The grid:** one square per mark, in the order made. 🟩 means no blocked attempts since the previous mark; 🟨 means one or more.
   - Lines wrap at 10 squares.
   - High contrast swaps to 🟦/🟧, and the card text says which is which only in high-contrast mode.
6. **Case number** is days since a launch date (`LAUNCH_DATE`, a constant in `web/`, set to 2026-12-14 for now), plus 1, so the launch case is #1. Cases before launch show no number.
7. **The date changes while the app is open.** The app checks the UK date when the tab becomes visible again and once a minute while it's visible.
   - If the date has changed, a banner offers "Today's case is ready". It never takes away a case in progress. The earlier case can still be finished, and counts for its own date as the catch-up.
   - **Service worker:** the app shell is cache-first, with a versioned cache replaced on each deploy. `/cases/*` and `/maps/*` are network-first, with a cached fallback.
   - Offline after midnight, any cached case can still be played. If today's case was never cached, the app says so and offers yesterday's if it's available.

## Testing (TDD)

- **Logic modules** (today's date in UK time, the streak rules, share-card text, saved-game round-trip), tested with Vitest first. They include BST changeover dates and the month's free miss.
- **Components:** Svelte Testing Library for the move sheet, clue highlighting and the hint steps.
- **End to end:** Playwright against the built site on a phone-sized viewport. It plays the committed tutorial case fully by keyboard, and checks:
  - a blocked move shows "Why not?"
  - the share text matches
  - reloading mid-case resumes it
  - reduce motion is honoured
  - an accessibility scan with axe-core passes
- **Speed:** a Playwright check at 6× CPU slowdown that a tap on the case board responds within 100 ms.

## Running it (this phase: localhost only)

The user decided on 2026-12-10 that this phase is **localhost only**, with nothing deployed and nothing paid. The Cloudflare hosting, GitHub Actions deploy and daily publish schedule above are **deferred to a later phase**. Their decisions stay recorded here, but no task in this phase builds them.

- **`npm run dev`** in `web/` serves the app on localhost with the dev server. **`npm run preview`** serves the production build, and the Playwright tests run against that.
- **Cases** in local runs are served from the repo's `cases/` and maps from `engine/maps/`. A small Vite plugin or a copy step handles this.
- **A dev-only date override**, `?date=YYYY-MM-DD`, lets you open any committed case, for example to try the whole week today. It's compiled out of production builds. Without it, the app uses today's UK date, and if there's no case for that date it shows the friendly "still setting up" screen and offers the nearest past committed case in dev only.
- **No analytics** in this phase.
- **`README.md`** gets a "Play it locally" section.

## Left to the builder

- component structure inside `web/`
- the exact CSS approach
- the exact `localStorage` schema shape
- service worker details
- animation timings, within "calm"

## Open (decided elsewhere)

- **Game name:** a naming check is running. Settled: **Whelkwise**, set in Whelk Bay. The mascot is **Clem the crab**. Statuses are **Honest / Fiddler**, and a blocked move reads "**Not proven yet**". The setting design's section "Settled after review" has the details.
- **The setting's words, ranks and art:** these come from the setting design.

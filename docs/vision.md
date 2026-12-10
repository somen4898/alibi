# Alibi: what we aim to achieve

Working name. See "Open decisions": the name is already taken.
Written 2026-12-09. Evidence lives in `docs/research/` (01 inspirations, 02 competitive field, 03 retention, polish and mascot). Claims below cite those files as [01], [02] and [03].

## The one-liner

A free daily deduction puzzle in the browser. Each day there's one case, everyone gets the same puzzle, and every case can be solved by logic alone. It's played on a phone in about ten minutes. A detective character teaches you the rules and gives you hints that explain their reasoning.

## Why this, why now

- **Daily deduction puzzles are proven.** Clues by Sam reached 50,000+ daily players through word of mouth, with one developer and no ads [01 §1.1]. Murdle grew from a free daily website into 4M+ books and a TV deal [01 §2.1].
- **The format keeps people coming back.** LinkedIn's daily puzzles report 84–86% next-day return [03 §1].
- **The field is crowded with plain clones.** None of them combines a fair generated puzzle with clear teaching, character and polish [02 §3].
- **It costs almost nothing per player.** Puzzles are generated and checked ahead of time, and nothing calls an AI model during play. Free players cost close to nothing, so the free daily never has to pay for itself.

## What "better" means (the bet)

The research corrected the original idea of "much better UI". No one has shown that visual polish alone keeps players in daily puzzles [03 §2]. What players complain about is **comprehension**, not looks:

- **Confusing clue words.** In Clues by Sam, words like "neighbour" and "to the left" confuse players, and needing a long glossary is a warning sign [01 §3.2].
- **Unhelpful rejection.** When a move isn't yet provable, Clues by Sam just says "not enough evidence". Players read it as being stuck or forced to guess [01 §3.2].
- **No explanations.** Players ask to be shown *why* a move works. Fan sites now publish step-by-step solutions to fill the gap [01 §3.2].
- **Confusing share card.** Players misread Clues by Sam's share symbols [03 §4].
- **Murdle on mobile.** Its daily web version is weak on phones, by Clues by Sam's creator's own account [01 §3.3].

So "better" means, in priority order:

1. **Clear.** Every clue shows on the board what it covers: tapping a clue lights up the people it talks about. Words are replaced or backed by symbols wherever possible.
2. **Teaching.** The first puzzle is an interactive tutorial with a handful of suspects, introducing one idea per step.
3. **Explaining.** Hints come in steps: first "look here", then "this clue rules out X", and never the plain answer. If a move isn't provable yet, the game says *which kind* of evidence is missing instead of just refusing. After you solve the case, you can replay the logical path. The checker program already knows that path, so this costs nothing extra.
4. **Feel.** Polish goes where it helps understanding and satisfaction: instant feedback, a satisfying moment when a deduction clicks, a smooth one-handed phone layout with no scrolling. Not decoration for its own sake.
5. **Character.** A detective mascot is the hint system, like Murdle's Inspector Irratino [03 §3], and the face of the game's social media. It reacts to what you do. It never interrupts you and never makes you feel guilty about your streak (Clippy is the warning) [03 §3].

## The game (first version)

- **One case a day, the same for everyone,** released at a fixed time.
- **Difficulty rises through the week**, from an easy Monday to a hard Sunday. Easy weeks for newcomers are an option [01 §1.3].
- **Fairness guarantee:** every move you can make is provable from the clues, and every provable move is accepted. A checker program verifies each case before it's released, and has a proven solve path [01 §1.2, §1.5].
- **Original setting, cast, clue wording and look.** We copy game mechanics, which is legal, and never names, clue text, characters or visual layout, which are protected [02 §4]. We don't reuse Clues by Sam's grid of cards with emoji faces, and we don't use Murdle's noir portraits.
- **Clue text must read as written by a person.** Generated clues that all sound alike sank at least one clone: Room Escape Artist publicly declined to recommend Griductive [02 §1a]. The clue templates are hand-written and varied, and the generator only fills them in.
- **A spoiler-free share card** that explains itself, with no symbol that needs a legend. Roughly: case number, day and difficulty, one row of emoji, time, streak, and a link [03 §4].
- **Kind streaks:** a monthly free pass, a catch-up (yesterday's case can still be played), which is how a broken streak is repaired, and no guilt messages. A server outage never breaks anyone's streak [03 §1].
- **Accessibility from day one:**
  - Nothing is shown by colour alone.
  - A high-contrast palette, which the share card also uses.
  - Tap targets at least 44px.
  - Keyboard play.
  - Respect for the "reduce motion" setting.

## Goals

1. Launch a daily case that strangers come back to, measured by how many return the next day and a week later.
2. Get people to share: a meaningful share of finishers paste their result somewhere.
3. Run at close to zero cost per player, so growth never forces ads.
4. Build it test-first. The case generator and checker are the core, and they get the most tests.

## Non-goals (for the first version)

- No AI during play. AI could come later in a paid tier if it ever earns its cost.
- No native iPhone or Android app. A mobile-first website comes first.
- No accounts required to play. Signing up is optional, for streaks across devices and email reminders.
- No story campaign yet. A weekly setting and cast is a later layer [02 §3].
- No friend leagues yet. They come after the daily loop is proven.

## Anti-goals (failure even if it "works")

- A puzzle that needs a guess, or has two answers.
- Clue text that sounds machine-made.
- A mascot that nags, or streak mechanics that make people feel bad.
- Ads in the daily puzzle.
- Anything a reasonable person would call a copy of Clues by Sam or Murdle.

## How it makes money (later, in order)

Free daily with no ads, then a paid archive and puzzle packs, then possibly books or licensing once there's an audience. This is the order proven by Clues by Sam's packs ($1 pay-what-you-want or €5) and Murdle's books [02 §2c]. The free daily is never put behind a paywall. Puzzmo's hard paywall drew backlash [02 §1a].

## How we'll know it's working

The numbers below are our targets, not research findings:

- **Launch:** 100 strangers (not friends) finish a case in the first two weeks.
- **Retention:** next-day return above 40% for players who finished a case. LinkedIn's 80%+ benefits from players already being on its site, so it isn't a fair benchmark [03 §1].
- **Sharing:** at least 1 in 10 finishers shares their result.
- **A realistic first milestone:** about 1,500 daily players, roughly Gisnep's size, a small solo hit. Clues by Sam's 50,000 is the stretch goal.

## Constraints

- **Solo engineer.** Strong in Python, still learning web development.
- **Supabase** for the database, optional accounts and email reminders. Web push doesn't work on iPhone unless the site is added to the home screen, so email is the reminder channel [03 §1].
- **Free or near-free tools by default.** Anything with a per-use cost gets its price stated before we adopt it.
- **Test-first, verified at every step.**

## Risks

| Risk | Mitigation |
|---|---|
| The name "Alibi" collides with four live games and a registered US trademark [02 §0] | Rename before buying a domain or making brand assets |
| Generated clues read as samey | Hand-written templates with variety; playtest the clue text itself |
| Crowded field; "fair generated daily" is now expected, not a selling point [02 §1b] | Compete on clarity, teaching and character, not on fairness alone |
| Polish doesn't move retention | Spend polish only where it helps understanding; measure next-day return |
| Difficulty is hard to tune: what a solver finds easy, humans may not [01 §1.3] | Rate difficulty by solver, adjust after playtests |

## Open decisions

1. **Name.** "Alibi" is taken. Pick a new one and clear it: check the domain, a trademark search, and app store names.
2. **Setting and board.** What the grid *is* in our world, for example a street of houses, a dinner party seating plan or a train carriage. It must be original and must fit a phone screen without scrolling.
3. **Mascot.** Who the detective is, their personality, and whether to commission art (about $150–5,000 [03 §3]) or design it ourselves.
4. **Web stack** for the front end.
5. **Launch timing.** Monday launches suit the difficulty curve. Holiday seasons suit sharing.

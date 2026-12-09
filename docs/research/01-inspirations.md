# 01 — Inspirations: Clues by Sam and Murdle

Research date: 2026-12-09. Every factual claim has a citation in brackets that points to the Sources list. **[UNVERIFIED]** marks claims from a single non-authoritative source (fan, competitor, reverse-engineering or scraped summary) that I could not confirm. Reddit could not be fetched (requests were blocked) and Goodreads/Thinky Games returned errors, so player feedback here comes from Hacker News, blogs, press and competitor write-ups.

---

## 1. Clues by Sam

### 1.1 Who, when, how big

- It is made by Finnish designer and programmer Johannes Ahvenniemi through his company Ad Artis Oy. The idea came in January 2025 while he was brainstorming with Vilma Ahvenniemi for their murder-mystery magazine *Cluehound*. The first daily puzzle went out in May 2025 [S3, S4].
- On the name, he says "Games by Johannes" didn't fit, so he chose "Sam", inspired by how Sid Meier's games carry his name [S3, S2].
- His background is in mobile games at Rovio and Seriously (Angry Birds, Best Fiends) [S5]. He also freelances for Netflix Puzzled [S2].
- **Scale:** Ahvenniemi wrote on LinkedIn that the game has "over 50,000 daily active players". This is dated roughly early 2026. The largest single spike came from **Northernlion** playing it on stream, but "the majority of the cumulative growth seems to come from word of mouth" [S4].
- I found no later public DAU figure. One sign of continued popularity is that several SEO "hints and answers" sites publish a daily walkthrough (e.g. techwhack, dailydigest) [S17].
- Media coverage includes Aftermath ("Clues By Sam Is My Favorite Daily Puzzle Game", 29 Jul 2025, paywalled) [S8], Boing Boing (28 Oct 2025) [S9], a Guardian year-end list (25 Dec 2025) and Board Game Beat / W. Eric Martin (24 Feb 2026) [S2, S7].
- The English Wikipedia article was **deleted for lack of notability** on 6 May 2026 [S7].

### 1.2 Core rules and mechanics

- **Grid:** 20 people in a 4 × 5 grid (columns A–D, rows 1–5). Each card has a name, a profession and an emoji face, and cards are sorted alphabetically [S1, S2, S10*].
  - The layout was chosen so the puzzle works on phones and in browsers "without scrolling or zooming" [S2].
- **Goal:** mark everyone as innocent or criminal. "Everyone is one or the other" [S1].
  - **Every clue is true, including clues from criminals** [S9].
  - Professions mean nothing unless a clue refers to them [S10*].
  - The number of criminals isn't announced [S10*].
- **Reveal loop:** one person starts revealed and shows a clue. Correctly marking a person flips their card and usually reveals their clue. This is a fog-of-war: "The only way to lift the fog-of-war, to reveal new clues, is to find the next 100% logical choice" [S6, S2].
- **No-guessing enforcement:** "You cannot guess!" [S1]. If a move is not yet logically forced, the game rejects it and tells you there isn't enough information. It doesn't say whether you were right or wrong [S2]. Ahvenniemi's design constraint: "not only that illogical choices aren't allowed, but also that ALL logical choices are allowed" [S2]. He describes it as "like Minesweeper, but when you try to guess, the game tells you…" [S2].
- **Mistakes:** a mistake is recorded as a 🟨 tile in the result. There are no lives and no game over [S1, S10*].
- **Timer / result:** completion time is shown, with seconds only if under 6 minutes [S1].
- **Hints:** the first press shows which clues to look at. The second press also highlights who can now be identified [S1]. Hints are reportedly unlimited [S10*].
- **Note-taking UX:**
  - Corner colour tags started as yellow/red/green on one corner. As of early 2026 there are six colours across two corners [S2].
  - Players can dim clues, and the **Inspect** button explains terms [S1].
  - Names and professions mentioned in a clue are highlighted and "bounce" when you tap the clue [S1].
  - A July 2026 update added clue-visibility and left-handed tag placement options **[UNVERIFIED, competitor site]** [S12].
- **Accessibility:** a theme toggle addresses red/green colour-vision issues [S6].
- **Share scenario:** this copies a link to your current board so someone else can continue from it [S1].

### 1.3 Weekly difficulty curve

- A new puzzle comes out daily at 00:00 New York time, and puzzles "get harder towards the end of the week" [S1].
- The difficulty labels are **Easy, Medium, Tricky, Hard, Brutal, Evil**. Monday is Easy [S2].
  - Easy never needs three clues at once, and revealed clues are usually useful right away.
  - Medium adds distractor clues and more two-clue reasoning.
  - Hard may need bifurcation (trying out a hypothesis).
  - Evil leans on bifurcation [S2].
- Ahvenniemi adjusts the solver's rating by hand because "some algorithmically easy deductions are hard for humans". He also **lowers difficulty in weeks with many new players** [S2].
- He personally disliked bifurcation but added it because players enjoyed it [S2].
- The exact Friday–Sunday mapping is unclear. Friday has been seen labelled both Tricky and Hard **[UNVERIFIED]** [S10].

### 1.4 Clue grammar / vocabulary

Terms defined in the game [S1]:
- "Neighbour" includes diagonals, so up to 8.
- "Connected" means an orthogonal chain.
- "Both" means exactly 2.
- "All" means at least one.
- "Edges" covers the 14 border cells.

Exact clue texts quoted in press [S2, S3]:
- "Exactly 2 of the 4 criminals neighboring Xavi are in row 4"
- "There are exactly 2 innocents in column B"
- "Alice is one of 4 innocents on the edges"
- "Gabe is one of 3 criminals above Vera"
- Profession comparison: as many criminal cops as criminal pilots
- Parity: an odd number of criminals neighbouring someone
- Pam has "three innocent neighbors on the edges" [S3b]
- Flavour/joke clues with no logical content [S2]

Template families from a reverse-engineering write-up **[UNVERIFIED]** [S10]:
- **Count/parity over a set:** row, column, neighbours, "in between X and Y" (endpoints excluded), corners, edges, profession.
- **Comparisons:** "more … than …", "as many … as …", "the most" (unique maximum).
- **Uniqueness:** "Only one [X] has exactly n [innocent] neighbors".
- **Membership:** "X is one of N criminals on the edges / in row 3".
- **Overlap:** "X and Y have 2 innocent neighbors in common". "Only 1 of the 3 criminals neighboring X is Y's neighbor".
- **Connectivity:** "All innocents in column C are connected".
- **Directional/profession:** "Every clerk has an innocent directly below them". "Above/below/left/right of" (meaning anywhere in that direction on the same row/column, as clarified by the creator [S6b]).
- **Wording conventions:** numbers are exact. "One of the" implies at least two. Clues switch to first person when the speaker is the subject. Conditional "if … then" clues may exist.

### 1.5 Generation and verification

- Making a puzzle is "half manual and half algorithmic" [S2].
- An internal constraint-programming tool, **"The Solver"**, does three things [S2]:
  - lists every valid deduction
  - suggests clues that would supply a missing piece
  - produces difficulty metrics (techniques needed, how many clues must be held at once)
- Ahvenniemi builds the puzzle around a **fixed solve path** and re-checks after each edit that the path hasn't changed. He then fills cards with no clue with jokes and re-solves the puzzle himself [S2].
- At launch he said the generator targets "a narrow solve tree", solvable by technique rather than backtracking, and that levels are curated because "not all levels end up fun" [S6].
- Daily puzzle data, deduction paths and hints reportedly ship precomputed in client JS, and no solver runs at play time **[UNVERIFIED]** [S10].

### 1.6 Share format

Each tile in the result grid is one of 🟩 correct, 🟨 at least one mistake, 🟡 one hint, 🟠 double hint. The result also includes the time, and you can share it as copy, text or image [S1]. A reported example **[UNVERIFIED]** [S10]:

```
I solved the daily #CluesBySam, Oct 23rd 2026 (Hard), in 04:43
🟩🟩🟨🟩 … (4×5 grid) + URL
```

### 1.7 Monetisation and platform

- The daily puzzle is free and has **no ads** [S2].
- A free account saves your history and unlocks the current and previous week's puzzles [S1]. A newsletter sends weekly bonus puzzles [S1].
- **Puzzle packs** of 50 puzzles each, ranging from Easy to Evil [S11]:
  - Pack #1: pay-what-you-want, minimum $1.00. Released 8 Sep 2025 [S11, S11b].
  - Pack #2: fixed €5.00, harder than the dailies [S11].
- "Sales of puzzle packs are what let him keep making and improving" the game. He doesn't want to paywall old links: "I could just break all the old links and put them behind a paywall, but that doesn't feel like the right thing to do" [S2]. He also said "This is slowly becoming my day job now" [S2].
- A paid archive was announced in May 2026 **[UNVERIFIED, competitor site]** [S12].
- **Platform:** web only according to the official site [S1].
  - An "official app" is **unconfirmed**.
  - A Google Play listing "Clues: Detective Logic Puzzles" (`com.cluesbysam.app`) exists, but its developer couldn't be read [S13].
  - An iOS listing "Clues by Sam: Crime Games" is from an unrelated developer and is probably a copycat **[UNVERIFIED]** [S14].

---

## 2. Murdle

### 2.1 Origin and business trajectory

- G. T. Karber created Murdle in **2022** as a web-based daily murder mystery modelled on logic-grid puzzles [S15].
- Karber is a USC film MFA, a screenwriter and a programmer [S15]. The daily site led a literary agent to contact him [S16].
- **Books** [S15]:
  - Volumes 1–3 (2023–24)
  - *The School of Mystery* (2024)
  - *The Case of the Seven Skulls* (2025)
  - *Merry Murdle* (2025)
  - *Murdle Heist* (2026)
  - *Murdle Jr.* spinoffs (2024–25)
- **Sales:**
  - More than 1 million English-language copies in the first year, with translations into 30+ languages (Nov 2024) [S18].
  - "the series has sold over 4 million copies internationally" (Penguin UK, Dec 2026) [S19].
  - It was the UK's #1 bestselling book at Christmas 2023, and Karber was only the third non-Brit to reach that spot [S15].
  - It won British Book Awards Book of the Year in May 2024 [S15].
- **Deals:**
  - In Nov 2024, Legendary Television won TV rights after bidding against six studios, with plans for a "Murdle universe" spanning films and unscripted shows. Karber is executive producer [S18].
  - Board game *Murdle: The Case of the Cover Up* [S18].
  - Jigsaw puzzles [S20].
  - Spin-off puzzle brand *Bordergrams* [S15, S12].

### 2.2 Rules

- **Categories:**
  - The site's headings are WHO? / HOW? / WHERE? / WHY? (suspect, weapon, location, motive) [S21].
  - Solvers fill a cross-reference **deduction grid** from short clues until one suspect, weapon, location and motive lock together [S22, S23].
- **Statements:** harder puzzles add one statement per suspect. "The murderer is lying. The others are telling the truth" [S24].
- **Book difficulty tiers:**
  - Titled "Elementary to Impossible" [S24].
  - Volume 1 reportedly runs 1–25 easy, 26–50 medium, 51–75 hard, 76–100 "impossible", where statements are added [S24].
- **Daily web version:**
  - The case is free.
  - Mondays are easiest [S25]. It is "hardest on Saturday, biggest on Sunday" [S23].
  - Sunday reportedly brings back the week's culprits **[UNVERIFIED, fan site]** [S26].
  - The page says "PLEASE WAIT WHILE THE DAILY MURDLE IS GENERATED. IT MAY TAKE LONGER ON SUNDAYS" [S21]. This suggests the puzzle is generated live on the player's device (my inference, unverified).
- **Site extras** [S21, S27]:
  - Mini (tutorial)
  - Hint (from Inspector Irratino)
  - Mansion (suspect profiles, streak tracker, rooms locked "for later")
  - Decoder
  - Marot (a fortune based on the day's mystery)
  - Events
  - Solve timer
- **Share format:** I couldn't verify it. A third-party listing mentions "shareable results", but I found no example [S26b].

### 2.3 Design philosophy (Karber)

- He says mysteries are already logic puzzles, and the joy is "when a small clue implies a great number of consequences" [S28].
- On wellbeing: "I wanted to create a game that might improve people's lives rather than consuming their lives". He contrasts Murdle with ad-driven phone games [S16b].
- On audience: "I wrote them for adults, but in a way that kids could enjoy". Murdle is for "all ages, and all levels of puzzle expertise". The covers are deliberately neutral [S16b].
- **Recurring characters** carry the brand: Deductive Logico, and his occult rival-turned-partner Inspector Irratino [S24, S28].

---

## 3. Player feedback

### 3.1 Clues by Sam: what players love

- **Fairness:** "I liked that you can't guess your way to success, but must solve it logically" [S6b].
- **Difficulty:** "just hard enough without being infuriating" [S6].
- **Feeling smart and the daily ritual:** it makes the reviewer "feel like the world's greatest detective sometimes", with "a sudoku-like quality". It takes about 10 minutes and they feel sad when it's over [S3b].
- **Humour:** jokes in the clue text are intended to make players smile. Some players dislike them, but many praise them [S2].

### 3.2 Clues by Sam: complaints and requests

- **Terminology / onboarding:**
  - "the need for a long glossary of terms is a sign that you might want to keep tuning language/word-choice" [S6b].
  - A player found it "Highly enjoyable (after I finally read the definitions of 'neighbor' and 'to the right/left')" [S6b].
  - "The rules take a bit of getting used to" [S6].
  - The creator admitted that "left" was unclear [S6b].
- **The rejection message:**
  - Repeated "This choice can't be made based on pure logic" messages felt "frustrating" [S6b].
  - Players believed they were stuck or forced to guess [S6b].
  - A blogger notes clues "sometimes seem to lead to dead ends" [S3b].
  - The official FAQ answers this directly: if a choice is blocked, "you missed something" [S1].
- **Share graphic:** a green check on only one square confused players [S6b].
- **Feature requests:**
  - Explain *why* a tile became deducible after the fact [S6b]. Fan sites now offer step-by-step reasoning to fill this gap [S29].
  - Use symbols instead of words for relations [S6b].
  - More than one puzzle a day ("one puzzle a day is never quite enough", competitor framing) [S30].
- **Mobile, readability, visual design:** I found no specific public complaints. The 4×5 no-scroll layout was designed for mobile [S2]. This is a gap: Reddit (r/CluesBySam, r/CluesBySamHelp [S1]) was not reachable.

### 3.3 Murdle: complaints and praise

- Ahvenniemi himself bought a Murdle book and liked it. But he felt the **daily digital Murdle "required too many UX tradeoffs, especially on mobile"**, and that is the reason Clues by Sam uses a no-scroll grid [S2].
- One reviewer [S22] found that:
  - resetting the website is "actually hard, because you have to click all the slots into neutral";
  - the procedural daily puzzles don't feel tailored;
  - the web version loads fast and uses Unicode/emoji/HTML tables for graphics.
- The book's black-and-white icons were called a missed opportunity compared with the colour icons on the website. Hints and solutions printed near the puzzles make it "far too easy to spoil yourself by accident" [S27].
- Comparing solve times with a friend made it "a fun little competition" [S27].
- Clones and inspirations (Mystery-o-matic) credit Murdle and describe it as "all about logic clue" [S31].

---

## 4. Implications for Alibi (analysis, not sourced fact)

1. **Copy the trust contract:** every move must be forced, and every forced move must be accepted. A cheap, hand-tuned weekly curve has worked, as has easing difficulty in weeks with many new players.
2. **The biggest documented UX pain is vocabulary and the opaque "not enough evidence" rejection.** Candidate fixes:
   - inline visual definitions (highlight the cells a clue covers)
   - a post-solve "why" replay
   - showing which clue chain unlocked each card
3. **Mobile-first, no scroll:** this is exactly where Murdle's web grid fell short.
4. **The share grid must be self-explanatory** (the checkmark confusion is a warning).
5. **Plan for colour-blind palettes from day one**, and use icons alongside red/green.
6. **Monetisation precedent:** a free, ad-free daily plus cheap packs got Clues by Sam to roughly 50k DAU on word of mouth. Murdle shows that characters and a mascot-led IP can scale far beyond the daily.

---

## Sources

- [S1] Clues by Sam official site / rules: https://cluesbysam.com
- [S2] W. Eric Martin, "Spotting Criminals Is a Daily Challenge in 'Clues by Sam'" (24 Feb 2026): https://www.wericmartin.com/spotting-criminals-is-a-daily-challenge-with-clues-by-sam/
- [S3] Clues By Sam, Wikipedia (deleted May 2026; content via search snippets): https://en.wikipedia.org/wiki/Clues_By_Sam
- [S3b] Dave Rupert, "Clues by Sam" (Nov 2025): https://daverupert.com/2025/11/clues-by-sam/
- [S4] Johannes Ahvenniemi, LinkedIn (50k DAU post, via search snippet): https://www.linkedin.com/in/johannes-ahvenniemi-0b71ab19
- [S5] hey.gg, "A Career Breakthrough With Angry Birds": https://www.hey.gg/blog/adartis
- [S6] Show HN: Clues by Sam: https://news.ycombinator.com/item?id=43923843
- [S6b] HN launch thread: https://news.ycombinator.com/item?id=43821457
- [S7] Wikipedia: Articles for deletion/Clues By Sam: https://en.wikipedia.org/wiki/Wikipedia:Articles_for_deletion/Clues_By_Sam
- [S8] Aftermath, Gita Jackson (29 Jul 2025): https://aftermath.site/clues-by-sam-wordle-daily-puzzle-game/
- [S9] Boing Boing (28 Oct 2025): https://boingboing.net/2025/10/28/new-online-logic-game-where-criminals-tell-the-truth.html
- [S10] Reverse-engineering notes, GitHub issue (unofficial): https://github.com/da-mask/sam_game/issues/3
- [S11] Clues by Sam puzzle packs: https://cluesbysam.com/s/packs.html
- [S11b] MobyGames, Puzzle Pack #1: https://www.mobygames.com/game/247612/clues-by-sam-puzzle-pack-1/
- [S12] EveryClue, "Clues by Sam vs Murdle" (competitor, Jul–Aug 2026): https://everyclue.com/blog/clues-by-sam-vs-murdle/
- [S13] Google Play listing: https://play.google.com/store/apps/details?id=com.cluesbysam.app&hl=en_US
- [S14] App Store "Clues by Sam: Crime Games": https://apps.apple.com/ie/app/clues-by-sam-crime-games/id6828485717
- [S15] G. T. Karber, Wikipedia: https://en.wikipedia.org/wiki/G._T._Karber
- [S16] Danny and Park podcast interview: https://www.buzzsprout.com/1814502/episodes/16293086-murdle-com-an-interview-with-g-t-karber
- [S16b] Irish Examiner author interview (29 Mar 2024): https://www.irishexaminer.com/lifestyle/artsandculture/arid-41360632.html
- [S17] Techwhack daily hints: https://techwhack.com/hints/clues-by-sam/2026-12-09/ ; Daily Digest: https://dailydigest.com/games/hints/clues-by-sam/2026-12-09/
- [S18] Deadline, Legendary TV deal (Nov 2024): https://deadline.com/2024/11/murdle-book-adaptation-series-universe-legendary-pacesetter-1236164617/ ; Loeb & Loeb: https://www.loeb.com/en/newsevents/news/2024/11/loeb-represents-g-t-karber-in-sale-of-television-adaptation-rights-of-murdle-to-legendary-television
- [S19] Penguin UK, "11 murder mysteries where you play detective": https://penguin.co.uk/discover/articles/11-murder-mysteries-where-you-play-detective
- [S20] GeekMom, Murdle jigsaw puzzles (Oct 2025): https://geekmom.com/2025/10/murdle-jigsaw-puzzles-blend-pieces-with-logic/
- [S21] Murdle official site: https://murdle.com/
- [S22] Talen Lee, "Game Pile: Murdle" (10 May 2024): https://press.invincible.ink/game-pile-murdle/
- [S23] Daily Holmes, "Daily Deduction Games Compared" (competitor, Dec 2026): https://www.dailyholmes.com/learn/daily-deduction-games-compared
- [S24] Murdle Vol. 1 sample/BLAD and reader review (via search snippet): https://edelweiss-assets.abovethetreeline.com/MM/supplemental/Murdle%20Vol%201_9781250892317_BLAD.pdf ; https://www.goodreads.com/book/show/61885102-murdle
- [S25] DailyDles Murdle page: https://dailydles.com/games/murdle
- [S26] murdle.pro (unofficial fan guide): https://murdle.pro/
- [S26b] mrtechking Murdle page: https://www.mrtechking.com/murdle/
- [S27] The Warthog Report, Murdle (11 Jul 2023): https://warthogreport.substack.com/p/murdle
- [S28] Manon Wogahn, Author Interview: G.T. Karber: https://www.manonwogahn.com/author-interview-g-t-karber/
- [S29] Fan explanation site mention: https://peabee.substack.com/p/how-old-is-this-newspaper/comments
- [S30] Cozy Culprits, "Games like Clues by Sam" (competitor, Jul 2026): https://cozyculprits.com/guides/games-like-clues-by-sam/
- [S31] HN Mystery-o-Matic thread: https://news.ycombinator.com/item?id=42714278

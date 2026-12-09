# 03 — Retention, Polish, and Mascots for "Alibi"

Research date: 2026-12-09. Every factual claim is followed by a source number (see the Sources list at the bottom). **[UNVERIFIED]** marks claims I could not confirm against a primary or reputable source, or where the fetch failed and I am relying on a secondary summary. I have not invented any numbers. Where a number comes from a vendor with a commercial interest, I say so.

---

## TL;DR for a solo builder

1. **The format does most of the retention work, before any polish.** One puzzle a day, a few minutes long, with a social layer. LinkedIn says this gets 80–86% next-day return [1][2]. Wordle went from 90 players to about 2 million daily with no art at all [5].
2. **Streaks work, but the published causal effects are small and lean on forgiveness.** Duolingo's A/B wins are single-digit percentages, for example +3.3% D14 retention from lowering the streak bar [3]. Freezes and repairs reduce the damage when a streak breaks [7][8]. Copy the forgiving parts and skip guilt mechanics.
3. **Polish has some evidence but not much.** The aesthetic-usability effect is real: attractive interfaces are *perceived* as easier [12]. Nobody has published A/B evidence that visual polish lifts daily-puzzle retention. Wordle and Clues by Sam are the counter-examples: minimal UI, huge reach [5][14].
4. **A mascot pays off mainly as a marketing and personality asset**, as Duo's social presence shows [10][11]. It does little for in-game retention by itself. Clippy shows the failure mode: a character that interrupts.
5. **The share card is the growth engine.** It needs to be spoiler-free, text- or emoji-based, short, and readable at a glance [5][6][17]. The Wordle grid was invented by players, and the developer then built it in [5][6].

---

## 1. Retention in daily games

### Published numbers

| Product | Metric | Source |
|---|---|---|
| LinkedIn Games (Mar 2025, at Zip launch) | "84% of people who play today will play again tomorrow, and 80% will still be playing a week from now" | LinkedIn newsroom [1] |
| LinkedIn Games (later launches) | 80% D1 at Tango launch, 86% at Mini Sudoku/Patches/Wend; at Wend (Jun 2026) 86% next day / 82% at 7 days | Third-party aggregator [2] **[UNVERIFIED against LinkedIn primary posts]** |
| LinkedIn Games (podcast) | D1 retention ~80% | Naavik podcast summary [19] |
| NYT Games | 11.2B total plays in 2025 (11.1B in 2024; 8B in 2023). Wordle 4.2B plays in 2025, ~11.5M/day, down from 5.3B in 2024 | A Media Operator / Forbes, via search summary [4] **[primary page timed out]** |
| NYT Games | >10M daily players and >1M Games subscribers (as of 2024) | Wikipedia [4b] |
| Wordle (2021–22) | ~90 daily users in Nov 2021 → ~2M; ~1.2M tweets with the coloured squares Jan 1–13, 2022 | BuzzFeed News [5] |
| Duolingo | Learners who reach a 7-day streak are 2.4x more likely to continue the next day (observational) | Duolingo blog [3] |

**Caveats.** LinkedIn's numbers come from a population of people already on LinkedIn, so they measure retention among *players*, not among visitors. Social Media Today called the figures "pretty vague" [2a]. The Duolingo 2.4x figure is correlational. People who reach day 7 were already more motivated [7]. NYT Wordle plays are falling, so even the biggest daily game has a lapsed-player problem [4].

### Mechanics and what the evidence shows

- **Daily cap (one puzzle a day).** LinkedIn: "There will be only one edition of each game each day" and each takes "only a few minutes" [19a]. Puzzmo's Zach Gage on Pile-Up Poker: "If we let you play a thousand games, it wouldn't be interesting". He would prefer three hands a day to five [13]. He also screens prototypes by asking whether a game fun for 10 hours stays fun once a day for a year [13a]. The cap creates scarcity and makes everyone's result comparable, which is what makes sharing work.
- **Weekly difficulty curve.** Clues by Sam runs Easy (Mon) → Medium → Tricky → Hard → Brutal → Evil (Sun), like the NYT crossword [14][14a]. The creator, Johannes Ahvenniemi, uses an internal "Solver" to get difficulty metrics, then adjusts by playtest. When there are many new players he keeps the week easier [14]. Recommendation: copy this curve. Monday becomes the natural day to recruit new players.
- **Streaks.** Duolingo's controlled tests:
  - Decoupling the streak from the daily goal (one lesson extends it): **+3.3% D14 retention, +1% DAU, +10.5% share of DAUs on a streak; +19% for new learners; 7+ day streaks up over 40%** [3].
  - Allowing two equipped streak freezes: **+0.38% DAU** [7][8] (secondary sources quoting Duolingo; Mobbin converts this to about 200,000 more people a day [8]).
  - Streak milestone animation: **+1.7% D7 for new learners** [7] **[UNVERIFIED, secondary source]**.
  - Streak Wager: learners offered it came back more often [3a].
  - Friend streaks: learners with at least one shared friend streak are 22% more likely to complete their daily lesson [8].
- **Streak freezes and repair.** Duolingo's freeze has to be equipped in advance. The same logic protects streaks during outages [3b]. That matters for a Supabase app: if your backend goes down, don't break anyone's streak. Academic work (Silverman & Barasch) finds that the harm of a broken streak is reduced when consumers can "repair" it [7][9]. Mobbin cites a 12-week UCL study in which missing one opportunity "did not materially affect the habit formation process" [8].
- **Archive.** Puzzmo puts archive access, leaderboards and groups behind its annual or lifetime subscription [13a]. Krillion sells an "Unlimited" pack for $5 that includes the archive [18]. An archive is a proven monetisation lever, but no source I found measures its effect on retention **[no data found]**.
- **Stats screens.** The Krillion "dive log" shows points, percentile outscored, a score curve, and a named tier from "Plankton" to "One in a Krillion" [18]. The percentile and the tier name give the player an identity to share. I found no isolated retention data **[no data found]**.
- **Notifications and email.** Duolingo's KDD 2020 bandit paper optimised the *content* of reminder notifications for **+0.5% DAU and +2% new-user retention** over a strong baseline [15]. LinkedIn has a games newsletter reported at about 830k subscribers [2b] **[UNVERIFIED, via WIRED citation in a secondary site]**. **Web-specific constraint:** on iOS, Web Push only works for sites added to the Home Screen (iOS 16.4+), and the permission request must come from a user gesture [16]. For a browser game, **email reminders are the realistic channel for iPhone users**. Supabase Auth's magic-link email makes this cheap.
- **Friend and company leaderboards.** LinkedIn shows which connections played, plus company and school leaderboards [19a]. Puzzmo has groups [13a]. Alibi has no social graph to start from, so lightweight "group" codes for group chats are the closest equivalent **[recommendation, not evidence]**.

### Criticism of manipulative streaks

- A Duolingo analysis on hosdocumentary.com notes Duolingo has published **no peer-reviewed streak research**, and its causal A/B gains are all under about 4% [7].
- Mobbin's study of 859 streak designs found that streaks almost always count *app opens*, not progress. It lists "fear" as one of four personalisation patterns, with the example of an 11:47pm owl notification counting down 13 minutes [8].
- Zach Gage: "I never want people to be playing one of my games and go, 'What am I doing? Why am I doing this right now?'" and "The game should be healthy" [13].
- Practical stance for Alibi: show the streak, give a monthly auto-refilling freeze (Paired-style [8]), allow repair, and never send guilt copy.

---

## 2. Does polish actually drive retention or virality?

**Evidence for polish:**
- **Aesthetic-usability effect.** Kurosu & Kashimura (1995, 252 participants, 26 ATM layouts) found aesthetic ratings correlated more strongly with *perceived* ease of use than with actual ease of use [12]. NN/g warns that this forgives minor problems but not major ones, and can hide usability flaws during testing [12].
- **Monument Valley** is the best-documented case of "polish as the product". It cost $852k (8 people, 55 weeks), earned $5.86M from 2.44M sales in the first year [20], and earned $14.38M over two years [20a]. It is a premium game, not a daily one, so it doesn't transfer directly.
- **Duolingo** says its 2018–19 owl and illustration refresh was done to make Duo "more dynamic" and expressive (excited, happy, sad), and easier to animate [21]. The milestone animation's +1.7% D7 [7] is the only polish-specific A/B number I found, and it is **[UNVERIFIED]**.
- **NYT Games** has a design team that writes publicly, for example about the path to dark mode [22] **[page returned 403; not read]**. Connections' designer Heidi Erwin lists colours and difficulty presentation as core design questions [23]. Connections was Google's #1 trending game of 2024 [23].

**Evidence that minimal UI is fine:**
- Wordle reached about 2M daily players with grey/green/yellow tiles and no art. The growth came from the share grid and press, not visual richness [5].
- Clues by Sam has a minimal UI and spread by word of mouth. The early Hacker News feedback was about **rule wording** ("neighbor", "to the left") and **share-card confusion**, not visuals [14b]. Logic clarity beats decoration.
- LinkedIn's games are visually plain and still report 80%+ D1 [1].

**Honest verdict:** No source shows that visual polish *causes* higher retention in daily puzzles. Polish is table stakes for first impressions and for share images that look good. The retention evidence points to the format: cap, curve, social comparison, forgiving streaks. Spend polish where it affects comprehension and feel (clear rules, instant feedback, satisfying solve moments). Don't spend it on chrome.

---

## 3. Mascots

### Duolingo's Duo
- Social: the "Duo is dead" campaign (Feb 2025) drew about 169k mascot mentions and 580k brand mentions in two weeks. Daily mentions went from ~11k to ~59.9k, and #ripduo was used more than 45k times [10]. Duolingo reports 1.7B organic impressions and says it "spent practically nothing", with "a meaningful lift in new and resurrected users" but no number given [11]. Q1 2025 DAU was 46.6M (+49% YoY) [11]. The campaign's share of that growth is not separable [11].
- The "unhinged" TikTok strategy was led by a young in-house social manager (Zaria Parvez) [24] **[follower numbers in secondary case studies not verified]**.
- In-product: Duo appears in reminders and streak screens. Mobbin lists anthropomorphism as a core streak pattern [8]. Critics tie Duo to guilt-based design [7].

### Others
- **Mailchimp's Freddie**: in the 2018 Collins rebrand he was kept but simplified "so he works at any size". Brand rule: he winks but "does not talk" [25]. That is a useful restraint model for Alibi: the mascot reacts, it doesn't lecture.
- **Headspace**: rounded, ambiguous "blob" characters make a stigmatised topic approachable [26]. Its illustrator acknowledged feedback that the brand felt "childish and cartoony", which led to a 2024 rebrand to "flex from playful to clinical" [26]. Its AI companion Ebb was deliberately designed not to be "too smiley" [26a].
- **Murdle**: recurring characters (Deductive Logico, Inspector Irratino) carry a daily logic puzzle into a book series with "over 4 million series copies sold" [27]. This is the closest analogue to Alibi: characters that **are the hint system** (Irratino gives hints) [27].
- **Finch**: a bird pet that grows as goals are completed. This is the companion pattern [8].
- **Clippy**: the canonical failure. Stanford's Luke Swartz studied it in "Why People Hate the Paperclip" [28] **[PDF fetch timed out; findings not read]**. The widely held lesson, which I have not verified from the thesis, is that unsolicited interruption breeds resentment.
- **Puzzmo characters**: I found no source on Puzzmo mascots **[UNVERIFIED / not found]**.

### What works vs annoys (synthesis)
Works: reacts to the player's actions with a range of expressions [21]; simple enough to work at any size [25]; acts as an optional hint-giver [27]; has a social-media voice outside the game [10][11].
Annoys: interrupts or nags, which is the Clippy pattern [28]; guilt-trips about streaks [7][8]; feels childish to the audience [26].

### Mascots in share cards
Share text is plain emoji or text, so a mascot can't appear in the default paste. Options: a mascot emoji or tier label in the text (like Krillion's tier names [18]), or a generated OG image for links. No data found on mascot share cards **[no data found]**.

### Cost
- Freelance mascot: about $150–$500 at the marketplace or budget tier [29]; $500–$5,000 for a character with a turnaround sheet, poses and full buyout [29a]; $2,000–$10,000 for a studio [29b] (the source sells AI mascots, so it has an interest in quoting high). Hourly view: a 40-hour mascot with poses ≈ $3,080 at $77/h, or $1,200 at $30/h. The source also recommends a usage fee when the character ships in a game [29c].
- Animation is usually billed separately [29b]. Duolingo uses Rive state machines for character animation [21a] **[secondary source]**. Rive is a reasonable in-house route for a solo engineer.
- Recommendation: commission a turnaround sheet plus 6–8 expressions with full rights, then animate in-house.

---

## 4. Share cards

**Anatomy of the successful ones:**
- **Wordle**: `Wordle 180 3/6` plus an emoji grid. Spoiler-free, and the result is one glance. The format was invented by New Zealand players (#DailyWordleClub), and Wardle then built it into the share button [5][6]. High Contrast mode shares orange/blue instead of green/yellow [30].
- **Connections**: one row per guess, using 🟨🟩🟦🟪. The rows show your mistakes and the order you solved the groups, without revealing any words [17].
- **Krillion**: total score plus one rarity emoji per answer. The dive log adds a percentile and a named tier [18].
- **Clues by Sam**: a grid plus a "health bar" of illogical guesses. In early feedback the health bar **confused** players [14b]. Lesson: every symbol in a share card must be self-explanatory.

**Why people paste them (synthesis from the above):** the puzzle is the same for everyone that day, so results are comparable. The card shows your *story* (struggle, then win) in one glance. It is spoiler-safe, so friends can still play. It is short enough to read in a chat preview. It has a puzzle number that marks the day. It works as plain text in any app.

For Alibi: `Alibi #123 · Tue (Medium)` + one emoji row of accusations/mistakes + time + streak + URL. Optionally a tier name such as "Gumshoe" / "Master Sleuth" à la Krillion.

---

## 5. Onboarding and accessibility

- **First puzzle and tutorial.** Clues by Sam's early players misread relational words ("neighbor", "to the left"). The glossary was criticised as too long, and symbols were suggested [14b]. Players praised the "no guessing required" promise [14b]. For Alibi: make the first puzzle an interactive tutorial with 3–4 suspects; teach one relation term per step; and ship a "why can't I mark this?" explanation, which players explicitly asked for [14b]. Gage's principle is that newcomers should "feel comfortable playing around" [13a].
- **Colour-blind safety.** Colour vision deficiency affects about 1 in 12 men and 1 in 200 women [31]. Wordle added an orange/blue High Contrast mode after user feedback [30]. Alibi should never use colour alone. Use icons or shapes for innocent/guilty, and offer a high-contrast palette that carries into the share card.
- **Tap targets.** WCAG 2.2 SC 2.5.8 (AA) sets a minimum of 24×24 CSS px; 2.5.5 (AAA) sets 44×44 and is recommended for important controls [32]. Suspect cards and mark buttons should meet 44px.
- **Keyboard support.** Provide arrow-key grid navigation and single-key marking (for example I/G) plus undo. This is a recommendation; I found no source specific to deduction games **[not sourced]**.
- **Dark mode.** NYT built it for Games [22] **[not read]**.

---

## Sources

1. LinkedIn Newsroom, "LinkedIn Announces Zip" (2025) — https://news.linkedin.com/2025/linkedin-announces-zip-
2. HintSheet, LinkedIn Games overview — https://hintsheet.com/linkedin-games
2a. Social Media Today, "LinkedIn Adds Another In-App Puzzle Game" — https://www.socialmediatoday.com/news/linkedin-adds-zip-puzzle-game/742847/
2b. NewsX, LinkedIn Games guide (cites WIRED) — https://www.newsx.com/tech-and-auto/linkedin-games-queens-pinpoint-tango-zip-crossclimb-13942/
3. Duolingo Blog, "Improving the streak" — https://blog.duolingo.com/improving-the-streak
3a. Duolingo Blog, "How Streaks keep Duolingo learners committed" — https://blog.duolingo.com/how-streaks-keep-duolingo-learners-committed-to-their-language-goals/
3b. Duolingo Blog, "How we protect learner streaks from site issues" — https://blog.duolingo.com/protecting-streaks-from-site-issues/
4. A Media Operator, Wordle TV show / NYT Games — https://www.amediaoperator.com/analysis/wordle-tv-show-new-york-times-games-jonathan-knight/ ; Forbes — https://www.forbes.com/sites/erikkain/2026/09/02/nyt-games-bonus-puzzles-wordle-in-1-connections-3x3/
4b. Wikipedia, The New York Times Games — https://en.wikipedia.org/wiki/The_New_York_Times_Games
5. BuzzFeed News, "How Wordle Became The Internet's Omicron Pastime" — https://www.buzzfeednews.com/article/stefficao/how-wordle-went-viral-strategy
6. Josh Wardle on X (share button announcement) — https://x.com/powerlanguish/status/1471493886031773707
7. HOS Documentary, "The Duolingo Streak: What the Number Is Actually Doing" — https://hosdocumentary.com/articles/duolingo-streak ; SIWA, streak data — https://siwa.io/en/pro/ressources/streaks-habitude-quotidienne
8. Mobbin, "Streaks are about losing: a study of 859 streak designs" — https://mobbin.com/blog/streaks-are-about-losing-a-study-of-859-streak-designs
9. Silverman & Barasch, "On or Off Track: How (Broken) Streaks Affect Consumer Decisions" — https://www.insead.edu/faculty-research/publications/journal-articles/or-track-how-broken-streaks-affect-consumer
10. Meltwater, "Duo Is Dead: The Data" — https://www.meltwater.com/en/blog/duolingo-dead-mascot-campaign
11. Lorenzo's 2 Cents, Duolingo Q1 2025 — https://www.lorenzo2cents.com/p/duolq12025
12. Nielsen Norman Group, "The Aesthetic-Usability Effect" — https://www.nngroup.com/articles/aesthetic-usability-effect/
13. Six Colors, interview with Zach Gage — https://sixcolors.com/post/2024/08/interview-game-developer-zach-gage-on-pile-up-poker-and-resisting-dark-patterns/
13a. Game Developer, "Puzzmo co-creator Zach Gage on building newspaper games that can last forever" — https://www.gamedeveloper.com/design/puzzmo-co-creator-zach-gage-on-building-newspaper-games-that-can-last-forever
14. Wikipedia, Clues By Sam — https://en.wikipedia.org/wiki/Clues_By_Sam (via search summary; direct fetch returned 404)
14a. Kottke, Clues by Sam — https://kottke.org/25/09/0047507-fun-logic-puzzle-game-cal
14b. Hacker News, Clues by Sam launch thread — https://news.ycombinator.com/item?id=43821457
15. Yancey & Settles, "A Sleeping, Recovering Bandit Algorithm for Optimizing Recurring Notifications" (KDD 2020) — https://research.duolingo.com/papers/yancey.kdd20.pdf
16. WebKit, "Web Push for Web Apps on iOS and iPadOS" — https://webkit.org/blog/13878/web-push-for-web-apps-on-ios-and-ipados/
17. MakeUseOf, "How to play NYT Connections" — https://www.makeuseof.com/how-to-play-nyt-connections-game/
18. Wikipedia, Krillion — https://en.wikipedia.org/wiki/Krillion
19. Naavik podcast, LinkedIn's gaming strategy — https://naavik.co/podcast/linkedins-gaming-strategy-using-games-to-foster-connection-and-conversation/
19a. Neowin, LinkedIn launches puzzle games — https://www.neowin.net/news/microsofts-linkedin-officially-launches-its-free-puzzle-games-to-help-connect-people/
20. TechCrunch, Monument Valley cost and revenue — https://techcrunch.com/2015/01/15/monument-valley-team-reveals-the-cost-and-reward-of-making-a-hit-ios-game
20a. Game Developer, Monument Valley revenues top $14M — https://www.gamedeveloper.com/business/-i-monument-valley-i-revenues-top-14-million-two-years-after-launch
21. Design Week, "Duolingo owl receives makeover" — https://www.designweek.co.uk/issues/2-6-january-2019/duolingo-owl-receives-makeover-as-app-becomes-more-gamified/
21a. Duolingo Guides (unofficial), Rive animation — https://duolingoguides.com/how-to-make-duolingo-characters-move/
22. NYT Open, "The New York Times Games' Path to Dark Mode" — https://medium.com/timesopen/the-new-york-times-games-path-to-dark-mode-345dfe464e1a
23. Heidi Erwin portfolio, Connections — https://heidierwin.com/portfolio/connections/index.html
24. The Drum, Duolingo's TikTok mastermind — https://www.thedrum.com/news/duolingo-s-tiktok-mastermind-its-unhinged-social-strategy-and-killing-its-mascot
25. Design Week, Mailchimp rebrand — https://www.designweek.co.uk/issues/1-7-october-2018/mailchimp-rebrand-aims-to-unify-bran/ ; Creative Review — https://www.creativereview.co.uk/mailchimp-rebrand-by-collins/
26. Blush, Karen Hong on Headspace illustrations — https://blush.design/blog/post/headspace-mindfulness-app ; It's Nice That, Headspace rebrand — https://www.itsnicethat.com/articles/italic-studio-headspace-graphic-design-project-250424
26a. Figma Blog, Headspace Ebb — https://www.figma.com/blog/headspace-ebb-ai-companion/
27. Barnes & Noble, Murdle Fantasy — https://www.barnesandnoble.com/w/murdle-fantasy-g-t-karber/1151044793 ; CrimeReads, G.T. Karber — https://crimereads.com/how-murder-mystery-theater-taught-me-how-to-craft-diabolical-puzzles/
28. Swartz, "Why People Hate the Paperclip" (Stanford) — https://xenon.stanford.edu/~lswartz/paperclip/
29. Creative Solutions & Co, mascot logo cost 2026 — https://creativesolutionsandco.com/mascot-logo-design-cost/ ; VOX Illustration — https://voxillustration.com/blog/create-a-mascot-for-my-business/
29a. Kapa99, illustration cost — https://kapa99.com/blog/illustration-cost/
29b. MascotVibe, AI vs designer cost — https://www.mascotvibe.com/blog/ai-mascot-vs-designer
29c. FreelanceNation, illustration rates — https://freelancenation.com/illustration-rates
30. The National, Wordle hidden settings (Jan 2022) — https://www.thenationalnews.com/arts-culture/2022/01/27/three-hidden-wordle-hacks-you-didnt-know-from-hard-mode-to-home-screen-icon/ ; Wikipedia, Wordle — https://en.wikipedia.org/wiki/Wordle
31. Colour Blind Awareness — https://www.colourblindawareness.org/
32. W3C, Understanding SC 2.5.8 Target Size (Minimum) — https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html

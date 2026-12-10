# Whelk Bay: setting design

Status: **approved 2026-12-10** (user delegated decisions; Opus-reviewed). **`docs/decisions.md` → "Opus review" section overrides anything below where they conflict.**
Builds on: `docs/vision.md`, `docs/research/06-setting-concepts.md` (concept 3), `docs/research/03-retention-polish-mascot.md`, `docs/superpowers/specs/2026-12-09-case-engine-design.md`, and the engine as built (`engine/src/text.ts`, `generate.ts`, `map.ts`, `placeholder-cast.ts`).

## 1. Intent and tone

Whelk Bay is a cheerful British seaside resort in high summer. Somebody has been fiddling things: the donkey derby, the rock-stick record, the sandcastle judging. Every day the player works out who the fiddlers are and who is honest. Nobody gets hurt or arrested, and nothing worse than a fiddled raffle ever happens.

**Who it's for:** adults and older teens who already play a daily word or logic game, usually on a phone over a cup of tea. It's British first, but a player abroad must be able to read every clue without a glossary. Britishisms are welcome in flavour lines and the crab's voice. **Clue templates stay plain.**

**Tone:** a sunny postcard, not a saucy one. It's warm, a bit cheeky and gently daft, with no innuendo and no jokes at the expense of regions, accents, class or bodies.

**Goals**
- Every clue reads as if a person said it out loud (vision anti-goal: machine-sounding text).
- Every neighbour link is a physical thing on the drawing: a shared wall, a gangplank or a path.
- The mascot is recognisable at 24px and carries the hints and the share card.
- The share card is plain-text friendly, with seaside emoji and a named rank.

**Non-goals (launch)**
- Daily story premises or a plot across cases.
- Seasonal reskins and more than one setting.
- Role-specific flavour lines. Every line must fit anyone.
- Voice acting or sound by default.

**Anti-goals**
- Grim words in any player-facing text: murder, police, arrest, prison, death, crime.
- "Straight" as a status word (see §2).
- A mascot that nags, interrupts or guilt-trips.
- Anything resembling Clues by Sam's grid of emoji-faced cards or Murdle's noir portraits.

## 2. Vocabulary

**Decision: the statuses are Honest and Fiddler, not Straight and Fiddler.** In clue text, "two straight people among the back-row huts" reads as a statement about sexuality. That's worse still in shared screenshots and with an inclusive cast. "Honest" is unambiguous, kind, and the natural opposite of a fiddler. "Straight" may appear only in idioms within the crab's voice ("straight as a die"), never as a status. "Innocent" and "guilty" never appear in the UI. The tutorial says it once: "Fiddlers are the culprits. Everyone else is honest."

| Engine | Noun, n = 1 | Noun, n ≠ 1 | Predicate (`{adj}`) | Mark button |
|---|---|---|---|---|
| `guilty` | fiddler | fiddlers | a fiddler | **Fiddler** |
| `innocent` | honest person | honest people | honest | **Honest** |

The mark buttons carry an icon as well as a word, since nothing is shown by colour alone. Honest gets a tick inside a scallop shell. Fiddler gets a pair of crossed fingers (fibbing). The illustrator draws both and they must read at 24px.

**Other UI words**
- **Case:** stays "case", e.g. "Case 112". It's the clearest word, and "caper" or "fiddle" would muddle the status word.
- **Solve:** the case ends with "**Sorted!**" There is no solve button, because the case finishes when everyone is marked.
- **Hint:** the button reads "**Ask [crab name]**" (see §6).
- **Rejected move:** "**Not proven yet**", followed by the crab's explanation.
- **Neighbours:** keeps the word. The UI defines it once: "neighbours are joined by a line on the map".

**Number words:** 0 is "no" and n ≥ 1 is "exactly one", "exactly two" and so on, as now. Display names never contain digits, so counts are always words.

**Templates (replacing `TEMPLATES` in `text.ts`).** Placeholders:
- `{n}` is the number word.
- `{who}` is the noun, singular or plural by n.
- `{whoPl}` is always plural.
- `{is}` is "is" or "are".
- `{adj}` is the predicate.
- `{group}`, `{other}` and `{line}` are display names (§3).
- `{person}` and `{other}` are first names.

| Kind | Templates |
|---|---|
| countInGroup | "There {is} {n} {who} among {group}." / "Among {group}, I make it {n} {who}." / "{n} {who} in {group}. I counted twice." |
| countNeighbours | "Among {person}'s neighbours there {is} {n} {who}." / "Count {person}'s neighbours and you'll find {n} {who}." / "{person}'s neighbours? {n} {who}, I'd swear to it." |
| memberOfCount, n = 1 | "{person} is the only {who} among {group}." / "There's just the one {who} among {group}, and it's {person}." / "Among {group}, {person} is the only {who}." |
| memberOfCount, n ≥ 2 | "{person} is one of {n} {who} among {group}." / "Counting {person}, who's {adj}, there are {n} {who} among {group}." / "Among {group} there are {n} {who}, and {person} is one of them." |
| compareGroups | more: "{group} have more {whoPl} than {other}." / "There are more {whoPl} among {group} than among {other}." / "Fewer {whoPl} among {other} than among {group}." The `fewer` templates mirror these. same: "{group} and {other} have the same number of {whoPl}." / "Count the {whoPl} in {group}, then in {other}: it's a tie." / "Just as many {whoPl} among {group} as among {other}." |
| parity | "There's an {parity} number of {whoPl} among {group}." / "Count the {whoPl} among {group}: it comes out {parity}." / "Among {group}, the number of {whoPl} is {parity}, not {notParity}." |
| between | "Along {line}, there {is} {n} {who} between {person} and {other}, not counting those two." / "Walk {line} and you'll pass {n} {who} between {person} and {other}. Don't count either of them." / "Between {person} and {other}, along {line}, I count {n} {who}, leaving those two out." |

How they read at n = 0, 1 and 2+:

| Kind | n = 0 | n = 1 | n = 2+ |
|---|---|---|---|
| countInGroup | There are no fiddlers among the striped huts. | Exactly one honest person in the back-row huts. I counted twice. | Among the huts by the slipway, I make it exactly two fiddlers. |
| countNeighbours | Pearl's neighbours? No fiddlers, I'd swear to it. | Among Raj's neighbours there is exactly one honest person. | Count Ivy's neighbours and you'll find exactly three fiddlers. |
| memberOfCount | (cannot occur: the person counts) | Gus is the only fiddler among the front-row huts. | Gus is one of exactly two honest people among the lifeguards. |
| between | Walk the back row from the slipway to the café and you'll pass no fiddlers between Kofi and Lil. Don't count either of them. | Along the front row from the slipway to the café, there is exactly one fiddler between Bea and Stan, not counting those two. | (same shape, "exactly two fiddlers") |

compareGroups and parity have no n and always use the plural.

The display-name rule (§3) keeps these grammatical. Every group name is "the" + a plural noun phrase, so "{group} have" is always correct. Role groups ("the lifeguards") and neighbourhoods ("Pearl's neighbours") are already plural.

## 3. Map catalogue (launch: 7 maps)

**Conventions:**
- The sea is at the top of the screen.
- Every link is drawn as the physical thing it stands for.
- Position `label`s are art captions (hut names, ride names) and never appear in clue text.

**Display-name rules:**
- **Groups:** a lowercase "the" + plural place noun phrase, ≤ 5 words, with no digits. It must read after "among", "in" and before "have".
- **Lines:** a lowercase "the <route> from <A> to <B>", with no digits. It must read after "along" and "walk".
- **Keys:** groups and lines keep short, stable kebab-case keys, so the copy can change without changing the ids in committed cases.

| Day | Map id | Positions | Links mean |
|---|---|---|---|
| Mon | `beach-huts-10` | 10 | shared walls |
| Tue | `crazy-golf-12` | 12 | the course path, plus a rope bridge and a tunnel |
| Wed | `pier-14` | 14 | adjoining kiosks, and facing kiosks across the boardwalk |
| Thu | `harbour-15` | 15 | boats rafted alongside, and a ferry punt to the buoys |
| Fri | `funfair-16` | 16 | bunting walkways and the spoke paths to the big wheel |
| Sat | `promenade-18` | 18 | adjoining shops, zebra crossings, slipway steps, the prom |
| Sun | `seafront-20` | 20 | all of the above, plus a tram and a ferry hop |

### Beach Huts (Mon, 10)
- **Layout:**
  - The front row, f1–f6, sits at y = 0, x = 0–5.
  - The back row, b1–b4, sits at y = 1, x = 1–4, directly behind f2–f5.
- **Links:** the side walls within each row, and the back walls b1–f2, b2–f3, b3–f4 and b4–f5. The end huts f1 and f6 have one neighbour each, which suits an easy day.
- **Full JSON:** see the end of this section.

### Crazy Golf (Tue, 12)
- **Layout:** holes h1–h12 snake across three rows.
  - h1–h4 at y = 0, x = 0→3.
  - h5–h8 at y = 1, x = 3→0.
  - h9–h12 at y = 2, x = 0→3.
- **Links:**
  - The course: h1–h2–…–h12.
  - The rope bridge: h2–h7.
  - The tunnel through the pirate ship: h6–h11.
- **Groups:**
  - `lighthouse` "the lighthouse holes" (h1–h4)
  - `ship` "the pirate-ship holes" (h5–h8)
  - `waterfall` "the waterfall holes" (h9–h12)
  - `water` "the water holes" (h2, h7, h10)
- **Lines:** `course` "the course from the first tee to the last hole" (h1…h12).

### The Pier (Wed, 14)
- **Layout:** the shore is at the bottom.
  - Shady-side kiosks w1–w6 at x = 0, y = 6→1.
  - Sunny-side kiosks e1–e6 at x = 2, y = 6→1.
  - At the pier head (y = 0): the pavilion p1 at x = 0 and the bandstand p2 at x = 2.
- **Links:**
  - Adjoining kiosks: wᵢ–wᵢ₊₁ and eᵢ–eᵢ₊₁.
  - Facing kiosks across the boardwalk: wᵢ–eᵢ.
  - The pier head: w6–p1, e6–p2 and p1–p2.
- **Groups:**
  - `arcade` "the arcade kiosks" (w1, w2, e1, e2)
  - `middle` "the middle kiosks" (w3, w4, e3, e4)
  - `far` "the far kiosks" (w5, w6, e5, e6)
  - `shady` "the shady-side kiosks" (w1–w6)
  - `sunny` "the sunny-side kiosks" (e1–e6)
  - `head` "the pier-head pitches" (p1, p2)
- **Lines:**
  - `shady-walk` "the shady side from the turnstile to the pavilion" (w1…w6, p1)
  - `sunny-walk` "the sunny side from the turnstile to the bandstand" (e1…e6, p2)

### The Harbour (Thu, 15)
- **Layout:** a U-shaped harbour opening east.
  - North quay n1–n5 at y = 0, x = 1→5. n5 is by the lighthouse.
  - Harbour wall m1–m3 at x = 0, y = 1→3.
  - South quay s1–s5 at y = 4, x = 1→5. s5 is by the lifeboat station.
  - Buoys: u1 at (3, 1.6) and u2 at (3, 2.4).
- **Links:**
  - Rafted alongside: along each quay, n1–m1, m1–m2, m2–m3 and m3–s1.
  - u1–u2 rafted together.
  - The ferry punt: u1–n3 and u2–s3.
- **Groups:**
  - `north` "the north-quay boats"
  - `south` "the south-quay boats"
  - `wall` "the harbour-wall boats"
  - `buoys` "the boats on the buoys"
  - `mouth` "the boats by the harbour mouth" (n4, n5, s4, s5)
  - `fishing` "the fishing boats" (n2, m2, s4, u1)
- **Lines:**
  - `quay` "the quay from the lighthouse to the lifeboat station" (n5…n1, m1…m3, s1…s5)
  - `punt` "the punt run from the north quay to the south quay" (n3, u1, u2, s3)

### The Funfair (Fri, 16)
- **Layout:**
  - The big wheel W sits at (0, 0).
  - A ring r0–r11 runs clockwise at radius 2, with r0 at the top and r6 at the bottom.
  - The helter-skelter H sits at (0, −3), outside r0.
  - The midway runs up from the gate G at (0, 4) past the hook-a-duck M at (0, 3).
- **Links:**
  - Bunting walkways rᵢ–rᵢ₊₁ round the ring.
  - Spoke paths from W to r0, r3, r6 and r9.
  - H–r0, G–M and M–r6.
- **Groups:**
  - `rides` "the rides" (W, H, r0, r2, r4, r6, r8, r10)
  - `sideshows` "the sideshows" (r1, r5, r7, r11, M)
  - `food` "the food stalls" (r3, r9, G)
  - `gate` "the pitches by the gate" (G, M, r5, r6, r7)
  - `wheel` "the pitches under the big wheel" (r0, r3, r6, r9)
- **Lines:**
  - `midway` "the midway from the gate to the big wheel" (G, M, r6, W)
  - `bunting` "the bunting walk from the helter-skelter to the waltzer" (H, r0, r1 … r6), with r6 labelled "Waltzer".

### The Promenade (Sat, 18)
- **Layout:** three bands, running west to east.
  - The beach, y = 0: six pitches, b0–b5. These are the donkey stand, deckchairs, lifeguard tower, sandcastle patch, windbreaks and rock pools.
  - The prom, y = 1.5: five spots, p0–p4. These are the west shelter, clock tower, bandstand, east shelter and tram stop.
  - The shops, y = 3, x = 0–6: seven shops, s0–s6. These are the chippy, rock shop, arcade, bingo hall, gift shop, ice cream parlour and B&B.
- **Links:**
  - Adjoining shops along their row.
  - The prom path p0…p4.
  - The sand b0…b5.
  - Zebra crossings s0–p0, s3–p2 and s6–p4.
  - Slipway steps p1–b1 and p3–b4.
- **Groups:**
  - `shops` "the shopfronts"
  - `prom` "the spots on the prom"
  - `beach` "the beach pitches"
  - `west` "the west-end spots" (s0–s2, p0–p1, b0–b1)
  - `east` "the east-end spots" (s4–s6, p3–p4, b4–b5)
- **Lines:**
  - `shop-row` "the shopfronts from the chippy to the B&B"
  - `prom-walk` "the prom from the pier end to the lido end"
  - `sand` "the sand from the donkey stand to the rock pools"

### Bank Holiday Seafront (Sun, 20)
- **Layout:** four zones of five.
  - The pier, q1–q5, runs straight up from the west end of the prom, x = 0, y = 1→−3.
  - The beach, c0–c4, is a loose arc east of the pier around y = 0–1, x = 1.5–5.
  - The prom, p0–p4, runs along y = 2, x = 0→5.
  - The funfair, f0–f4, is a cluster inland, south-east around (4, 3.5).
- **Links:**
  - Within each zone, along its natural path.
  - Steps from the prom to the beach: p0–q1, p1–c0 and p3–c3.
  - The funfair gate f0–p4.
  - The **tram** q1–p2–f0, drawn as a rail line.
  - The **ferry hop** q5–c4, drawn as a dotted sea route.
- **Groups:**
  - `pier` "the pier stalls"
  - `beach` "the beach pitches"
  - `prom` "the spots on the prom"
  - `funfair` "the funfair rides"
  - `tram` "the tram stops" (q1, p2, f0)
  - `ferry` "the ferry landings" (q5, c4)
- **Lines:**
  - `prom-walk` "the prom from the pier to the funfair" (p0…p4)
  - `pier-walk` "the pier from the gate to the end" (q1…q5)
  - `tram-line` "the tram line from the pier gate to the funfair gate" (q1, p2, f0)

### Example: `beach-huts-10.json`

This uses the engine's RawMap format plus the proposed `display` object (§8.1). I checked it with `node cli/alibi.ts check-map` (result: `ok`), and `generate` produced an Easy case on it at the first attempt and Medium cases at the 8th and 3rd. Both runs wrote to `/tmp`, not the repo.

```json
{
  "id": "beach-huts-10",
  "positions": [
    { "id": "f1", "x": 0, "y": 0, "label": "Dunroamin" },
    { "id": "f2", "x": 1, "y": 0, "label": "Sea View" },
    { "id": "f3", "x": 2, "y": 0, "label": "The Limpet" },
    { "id": "f4", "x": 3, "y": 0, "label": "Bide-a-Wee" },
    { "id": "f5", "x": 4, "y": 0, "label": "Sandy Toes" },
    { "id": "f6", "x": 5, "y": 0, "label": "Puffin" },
    { "id": "b1", "x": 1, "y": 1, "label": "Shellsea" },
    { "id": "b2", "x": 2, "y": 1, "label": "Wits' End" },
    { "id": "b3", "x": 3, "y": 1, "label": "The Nook" },
    { "id": "b4", "x": 4, "y": 1, "label": "Low Tide" }
  ],
  "neighbours": [
    ["f1", "f2"], ["f2", "f3"], ["f3", "f4"], ["f4", "f5"], ["f5", "f6"],
    ["b1", "b2"], ["b2", "b3"], ["b3", "b4"],
    ["f2", "b1"], ["f3", "b2"], ["f4", "b3"], ["f5", "b4"]
  ],
  "groups": {
    "front": ["f1", "f2", "f3", "f4", "f5", "f6"],
    "back": ["b1", "b2", "b3", "b4"],
    "slipway-end": ["f1", "f2", "b1"],
    "cafe-end": ["f5", "f6", "b4"],
    "striped": ["f1", "f3", "f5", "b2", "b4"]
  },
  "lines": {
    "front-row": ["f1", "f2", "f3", "f4", "f5", "f6"],
    "back-row": ["b1", "b2", "b3", "b4"]
  },
  "display": {
    "front": "the front-row huts",
    "back": "the back-row huts",
    "slipway-end": "the huts by the slipway",
    "cafe-end": "the huts by the café",
    "striped": "the striped huts",
    "front-row": "the front row from the slipway to the café",
    "back-row": "the back row from the slipway to the café"
  }
}
```

Against the engine's rules:
- 10 ≤ 20 positions.
- The map is connected: every back hut touches a front hut, and the front row is a chain.
- Every link names a known position.
- Groups are non-empty, have no duplicates, and use no `role:` or `neighbours:` prefix.
- Both lines are paths through linked neighbours.

## 4. Cast

**Roles (8).** Each has a regular plural and an emoji:

| Role | Emoji | Note |
|---|---|---|
| ice cream seller | 🍦 | |
| deckchair attendant | 🏖️ | |
| donkey handler | 🫏 | Unicode 15; fall back to 🐴 |
| fortune teller | 🔮 | |
| lifeguard | 🛟 | |
| rock maker | 🍭 | |
| busker | 🎸 | never a fiddle |
| shrimper | 🦐 | |

The engine's `pluralise` simply adds "s" to every one of them. That's exactly what we want, and a test should pin it.

**Names (69).**
- Rules for the list:
  - first names only, ≤ 7 letters, no two sharing their first three letters
  - no famous characters, no "Sam"
  - nothing that collides with game words (Honest, Rock, Crab)
- Checked by script: 69 unique names, 69 unique 3-letter prefixes, the longest 7 letters.

Aled, Amara, Archie, Asha, Barney, Bea, Bilal, Bronwen, Callum, Cerys, Connie, Cyril, Deepak, Dolores, Dot, Effie, Elsie, Enid, Eric, Fatima, Fergus, Flo, Gus, Gwen, Hamish, Harriet, Hollie, Hugh, Imran, Ivy, Jas, Joyce, Jude, Kai, Keisha, Kofi, Lil, Lorna, Lucas, Mabel, Maeve, Marek, Mo, Nadia, Ned, Niamh, Olu, Ossie, Pearl, Pip, Priya, Raj, Rhys, Rosa, Ruby, Shona, Stan, Sunil, Tariq, Tilly, Tomasz, Ursula, Vic, Wilf, Winnie, Yasmin, Yusuf, Zainab, Zak.

**Display:**
- The card shows the role emoji, then the name, then the role in small type: "🍦 Pearl · ice cream seller".
- The emoji is decoration beside the drawn figure, never a face grid.
- Clue text uses the name only.
- The emoji lookup lives with the cast data. The case file keeps `{ name, role }` unchanged.

## 5. Flavour lines

**Rules:**
- No names, numbers, map words (neighbour, row, between, along) or status words (honest, fiddle, straight).
- Nothing that sounds like evidence.
- Every line fits any role.
- **A case never repeats a line** (§8.4).

1. I've had sand in my shoes since Easter.
2. The gulls know exactly which of us has chips.
3. Best view in Whelk Bay is from the top of the helter-skelter. Don't tell my mum.
4. I'm not saying the tide's late, but it's never been this late.
5. The price of a flake has gone up again and nobody's told me why.
6. If you're after a deckchair, you'll want to be up early.
7. My nan won the knobbly knees contest on this very spot.
8. It's not raining, it's sea spray. Very good for the skin.
9. Somebody's left a bucket on the bandstand. It's been there since lunch.
10. I'd give anything for a cup of tea and a sit-down.
11. The donkeys have the right idea. Lie down, ignore everyone.
12. I'm on my break. I've been on my break for some time.
13. The sea's lovely once you stop feeling your feet.
14. Don't feed the gulls. They'll only bring their friends.
15. I came here for a quiet day and somebody brought a kazoo.
16. Kiss-me-quick hats are back in. You heard it here first.
17. There's a crab under the pier that looks at me funny.
18. Candyfloss for breakfast is allowed on holiday. I checked.
19. I've lost my sunglasses. They're on my head, aren't they.
20. I was promised a tall dark stranger. It was a lamppost.
21. Mind the slipway. It's like glass when the tide's out.
22. I've not sat down since the first tram.
23. If it's windy enough for a windbreak, it's windy enough to go home.
24. Smells like vinegar and sun cream. Perfect.
25. Ask me about the lighthouse. Go on. Nobody ever does.
26. My sandcastle had a moat, a drawbridge and planning permission.
27. The tide's coming in, so I'm going out. For a paddle.
28. Whoever invented the windbreak deserves a statue.
29. I've been coming here since I was knee-high to a whelk.
30. There's a gull on the clock tower who thinks he runs the place.
31. Mustn't grumble. Well, I might, a bit.
32. Pass the sun cream. No, the other sun cream.
33. I'm only here for the rock pools, really.
34. The brass band's warming up. Brace yourself.
35. Fish and chips taste better with a sea view. That's science.
36. Have you tried the whelks? You should. Once.
37. I'm saving this spot for my sister. She'll be here any hour now.
38. The penny falls owe me a fortune.
39. Nobody warned me the donkeys would have opinions.
40. Sun's out, flask's out.
41. I wrote a postcard, then spent the stamp money on doughnuts.
42. You can hear the sea from here when the fruit machines pause for breath.
43. That cloud looks like a pasty. They all do when you're peckish.
44. If the deckchair folds up on you, stay put. Pretend you meant it.

## 6. The crab (working name Sidestep)

**Personality:** wry, unflappable, sideways. The crab never walks straight at a point. It edges towards it. It's on the player's side and is quietly pleased when they get there. It's a shore crab, not a fiddler crab, and is a little touchy about the difference. That gives the mascot one running gag tied to the theme.

**Visual brief for the illustrator**
- **Shape:**
  - a wide, squashed-oval shell, about 1.4 times wider than tall
  - two short eyestalks with big round eyes, which carry most of the expression
  - two equal claws, never one giant one, because fiddler crabs have that
  - six simple legs, read as three tick marks a side
  - a knotted white hanky on the head, the seaside dad's sun hat, which is the signature prop
- **Palette:** three flat colours plus outline, all high-contrast and none needing colour to read:
  - shell: coral #E8603C
  - underside and hanky: sand cream #F6E7C8
  - outline and eyes: deep sea navy #1E2A44
- **24px test:** the silhouette alone (oval, two stalks, two claws) must read as a crab. At 24px the hanky becomes a single cream triangle and the legs may drop.
- **Expressions (8):**
  1. watching (neutral)
  2. sidelong squint (pondering; hint level 1)
  3. claw pointing sideways (hint level 2)
  4. both claws presenting (hint level 3)
  5. shrug, eyestalks drooped (move not proven)
  6. single claw clack (correct mark)
  7. double clack with eyes closed and grinning (solved)
  8. sun-snooze under the hanky (today's case is done)
- **Sizes:** 24, 48, 96 and 256px, plus a 1200×630 share image. The deliverables are a turnaround sheet and the 8 expressions with full rights, animated in-house per [03].

**Hints.** These follow the engine's three levels. The crab names the clue-givers, never shows clue ids, and always gives a reason with an answer. It never makes the mark for the player.
- **Level 1 (look here):**
  - "Have a squint at what Pearl and Raj said. Together, mind."
  - "I'd start with Kofi. Don't ask me why. Well, do, in a minute."
  - "Shona's got something useful to say. Most people do, eventually."
- **Level 2 (these clues settle someone in an area):**
  - "Between them, Pearl and Raj settle somebody in the back-row huts."
  - "Somebody on the shady side is sorted by Kofi's clue. Which one, though?"
  - "Look at the funfair rides. One of them can't hide from Ivy."
- **Level 3 (who, and why):**
  - "Gus is a fiddler. Pearl says there's exactly one among the back-row huts, and everyone else there is already honest."
  - "Ivy's honest. If she were a fiddler, Raj's count would be one too many."
  - "It's Shona, and she's honest. Kofi needs an odd number of fiddlers among his neighbours, and it's already odd without her."

**Reactions**
- **Correct mark:** the clack animation only. A spoken line appears at most once per case, the first time a revealed clue unlocks a new move: "Oh, that's useful."
- **Not proven yet:** a shrug plus the engine's counterexample in words, e.g. "Could be. But Pearl could still be a fiddler and every clue would hold." / "The clues aren't sure yet. Nor am I." / "Nothing says that yet. Try someone the clues have cornered."
- **Solved:** "Sorted. I'll put the kettle on." / "Every fiddler accounted for. Lovely work." / "New case with the morning tide."

**Share card ranks.** Based on hints and moves that weren't proven yet:

| Rank | Emoji | Earned by |
|---|---|---|
| Paddler | 🪣 | used a level-3 hint |
| Rock Pooler | 🐚 | used hints at levels 1–2 only |
| Beachcomber | 🦀 | no hints, but some moves weren't proven yet |
| Pier Perfect | 🎡 | no hints and no moves that weren't proven yet |

Sketch of the share card:

```
Whelkwise · Case 112 · Thursday (Hard)
🐚 Rock Pooler
Sorted in 9:42 · 1 hint · 0 not proven yet
🔥 6-day streak
whelkwise.com
```

Words sit beside every emoji, so no legend is needed.

**The crab must never:**
- interrupt a move or pop up unasked outside its corner
- comment on every move
- mention a broken streak or "miss you" in emails
- give an answer without the reason
- mark for the player
- cover the board
- mock the player
- play a sound by default
- be drawn as a fiddler crab

**Mascot name: open decision.** "Sidestep" conflicts with an existing cartoon crab (Maggie and the Ferocious Beast) and sits close to Nintendo's "Sidestepper" crab enemy. Several apps and a Steam game also use the word. Alternatives, each needing the same naming check:
- **Pinch:** crabs pinch, and "pinched" means nicked, so it's a crab who catches pinchers. One syllable, easy to say.
- **Shuffle:** names the sideways walk the hint style is built on. Friendly and works in "Ask Shuffle".
- **Winkle:** a seaside shellfish, and to "winkle out" the truth is exactly what it does.
- **Clem:** short for clement, as in clement weather. Calm, unflappable and very British.

## 7. Weekly variety

| Day | Engine label (`BY_WEEKDAY`) | Map | Size |
|---|---|---|---|
| Mon | Easy | Beach Huts | 10 |
| Tue | Medium | Crazy Golf | 12 |
| Wed | Medium | The Pier | 14 |
| Thu | Hard | The Harbour | 15 |
| Fri | Hard | The Funfair | 16 |
| Sat | Expert | The Promenade | 18 |
| Sun | Fiendish | Bank Holiday Seafront | 20 |

Size grows with difficulty, and the Sunday map is the least grid-like (tram and ferry links). The roster draws `max(2, size/5)` roles, so Monday has 2 roles and Sunday has 4. Adding a second map per weekday is a later option once the first months feel stale.

## 8. Engine changes

Each item is minimal. None changes the logic, the case-file format or the clue kinds.

1. **Display names in maps.**
   - Add `display: Record<string, string>` to `RawMap` and `MapDef`.
   - `validateMap` requires an entry for every group and line key, and checks each entry matches `^the [a-z]` and contains no digits.
   - `text.ts` `groupName` uses `map.display[id]` for map groups, and `between` uses `map.display[clue.line]`. `renderClue` already receives `map`.
   - Add `display` to the two test maps.
   - Files: `engine/src/map.ts`, `engine/src/text.ts`, `engine/maps/rect-5x4.json`, `engine/maps/round-table-10.json`, `engine/test/map.test.ts`, `engine/test/text.test.ts`.
2. **Status vocabulary and templates.**
   - Replace `counted()` with a lookup from the §2 vocabulary table.
   - Replace `TEMPLATES` with the §2 set, including the n = 1 and n ≥ 2 split for `memberOfCount`.
   - Add tests that render every template at n = 0, 1 and 2, and assert that "innocent", "guilty" and "straight" never appear.
   - Files: `engine/src/text.ts`, `engine/test/text.test.ts`.
3. **Real cast.**
   - Replace `engine/src/placeholder-cast.ts` with `engine/src/whelk-bay.ts`, exporting `NAMES`, `ROLES` (with emoji), `FLAVOUR` and `SCHEDULE` (§7).
   - Tests check:
     - names are unique, 3-letter prefixes are unique, there are at least 60
     - every role's plural equals role + "s"
     - there are at least 20 flavour lines and none contains a banned word
   - Files: new `engine/src/whelk-bay.ts`, `engine/cli/alibi.ts` (import), new `engine/test/whelk-bay.test.ts`. Delete `placeholder-cast.ts`.
4. **Flavour without repeats.**
   - In `generate.ts`, shuffle `FLAVOUR` once per attempt and take lines in order, instead of `rng.pick` (the committed 2026-12-14 case repeats a line three times).
   - Pass the list in through `GenerateOptions`, like names and roles.
   - Add a property test: no case repeats a flavour line.
   - Files: `engine/src/generate.ts`, `engine/test/generate.test.ts`.
5. **New map files.**
   - Add the 7 JSON files from §3 to `engine/maps/`.
   - Add a test that runs `validateMap` on every file in the folder.
   - Files: `engine/maps/*.json`, `engine/test/map.test.ts`.
6. **Weekday map choice.**
   - `generate` takes `--maps <dir>` and picks the map from `SCHEDULE` by weekday. `--map` stays as an override.
   - Files: `engine/cli/alibi.ts`, `engine/test/cli.test.ts`.
7. **Regenerate `cases/`.**
   - Delete the seven placeholder cases (2026-12-14 to 2026-12-20, on `rect-5x4`).
   - Regenerate them with the schedule.
   - `engine/test/cases.test.ts` then verifies them unchanged.

**Merge danger:**
- Items 1–6 are two-way doors.
- Item 7 rewrites committed cases, which is safe now because none has been released. After launch, released cases must never be regenerated.
- The `display` keys protect ids from copy edits.

## 9. Name: open decision

The game's title is open while the naming check finishes. **Constraint: the name must come from this world** (seaside, whelks, crabs, piers), must not use "fiddle" (it reads as violin or fraud), and must not be "Alibi".

**Current front-runner: "Whelkwise".** Its domains are free and no conflicts were found. **Whelk Bay** stays the in-world place name either way. The mascot's name is a separate open decision (§6).

## 10. Left to the builder

- The art: map drawing style, link drawings, the mark icons, and the crab's animation (e.g. Rive).
- Final coordinates and labels for maps 2–7. Run `check-map` on each, and generate a few weeks per map to confirm each hits its weekday label. Change groups if one doesn't.
- The wording that turns the engine's counterexample and proof into level-3 and "not proven yet" sentences, following the §6 examples.
- Share card layout, rank thresholds after playtest, and the 🫏 fallback.
- The tutorial script (it may use a cut-down Beach Huts with 8 huts).
- Whether flavour lines should also avoid repeats across a week.

## Settled after review (decisions, 2026-12-10)

These were made by the controller after the user handed over all decisions. Where they conflict with anything earlier in this document, they win.

1. **Names:**
   - **Game title: Whelkwise.** All its domains are free and no conflicts were found (`docs/research/04-naming.md`).
   - **Whelk Bay** is the in-world place.
   - **Mascot: Clem the crab.** "Sidestep" clashes with an existing cartoon crab and with Nintendo's "Sidestepper". Of the alternatives, "Winkle" is British slang, and "Pinch" and "Shuffle" are generic or already used.
2. **Everyone tells the truth, fiddlers included.** This is the engine's unchanged rule: every clue is true of the answer, whoever says it. The Fiddler icon must **not** suggest lying, so no crossed fingers. Use a plain mark: Honest gets a ✓ in a circle, and Fiddler gets a ✗ in a circle, always with the word beside it. The tutorial states it plainly: "Everyone here tells the truth, even the fiddlers."
3. **Clues know who's speaking.**
   - `renderClue` gains an optional last parameter, `speaker?: number` (the position the clue is attached to).
   - When the clue is about the speaker, it uses first-person variants:
     - `countNeighbours` with person = speaker: "My neighbours…"
     - `memberOfCount`: "I'm one of…"
     - `between` with the speaker as an endpoint: "Between me and Gus…"
   - Otherwise it uses the third-person templates. First-person flourishes ("I'd swear to it") are fine in third-person clues, because the speaker is still the one talking.
   - The generator and the CLI pass the speaker. Old callers without one keep the third-person text.
4. **When a map counts as done.** Generate 8 consecutive date seeds at the map's weekday label. The map is accepted if **at least 7 of 8 succeed within 200 attempts and every case generates in under 30 s** on the dev laptop. If it fails, adjust in this order:
   1. groups
   2. links
   3. size, within ±2 positions
   4. reassigning which weekday uses the map

   A lower difficulty label for a weekday, or a missing day, is **not** acceptable. Never loosen the verifier.
5. **Incomplete map details are the builder's to design**, within these rules:
   - Links inside a zone are simple chains in natural walking order, plus the cross-zone links stated above.
   - Each named zone's group is the whole zone.
   - Lines follow a zone's natural path.

   The final JSON is the record. Acceptance is `check-map` plus rule 4.
6. **Scope split between this plan and the web plan:**
   - **This plan (engine):** §8 changes, plus **`engine/src/whelk-bay.ts`**, which exports the shared setting data:
     - vocabulary (Honest/Fiddler, singular and plural forms)
     - roles with emoji
     - the cast name list
     - flavour lines
     - `BANNED_WORDS`

     It replaces `placeholder-cast.ts`.
   - **The web plan:** Clem's hint lines, reactions, rank names and the share-card format. These live in `web/src/copy/`.
   - **UI wording** for a blocked move is "**Not proven yet**", from this document. The web document's share card shows the title **Whelkwise**, this document's rank names (Paddler → Rock Pooler → Beachcomber → Pier Perfect), and squares with no word for blocked moves.
7. **One list of banned words:**
   - `BANNED_WORDS` in `engine/src/whelk-bay.ts` is matched **as whole words, ignoring case**, so "row" doesn't flag "borrow".
   - One engine test checks all clue templates, rendered at many seeds, and every flavour line against it.
   - The web tests reuse the same list for UI copy.

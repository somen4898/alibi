# Design references: Whelkwise game screens

Research pass by `web-effects-library` (2026-12-10), for app UI (Operate mode): a calm, seaside, daily-puzzle phone game. Motion stays calm; no 3D, no smooth-scroll libraries. Read PRODUCT.md first; DESIGN.md is the authority on look. Borrow principles, never identity, logos, art or copy.

## Style references (overall look)

1. **Tom Purvis, LNER "East Coast Joys" posters (1923–43)** — [Wikipedia](https://en.wikipedia.org/wiki/Tom_Purvis), [V&A](https://collections.vam.ac.uk/item/O746475/east-coast-by-lner-the-poster-tom-purvis/)
   - Borrow: large blocks of **flat colour fitted together like a jigsaw**, no gradients, detail removed so shapes read at a distance. This is how Clem (three flat colours plus outline) and the map art should feel: a sunny postcard, made of shapes.
   - Borrow: a strong horizon. Sea as a flat band at the top of the board, sand below.
   - Don't copy: any poster composition, figure, lettering or the LNER wordmark. No faux-vintage grain, distressing or sepia.
2. **Refero Styles: Steep, "serif analytics on warm paper"** — [styles.refero.design/style/75fdb89f…](https://styles.refero.design/style/75fdb89f-ca64-41b3-af36-7a78bd09448e)
   - Borrow: a warm, near-flat canvas with **one** rationed warm accent; content surfaces stay flat, only floating things (the move sheet) get elevation.
   - Don't copy: its hairline borders (our surfaces are borderless and control boundaries are 2px; DESIGN.md), its near-monochrome palette (ours is sand, sea and coral), pill-everything buttons, editorial display sizes (a phone game has no 90px headings).
3. **Refero Styles: Notion, "warm paper notebook"** — [styles.refero.design/style/2bf4c61f…](https://styles.refero.design/style/2bf4c61f-de10-4614-ba1b-20c0453bd2a9)
   - Borrow: colour as punctuation, not decoration; text hierarchy by weight and alpha of one ink; 4px spacing base; 200ms ease for state changes, with springier character motion reserved for the mascot only.
   - Don't copy: its decorative character doodles (Clem is the only character mark and he carries meaning), its blue CTA.

## Pattern references (the board and the game screen)

4. **Mini Metro (Dinosaur Polo Club)** — [Wikipedia](https://en.wikipedia.org/wiki/Mini_Metro_(video_game)), [Mechanics of Magic analysis](https://mechanicsofmagic.com/2023/04/22/visual-design-of-games-mini-metro/), [Can I Play That? review](https://caniplaythat.com/2019/12/28/visually-impaired-game-review-mini-metro/)
   - Borrow: a **map, not a grid**. Places are nodes, links are drawn lines on a calm ground, and categories are told apart by **shape first, colour second**. Secondary info lives at the edges, out of the map.
   - Learn from its failure: the accessibility review found shapes "the size of my fingernail" and colours that can't change. Our nodes are 44px+ targets with visible names, and high contrast is a setting.
   - Don't copy: transit-line colour coding, its station shape set or its typeface.
5. **NYT Connections / Strands** — [Connections overview](https://grokipedia.com/page/The_New_York_Times_Connections), [Strands overview](https://www.trendhunter.com/trends/nyt-strands-puzzle)
   - Borrow: a single daily title at the top, everything on one phone screen, a quiet chrome so the puzzle is the brightest thing; found/locked state is shown persistently in place.
   - Don't copy: colour-only difficulty coding (yellow/green/blue/purple), their tiles or typography.

## Explicitly avoided (anti-references)

- **Clues by Sam:** its grid of cards with emoji faces, its card layout and colour scheme (trade dress risk, `docs/research/02` §4b). Our people sit on a drawn map of huts, kiosks and boats, not in a card grid, and are never drawn as emoji faces.
- **Murdle:** noir portraits, dark detective palette, suspect/weapon/location icon set. Whelkwise is daylight: no black canvases, no trench coats, no magnifying-glass clichés.
- Generic "cosy game" tropes: pastel candy gradients, glassmorphism, confetti bursts, bouncing UI.

## Motion and effects (from the library)

- App UI tier: **CSS transitions only**, 0 kB. No Lenis, GSAP, Vanta or three.js on game screens. Motion (motion.dev `animate`) stays optional for the later after-solve replay only.
- One signature moment, not ten: the **clue reveal** after a proven mark (a short fade/slide of the clue line) and Clem's expression swap. Both drop to an instant change under reduce motion.

Chosen because: Purvis gives the seaside world a flat, legible, British look that is ours and not a competitor's; Steep and Notion set the calm warm-paper app chrome; Mini Metro proves a map-of-shapes board reads at a glance; NYT shows the one-screen daily ritual.

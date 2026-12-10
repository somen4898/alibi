# 05 Front-end stack recon

Written 2026-12-10. Versions from `npm view` today. "(unverified)" marks anything I could not confirm against a primary source.

## 1. Framework options

Engine facts: dependency-free TS, `.ts` import extensions, `erasableSyntaxOnly`, ESM, `engine/package.json` pins vitest 5.1.2, playwright 1.65.2, TypeScript 7.0.2.

Importing the engine: I built a throwaway Vite 8 project whose `main.ts` does `import {x} from "./a.ts"` with `allowImportingTsExtensions` and `erasableSyntaxOnly` set. It built cleanly (0.88 kB output). Vite transpiles TS with esbuild/oxc and does not type-check, so run `tsc --noEmit` separately (engine already has `npm run typecheck`). Astro, SvelteKit and Vitest all run on Vite, so the same applies. Import the engine as a sibling path or an npm workspace. Keep it out of any `node_modules` copy so the `.ts` extensions are left alone.

| Option | Version (npm) | Runtime ballpark | Fit | Python-dev learning curve |
|---|---|---|---|---|
| Vite + React | react 19.3.1; vite 8.4.2 | react-dom is the heaviest option here (unpacked 8.0 MB; gzipped runtime roughly 50-60 kB, unverified) | Fine, but the most ceremony (hooks rules, effects, memo) | Steepest |
| Vite + Svelte 5 | svelte 5.60.2 | Compiler-based; small runtime, a few kB gzipped for small apps (unverified) | Excellent. Reactive `$state` over the engine's game state, SVG in templates | Gentlest: HTML-like templates, plain-looking variables |
| Vite + Solid | solid-js 2.0.5 | Small (unpacked 0.9 MB) | Good, but 2.0 is new and the ecosystem is thinner | Medium; React-like JSX with different reactivity rules |
| Astro islands | astro 7.5.0 | Zero JS by default, plus the island's framework | Poor fit. The app is one interactive screen, so there is no content site to optimise | Extra concepts for no gain |
| Vanilla TS + lit-html | lit-html 3.3.3 | About 3-5 kB (unverified) | Works; you hand-roll state, routing and focus management | Low framework load, but more boilerplate to own |

Ecosystem for accessibility and animation: React is largest (Radix, React Aria, Motion). Svelte works with Motion (framework-agnostic, `animate()`), Rive's plain JS runtime, and has built-in compile-time a11y warnings. Svelte's `bits-ui`/`melt-ui` cover dialogs and similar (unverified in detail).

Testing: Vitest 5.1.2 is already in the engine. Testing Library has `@testing-library/react` 16.3.3 and `@testing-library/svelte` 5.4.2. Playwright 1.65.2 is already a dev dependency and covers keyboard play, mobile viewport emulation and reduced-motion (`emulateMedia`). Component tests are useful, but the stronger value is Playwright against the built site.

**Recommendation: Vite + Svelte 5 (plain Vite SPA, not SvelteKit).** Reasons: least code and syntax for a single SVG board plus about four screens; reactive state maps onto the engine's immutable game state; compiler a11y lint; small bundle; Vitest and Playwright are already in the repo. Tradeoff: a smaller job market and fewer ready-made components than React. If the developer later wants React skills for hiring or ecosystem, that is the only strong reason to pick React. Reject Astro: no content pages to justify it.

## 2. Board rendering: SVG, not canvas

For 20 or fewer positions with drawn links, use inline SVG:
- Each position is a real DOM element. Make each a `<g role="button" tabindex="0" aria-label="Felix, undecided">` with an enlarged transparent hit circle (at least 44 CSS px after the viewBox scale). Links are `<line>` elements with `aria-hidden`. Keyboard order follows DOM order; add arrow-key navigation along the neighbour links as an enhancement.
- State is conveyed by shape, icon and text, not colour alone (tick or cross glyph, plus the accessible name).
- Scales crisply with a `viewBox`. CSS transitions and Motion can animate individual nodes. Playwright can select nodes by role.
- Canvas has no DOM semantics. You would have to build a parallel accessibility tree. Its only advantage is thousands of objects, which does not apply.
- Alternative: use HTML `<button>` elements absolutely positioned over an SVG line layer. This gives native focus and activation for free, at the cost of syncing coordinates. Worth considering if SVG focus rings behave poorly on iOS Safari (unverified).

## 3. Animation

- Prefer CSS transitions and `@media (prefers-reduced-motion: reduce)` for state changes (mark, shake, reveal). It costs 0 kB.
- Motion (motion.dev) 15.0.2, MIT. Per its docs, `animate` mini is 3.3 kB gzipped (WAAPI only) and the hybrid is 23 kB; the React `motion` component is about 33 kB, or about 5 kB initial with `LazyMotion` + `m` ([bundle size docs](https://motion.dev/docs/react-reduce-bundle-size)). Use it only if you need sequences, springs or the replay timeline. For Svelte, import `animate` from `motion` directly. Worth adding for the after-solve replay; not needed for the MVP.
- Rive: `@rive-app/canvas-lite` 2.59.0, MIT. Package contains `rive.wasm` of 923 kB raw (about 380 kB gzipped, measured with `gzip -9`) plus about 132 kB gzipped JS (also measured). That is heavy next to the rest of the app. Rive says its runtimes are "open source under the MIT license" with no royalties or runtime fees. The free plan allows shipping what you make, but exports show a Rive splash screen and paid plans remove it ([rive.app/pricing](https://rive.app/pricing); page is fetched summary, check the exact terms before committing). Plan: lazy-load Rive after first paint, only on screens with the mascot, and keep a static SVG/CSS fallback (needed anyway for reduced motion). A lighter alternative is a hand-made SVG mascot animated with CSS (no runtime cost); decide when art exists.

## 4. Free static hosting for a private GitHub repo

| Host | Private repo on free plan | Limits | Commercial use |
|---|---|---|---|
| Cloudflare Workers static assets (Pages still exists but Cloudflare says "For new static sites and full-stack applications, start with Cloudflare Workers" - [Pages docs](https://developers.cloudflare.com/pages/)) | Docs page does not mention repo visibility (unverified). Fallback that avoids the question: `wrangler deploy` from GitHub Actions, which works with any repo | "Requests to static assets are free and unlimited" ([billing](https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/)). Free plan: 20,000 files per version, 25 MiB per file ([limits](https://developers.cloudflare.com/workers/platform/limits/)). Whether asset hits count toward the 100k/day Worker request cap: page does not say | Cloudflare terms not checked (unverified); none of the fetched pages restrict commercial use |
| Vercel Hobby | Private repos connect (not re-verified today) | 100 GB Fast Data Transfer, 1M CDN requests, 100 deployments/day, 50 domains/project ([Hobby plan](https://vercel.com/docs/plans/hobby)). Exceeding limits can pause the team for about 30 days | Terms section 4: "You shall only use the Services under a Hobby plan for your personal or non-commercial use." No definition of commercial in the terms ([vercel.com/legal/terms](https://vercel.com/legal/terms)). Third-party sources say the old fair-use page defined it as any financial gain; that page no longer has the text (unverified). Ads, sponsorship or a paid tier would put you at risk |
| Netlify Free | Page does not say (unverified) | 300 credits/month, bandwidth costs 20 credits per GB ([pricing](https://www.netlify.com/pricing/)); page says nothing on commercial use | Not stated on the page |
| GitHub Pages | No on GitHub Free: "If the account that owns the repository uses GitHub Free ... the repository must be public." Private repos need Pro, Team or Enterprise ([creating a site](https://docs.github.com/en/pages/getting-started-with-github-pages/creating-a-github-pages-site)). The site is public even when the repo is private | 1 GB site, soft 100 GB/month bandwidth, soft 10 builds/hour ([limits](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits)) | Not checked |

Custom domains: all four support them; I did not verify per-host free-plan limits other than Vercel's 50 per project.

**Recommendation: Cloudflare (Workers static assets) deployed from GitHub Actions or Cloudflare's git integration.** Unlimited free static requests, no non-commercial clause on the pages read, handles a private repo via CI if the git integration will not. Verify the git-integration/private-repo behaviour on first setup. Avoid Vercel Hobby if the project may ever carry ads, sponsorship or a paid tier. GitHub Pages is out unless you pay for Pro or make the repo public.

## 5. Daily case delivery without a backend

Today's cases are about 6 kB each (42,794 bytes for 7 files, uncompressed), so size is not a concern. Bundling a year would be about 2 MB raw, less compressed.

- **Bundle all vs fetch `/cases/<date>.json`:** fetch per day. It keeps the JS bundle small, lets you add cases without rebuilding the app, and works with service worker caching. Bundling all cases is simplest but ships everything in the JS.
- **Hiding future cases:** a static site cannot hide data it serves. Anything fetchable by URL can be fetched by anyone who guesses `/cases/2026-12-15.json`, and the file is the solution (it contains `answer`). Options, honest ranking:
  1. **Publish just-in-time:** a scheduled GitHub Action (cron, UTC) builds and deploys a site containing only cases up to today. Future cases stay in the private repo. This truly hides them, but needs a deploy per day. Cron is not exact (can be delayed; unverified), so deploy a little before the release time and gate in the client.
  2. **Obscure filenames:** use an unguessable path (a hash of date plus a secret). It stops casual guessing but not a determined person who reads the manifest. Weak.
  3. **Encrypt future cases** with a per-day key released on the day. Needs somewhere to publish keys, so it is effectively a backend. Defer to Supabase.
  4. **Accept it in MVP:** cheating costs only the cheater's own enjoyment; there is no leaderboard yet. Fine for an MVP, not once there is competition.
  Recommendation: option 1 for the MVP (cheap, and the repo is already private), with option 4 as the fallback.
- **Timezone for "today":** pick one release timezone (Europe/London, so midnight UK). Compute the date with `new Intl.DateTimeFormat("en-CA", {timeZone: "Europe/London"}).format(new Date())`, which gives `YYYY-MM-DD` and handles BST. The player's local midnight differs from release time. Say so in the UI ("new case at midnight UK time"). Clock tampering is possible and unimportant for the MVP. Store streak by case date, not by wall-clock time. Check the format for locales in a test (unverified in all locales).

## 6. PWA basics for the MVP

- **Installable:** a `manifest.webmanifest` (name, `start_url`, `display: standalone`, 192 and 512 px icons, maskable icon, theme colour) plus HTTPS. Add `apple-touch-icon` for iOS.
- **Offline today's case:** a small service worker that precaches the app shell and caches the current case JSON on fetch (stale-while-revalidate). `vite-plugin-pwa` is at 2.0.0 (npm); I did not verify its compatibility with Vite 8 or Svelte. A hand-written 40-line service worker is a reasonable alternative and avoids the dependency. Always version the cache and delete old caches on `activate`.
- **iOS caveats:**
  - Safari has no `beforeinstallprompt` and no install-prompt API; the user must use Share > Add to Home Screen, so show a short instruction (search-result summary; unverified against Apple docs).
  - WebKit's ITP deletes script-writable storage (IndexedDB, localStorage, service worker registrations and caches) "after seven days of Safari use without user interaction on the site". Home Screen web apps are exempt and keep their own counter ([WebKit blog](https://webkit.org/blog/10218/full-third-party-cookie-blocking-and-more/)). So a streak in localStorage can be wiped for a casual Safari user who skips a week. This matters for a streak game. Mitigation: prompt install, export/import of streak data, and later Supabase accounts.
  - An installed iOS web app has separate storage from Safari, so the streak does not carry over on install (search-result summary; unverified against a primary source).
  - Web push needs installation on iOS (16.4+) (summary; unverified). Not an MVP feature.
- Skip push, background sync and an update-toast beyond the minimum for the MVP.

## Summary of unverified items
Gzipped runtime sizes for React/Svelte/lit-html; Cloudflare private-repo git integration and terms; Netlify private-repo and commercial terms; Vercel private repo; `vite-plugin-pwa` 2.0 with Vite 8; GitHub Actions cron punctuality; iOS install and push specifics.

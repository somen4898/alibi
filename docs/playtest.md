# Playtest

A short, observed session with one player. The facilitator watches and writes; they do not teach.

## Setup

- Put the phone and the laptop on the same Wi-Fi.
- On the laptop, run `npm run dev:lan` in `web/`. Vite prints a Network URL on startup; open that one on the phone (it looks like `https://<LAN-IP>:5173`) and accept the self-signed certificate warning.
- If the phone can't connect, the laptop's firewall may need to allow the port. If 5173 is taken, Vite picks another port, so use the port it prints.
- Storage is per origin, so the phone keeps its own data, separate from the laptop's.
- Start each session with Settings → Reset my data.

### Choosing the case

- Before launch (2026-12-14), or if no case exists for today, open `https://<LAN-IP>:5173/?date=2026-12-14` (Monday, Easy) for a first-timer. Use a later date for harder days.
- `?date=` works only on the dev server and uses separate `whelkwise-dev` storage. Settings → Reset my data clears that namespace when the page was opened with `?date=`.

### Facilitator basics

- Allow about 15 to 20 minutes per player.
- Don't help when they're stuck. Note it on the sheet.
- Ask permission before any screen or audio recording.
- Name files per player.

## Script

Say only this. Nothing that teaches the rules.

1. "Open the game and do whatever feels natural."
2. After the tutorial: "What does Fiddler mean?" You ask this again at the end, on purpose: the two answers are a before and after.
3. "Play today's case. Think aloud."
4. "Share your result as you would with a friend."

## Observation sheet

| Time | Moment | What they did | What they said | Notes |
| --- | --- | --- | --- | --- |
|  | Warm-up offer shown / accepted |  |  |  |
|  | First clue tap |  |  |  |
|  | First mark |  |  |  |
|  | First Not proven yet |  |  |  |
|  | Why not? used |  |  |  |
|  | Each Ask Clem |  |  |  |
|  | Solve |  |  |  |
|  | Share |  |  |  |

The warm-up offer appears only when today's case is Hard or above and the player has never solved a case. The facilitator doesn't explain it.

## Questions after

- "What does Fiddler mean?"
- "Did anything feel like it gave the answer away?"
- "Did you want to make notes or pencil marks?" (the known gap: there is no notes mode yet)
- "Would you come back tomorrow? Why or why not?"

## After the session

In Settings, choose Export event log. Save it to an absolute folder outside the repo, for example `~/whelkwise-playtests/<date>-<initials>.json`, and keep the filled sheet with it.

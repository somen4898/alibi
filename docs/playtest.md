# Playtest

A short, observed session with one player. The facilitator watches and writes; they do not teach.

## Setup

- Put the phone and the laptop on the same Wi-Fi.
- On the laptop, run `npm run dev:lan` in `web/`. Open the `https://<LAN-IP>:5173` URL on the phone and accept the self-signed certificate warning.
- Storage is per origin, so the phone keeps its own data, separate from the laptop's.
- Start each session with Settings → Reset my data.

## Script

Say only this. Nothing that teaches the rules.

1. "Open the game and do whatever feels natural."
2. After the tutorial: "What does Fiddler mean?"
3. "Play today's case. Think aloud."
4. "Share your result as you would with a friend."

## Observation sheet

| Time | Moment | What they did | What they said | Notes |
| --- | --- | --- | --- | --- |
|  | First clue tap |  |  |  |
|  | First mark |  |  |  |
|  | First Not proven yet |  |  |  |
|  | Why not? used |  |  |  |
|  | Each Ask Clem |  |  |  |
|  | Solve |  |  |  |
|  | Share |  |  |  |

## Questions after

- "What does Fiddler mean?"
- "Did anything feel like it gave the answer away?"
- "Did you want to make notes or pencil marks?" (the known gap: there is no notes mode yet)
- "Would you come back tomorrow? Why or why not?"

## After the session

In Settings, choose Export event log. Save it as `playtests/<date>-<initials>.json` outside the repo, and keep the filled sheet with it.

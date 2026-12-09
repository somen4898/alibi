# Move-check benchmark (6x CPU throttle)

Run `npm run bench` in `engine/`. Gate: every median <= 50 ms.

- Date: 2026-12-09
- Machine: Darwin Somens-MacBook-Pro.local 27.2.0 Darwin Kernel Version 27.2.0: Wed Oct 14 23:47:21 PDT 2026; root:xnu-13432.41.4~25/RELEASE_ARM64_T6030 arm64
- Node: v26.13.1 (bench driver); page runs in Playwright 1.65.2 Chromium headless shell 159.0.8154.6
- Throttle: `Emulation.setCPUThrottlingRate` rate 6
- Map: rect-5x4 (20 positions), only position 0 known (innocent), median of 20 `analyse` calls after one warm-up

| Scenario | Median (ms) |
| --- | --- |
| 1 clue (countInGroup edges; 18304 consistent assignments) | 19.8 |
| 3 clues | 29.6 |
| 6 clues | 29.9 |

Result: PASS (all <= 50 ms).

Real-phone confirmation is pending (the user runs it).

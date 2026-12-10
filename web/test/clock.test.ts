import { describe, expect, it } from "vitest";
import { pauseClock, readClock, startClock, stoppedClock } from "../src/lib/clock.ts";

describe("clock", () => {
  it("counts only while running", () => {
    let c = startClock(stoppedClock(), 1000);
    expect(readClock(c, 4000)).toBe(3000);
    c = pauseClock(c, 4000);
    expect(readClock(c, 9000)).toBe(3000);
    c = startClock(c, 10000);
    expect(readClock(c, 12000)).toBe(5000);
  });
  it("starting twice does not reset since", () => {
    const c = startClock(startClock(stoppedClock(), 1000), 3000);
    expect(readClock(c, 4000)).toBe(3000);
  });
  it("resumes from a given elapsed", () => {
    expect(readClock(startClock(stoppedClock(2000), 100), 600)).toBe(2500);
  });
  it("clock never goes backwards", () => {
    const c = startClock(stoppedClock(700), 5000);
    expect(readClock(c, 4000)).toBe(700);
    expect(pauseClock(c, 4000).elapsedMs).toBe(700);
  });
  it("ignores a non-finite now", () => {
    const c = startClock(stoppedClock(700), 5000);
    expect(readClock(c, Number.NaN)).toBe(700);
  });
});

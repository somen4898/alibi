import { bit } from "./bits.ts";
import { analyse, provable } from "./check.ts";
import type { Compiled } from "./clue.ts";
import { easiestStep } from "./ladder.ts";
import type { Step, VisibleClue } from "./ladder.ts";

export type Label = "Easy" | "Medium" | "Hard" | "Expert" | "Fiendish";
export type Puzzle = { size: number; answer: number; start: number[]; clues: Map<number, Compiled> };
export type Metrics = {
  steps: number;
  maxLevel: 1 | 2 | 3;
  level2Steps: number;
  level3Steps: number;
  onlyOneMoveSteps: number;
};

export function replay(p: Puzzle): { completed: boolean; steps: Step[]; metrics: Metrics } {
  const full = p.size >= 32 ? 0xffffffff : ((1 << p.size) - 1) >>> 0;
  const visible: VisibleClue[] = [];
  const reveal = (pos: number): void => {
    const compiled = p.clues.get(pos);
    if (compiled) visible.push({ id: String(pos), compiled });
  };
  let known = 0;
  for (const pos of p.start) {
    known = (known | bit(pos)) >>> 0;
    reveal(pos);
  }
  const knowledge = () => ({ known, guilty: (p.answer & known) >>> 0 });

  const steps: Step[] = [];
  let onlyOneMoveSteps = 0;
  let completed = true;
  while (known !== full) {
    const k = knowledge();
    const step = easiestStep(p.size, visible, k);
    if (step === null) {
      completed = false;
      break;
    }
    if (visible.length > 0 && provable(analyse(p.size, visible.map((v) => v.compiled), k)).length === 1)
      onlyOneMoveSteps++;
    steps.push(step);
    known = (known | bit(step.pos)) >>> 0;
    reveal(step.pos);
  }

  const count = (level: number) => steps.filter((s) => s.level === level).length;
  const maxLevel = steps.reduce<1 | 2 | 3>((m, s) => (s.level > m ? s.level : m), 1);
  return {
    completed,
    steps,
    metrics: {
      steps: steps.length,
      maxLevel,
      level2Steps: count(2),
      level3Steps: count(3),
      onlyOneMoveSteps,
    },
  };
}

export function rate(m: Metrics): Label {
  if (m.maxLevel === 1) return "Easy";
  if (m.maxLevel === 2) return m.level2Steps <= 3 ? "Medium" : "Hard";
  return m.level3Steps <= 2 ? "Expert" : "Fiendish";
}

const BY_WEEKDAY: Label[] = ["Fiendish", "Easy", "Medium", "Medium", "Hard", "Hard", "Expert"];

export function labelForWeekday(isoDate: string): Label {
  return BY_WEEKDAY[new Date(`${isoDate}T00:00:00Z`).getUTCDay()]!;
}

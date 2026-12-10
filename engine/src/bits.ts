export function popcount(x: number): number {
  let v = x >>> 0;
  let n = 0;
  while (v !== 0) {
    v &= v - 1;
    n++;
  }
  return n;
}

export function bit(i: number): number {
  return (1 << i) >>> 0;
}

export function maskOf(indices: number[]): number {
  let m = 0;
  for (const i of indices) m |= 1 << i;
  return m >>> 0;
}

export function indicesOf(mask: number): number[] {
  const out: number[] = [];
  for (let i = 0; i < 32; i++) if ((mask >>> i) & 1) out.push(i);
  return out;
}

/** Visits every submask of `mask`, including 0 and `mask` itself. */
export function forEachSubmask(mask: number, fn: (s: number) => void): void {
  let s = mask >>> 0;
  for (;;) {
    fn(s);
    if (s === 0) return;
    s = ((s - 1) & mask) >>> 0;
  }
}

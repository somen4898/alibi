/** The one motion gate. Svelte `transition:`/`animate:` durations must be `reduced() ? 0 : ms`. */
export function reduced(): boolean {
  return document.documentElement.dataset.motion === "reduce";
}

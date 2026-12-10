export const live = $state({ text: "" });

/** Announce a complete phrase through the app's single status region. Repeats re-announce. */
export function announce(text: string): void {
  live.text = "";
  setTimeout(() => {
    live.text = text;
  }, 0);
}

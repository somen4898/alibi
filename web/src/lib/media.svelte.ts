/** A reactive `matchMedia(query).matches`, updated on change. Call during component init. */
export function mediaMatches(query: string): { readonly current: boolean } {
  const mq = window.matchMedia(query);
  let current = $state(mq.matches);
  $effect(() => {
    const update = () => (current = mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  });
  return {
    get current() {
      return current;
    },
  };
}

import "@testing-library/jest-dom/vitest";

// jsdom has no ResizeObserver, which Svelte's bind:clientWidth needs.
globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
};

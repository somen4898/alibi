import "@fontsource-variable/bricolage-grotesque";
import "@fontsource-variable/atkinson-hyperlegible-next";
import "./app.css";
import { mount } from "svelte";
import App from "./App.svelte";

function safeStorage(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

mount(App, {
  target: document.getElementById("app")!,
  props: {
    now: () => new Date(),
    fetchFn: fetch.bind(globalThis),
    storage: safeStorage(),
    search: location.search,
    dev: import.meta.env.DEV,
  },
});

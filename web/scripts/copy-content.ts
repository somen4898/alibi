import { cpSync, mkdirSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const webRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const jsonFiles = (dir: string): string[] => readdirSync(dir).filter((f) => f.endsWith(".json"));

const copyAll = (from: string, to: string): string[] => {
  rmSync(to, { recursive: true, force: true });
  mkdirSync(to, { recursive: true });
  const files = jsonFiles(from);
  for (const f of files) cpSync(join(from, f), join(to, f));
  return files;
};

const cases = copyAll(join(webRoot, "../cases"), join(webRoot, "public/cases"));
copyAll(join(webRoot, "../engine/maps"), join(webRoot, "public/maps"));

const ids = cases
  .map((f) => f.slice(0, -".json".length))
  .filter((id) => /^\d{4}-\d{2}-\d{2}$/.test(id))
  .sort();
writeFileSync(join(webRoot, "public/cases/index.json"), JSON.stringify(ids));

import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

// The /api/yahoo/* response cache keys only on CACHE_KEY_PARAMS. A route that reads
// a query param missing from that list silently serves one response for all values.
describe("Yahoo API cache key", () => {
  const src = readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), "server.ts"), "utf8");

  it("includes every query param the routes read", () => {
    const listed = JSON.parse(
      /const CACHE_KEY_PARAMS = (\[[^\]]*\])/.exec(src)![1].replace(/'/g, '"')
    ) as string[];
    const used = new Set([...src.matchAll(/req\.query\.(\w+)/g)].map(m => m[1]));
    const missing = [...used].filter(p => !listed.includes(p));
    expect(missing).toEqual([]);
  });
});

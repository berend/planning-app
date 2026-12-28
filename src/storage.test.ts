import { afterEach, expect, test, vi } from "vitest";
import { loadLayout, parseLayout, saveLayout } from "./storage";
import { seed } from "./seed";

afterEach(() => {
  vi.unstubAllGlobals();
});

test("saved furniture survives reload, including a deliberately empty house", () => {
  const data = new Map<string, string>();
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: data.set.bind(data),
  });
  expect(loadLayout().items).toEqual(seed);
  saveLayout(seed.slice(1));
  expect(loadLayout().items).toEqual(seed.slice(1));
  saveLayout([]);
  expect(loadLayout()).toEqual({ items: [], failed: false });
});

test("unreadable local data is flagged rather than silently replaced", () => {
  const setItem = vi.fn();
  vi.stubGlobal("localStorage", { getItem: () => "{", setItem });
  expect(loadLayout().failed).toBe(true);
  expect(setItem).not.toHaveBeenCalled();
});

test("invalid backups are rejected as a whole", () => {
  const item = seed[0];
  for (const change of [
    { id: item.id },
    { kind: "unknown" },
    { floor: 2 },
    { x: null },
    { rotation: 45 },
    { ...item, id: "another" },
  ]) {
    const items = [item, { ...seed[1], ...change }];
    expect(() => parseLayout(JSON.stringify({ items }))).toThrow();
  }
});

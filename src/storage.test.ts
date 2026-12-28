import { afterEach, expect, test, vi } from "vitest";
import { example, loadLayout, parseLayout, saveLayout, serialize } from "./storage";
import prompt from "./floor-plan-prompt.txt?raw";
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
  expect(loadLayout().project.items).toEqual(seed);
  saveLayout({ ...example, items: seed.slice(1) });
  expect(loadLayout().project.items).toEqual(seed.slice(1));
  saveLayout({ ...example, items: [] });
  expect(loadLayout().project.items).toEqual([]);
});

const sample = prompt.slice(prompt.indexOf("\n{\n"));

test("the prompt produces a usable wall, including the relative door offset", () => {
  const project = parseLayout(sample);
  expect(project.items).toEqual([]);
  expect(project.floors[0].walls).toContainEqual({
    axis: "y",
    x: 3,
    y: 1,
    w: 0.1,
    d: 0.85,
    opening: "door",
    exterior: false,
  });
  const plant = { ...seed[0], x: 2, y: 1.5 };
  expect(parseLayout(serialize({ ...project, items: [plant] })).items).toEqual([plant]);
  expect(() => parseLayout(serialize({ ...project, items: [{ ...plant, x: 3 }] }))).toThrow();
});

test("bad opening offsets and unknown units fail before replacing a project", () => {
  expect(() => parseLayout(sample.replace('"offset":800', '"offset":5900'))).toThrow(/openings/);
  expect(() => parseLayout(sample.replace('"mm"', '"m"'))).toThrow(/unit/);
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

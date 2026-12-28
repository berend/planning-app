import { expect, test } from "vitest";
import { seed } from "./seed";
import { snap, valid } from "./layout";

test("the initial layout clears walls, stairs and other pieces on both floors", () => {
  expect(seed.filter((i) => !valid(i, seed))).toEqual([]);
});

test("furniture snaps flush without admitting overlaps", () => {
  const a = { ...seed[0], x: 2, y: 2 };
  const b = { ...a, id: "other", x: 2.55 };
  expect(valid(b, [a])).toBe(false);
  expect(snap(b, [a])?.x).toBeCloseTo(2.6);
  expect(snap({ ...b, x: 2.2 }, [a])).toBeUndefined();
  expect(snap({ ...b, x: 0.74 }, [])?.x).toBeCloseTo(0.71);
});

test("turning a desk changes its clearance from the exterior wall", () => {
  const desk = { ...seed.find((i) => i.kind === "desk")!, x: 2, y: 0.8 };
  expect(valid(desk, [])).toBe(true);
  expect(valid({ ...desk, rotation: 90 }, [])).toBe(false);
});

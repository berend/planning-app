import { z } from "zod";
import { fits } from "./layout";
import { rect, run, type Floor, type Wall } from "./plan";

const position = z.int().min(0).max(50000);
const size = z.int().min(1).max(50000);
const rectangle = z.strictObject({ x: position, y: position, w: size, d: size });
const opening = z.strictObject({
  type: z.enum(["door", "window"]),
  offset: position,
  width: size.min(100),
});
const wall = z.strictObject({
  axis: z.enum(["x", "y"]),
  x: position,
  y: position,
  length: size,
  thickness: size.max(2000),
  exterior: z.boolean(),
  openings: z.array(opening).max(32).optional(),
});
const floor = z.strictObject({
  name: z.string().trim().min(1).max(40),
  slabs: z.array(rectangle).min(1).max(64),
  walls: z.array(wall).min(1).max(256),
  stairs: z.array(rectangle).max(16).optional(),
});
const schema = z.strictObject({
  version: z.literal(1),
  unit: z.literal("mm"),
  floors: z.array(floor).min(1).max(10),
});
export type Plan = z.infer<typeof schema>;

function toRect(r: z.infer<typeof rectangle>) {
  return rect(r.x, r.y, r.w, r.d);
}

// Keep imported dimensions in mm for lossless export. Only the engine uses metres.
export function compilePlan(input: unknown) {
  const result = schema.safeParse(input);
  if (!result.success) {
    const issue = result.error.issues[0];
    throw Error(`plan.${issue.path.join(".")}: ${issue.message}`);
  }
  const plan = result.data;
  const names = new Set<string>();
  const floors: Floor[] = plan.floors.map(({ name, slabs, walls, stairs = [] }) => {
    if (names.has(name)) throw Error(`Duplicate floor name: ${name}`);
    names.add(name);
    const right = Math.max(...slabs.map((s) => s.x + s.w));
    const bottom = Math.max(...slabs.map((s) => s.y + s.d));
    if (right > 50000 || bottom > 50000) throw Error(`${name}: floor exceeds 50,000 mm`);
    function checkBounds(r: z.infer<typeof rectangle>, field: string) {
      if (!fits(r, slabs, [])) throw Error(`${name}: ${field} outside the floor`);
    }
    slabs.forEach((s, i) => {
      if (
        slabs
          .slice(0, i)
          .some((b) => s.x < b.x + b.w && b.x < s.x + s.w && s.y < b.y + b.d && b.y < s.y + s.d)
      )
        throw Error(`${name}: slabs[${i}] overlaps another slab`);
    });
    stairs.forEach((s, i) => checkBounds(s, `stairs[${i}]`));
    const segments: Wall[] = [];
    walls.forEach(({ axis, x, y, length, thickness, exterior, openings = [] }, i) => {
      const horizontal = axis === "x";
      checkBounds(
        { x, y, w: horizontal ? length : thickness, d: horizontal ? thickness : length },
        `walls[${i}]`,
      );
      const start = horizontal ? x : y;
      let end = 0;
      for (const o of openings) {
        if (o.offset < end || o.offset + o.width > length)
          throw Error(`${name}: walls[${i}] openings must be ordered, non-overlapping and within the wall`);
        end = o.offset + o.width;
      }
      const pieces = run(
        axis,
        horizontal ? y : x,
        start,
        start + length,
        thickness,
        ...openings.map(
          (o) =>
            [start + o.offset, start + o.offset + o.width, o.type] as [number, number, "door" | "window"],
        ),
      );
      segments.push(...pieces.map((piece) => ({ ...piece, exterior })));
      if (segments.length > 512) throw Error(`${name}: more than 512 wall segments`);
    });
    return { name, slabs: slabs.map(toRect), stairs: stairs.map(toRect), walls: segments };
  });
  return { plan, floors };
}

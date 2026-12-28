import { floors, type Floor, type Rect } from "./plan";

// Furniture positions are centres, unlike the top-left plan rectangles.
export type Item = Rect & { id: string; kind: string; floor: number; rotation: number; h: number };
const eps = 1e-6;

export function footprint(item: Item): Rect {
  const { w, d } = item;
  const [width, depth] = item.rotation % 180 ? [d, w] : [w, d];
  return { x: item.x - width / 2, y: item.y - depth / 2, w: width, d: depth };
}

function obstacles(item: Item, items: Item[], floor: Floor) {
  return [
    ...floor.walls,
    ...floor.stairs,
    ...items.filter((i) => i.floor === item.floor && i.id !== item.id).map(footprint),
  ];
}

export function fits(r: Rect, slabs: Rect[], blocks: Rect[]) {
  const right = r.x + r.w,
    bottom = r.y + r.d;
  if (
    blocks.some(
      (b) => r.x < b.x + b.w - eps && right > b.x + eps && r.y < b.y + b.d - eps && bottom > b.y + eps,
    )
  )
    return false;
  // Check coverage across slab seams, including stepped exterior boundaries.
  const edges = [
    r.x,
    ...slabs.flatMap((s) => [s.x, s.x + s.w]).filter((x) => x > r.x && x < right),
    right,
  ].sort((a, b) => a - b);
  return edges.slice(1).every((x, i) => {
    let end = r.y;
    for (const s of slabs
      .filter((s) => s.x <= edges[i] + eps && s.x + s.w >= x - eps)
      .sort((a, b) => a.y - b.y)) {
      if (s.y <= end + eps) end = Math.max(end, s.y + s.d);
    }
    return end >= bottom - eps;
  });
}

export function valid(item: Item, items: Item[], floor = floors[item.floor]) {
  return (
    [item.w, item.d, item.h].every((n) => Number.isFinite(n) && n >= 0.05) &&
    item.h <= 2.5 &&
    fits(footprint(item), floor.slabs, obstacles(item, items, floor))
  );
}

export function snap(item: Item, items: Item[], floor = floors[item.floor]) {
  const r = footprint(item),
    blocks = obstacles(item, items, floor);
  const xs: number[] = [],
    ys: number[] = [];
  for (const b of blocks) {
    if (r.y < b.y + b.d + 0.1 && r.y + r.d > b.y - 0.1) xs.push(b.x + b.w - r.x, b.x - r.x - r.w);
    if (r.x < b.x + b.w + 0.1 && r.x + r.w > b.x - 0.1) ys.push(b.y + b.d - r.y, b.y - r.y - r.d);
  }
  const near = (a: number[]) => [
    ...a.filter((n) => Math.abs(n) < 0.1).sort((a, b) => Math.abs(a) - Math.abs(b)),
    0,
  ];
  for (const dx of near(xs))
    for (const dy of near(ys)) {
      if (fits({ ...r, x: r.x + dx, y: r.y + dy }, floor.slabs, blocks))
        return { ...item, x: item.x + dx, y: item.y + dy };
    }
}

export function place(item: Item, items: Item[], floor: Floor) {
  const { slabs } = floor,
    blocks = obstacles(item, items, floor);
  let best: Item | undefined,
    distance = Infinity;
  for (const s of slabs) {
    for (let x = s.x; x < s.x + s.w; x += 0.1)
      for (let y = s.y; y < s.y + s.d; y += 0.1) {
        const score = (x - item.x) ** 2 + (y - item.y) ** 2;
        if (score >= distance) continue;
        const candidate = { ...item, x, y };
        if (fits(footprint(candidate), slabs, blocks)) {
          best = candidate;
          distance = score;
        }
      }
  }
  return best && snap(best, items, floor);
}

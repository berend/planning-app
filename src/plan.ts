export type Rect = { x: number; y: number; w: number; d: number };
export type Wall = Rect & {
  opening?: "window" | "door";
  exterior?: boolean;
  axis?: "x" | "y";
  diagonal?: { length: number; thickness: number; x: number; y: number } | "skip";
};
export type Floor = { name: string; slabs: Rect[]; walls: Wall[]; stairs: Rect[] };

// Plan coordinates in mm: x = CAD X, y = 8500 - CAD Y. Export metres.
export function rect(x: number, y: number, w: number, d: number): Rect {
  return { x: x / 1000, y: y / 1000, w: w / 1000, d: d / 1000 };
}

type Opening = [start: number, end: number, kind: "window" | "door"];

// Opening endpoints are absolute coordinates along the wall.
export function run(
  axis: "x" | "y",
  offset: number,
  start: number,
  end: number,
  thickness: number,
  ...openings: Opening[]
): Wall[] {
  const walls: Wall[] = [];
  function segment(a: number, b: number, opening?: Wall["opening"]) {
    if (b <= a) return;
    const wall: Wall = axis === "x" ? rect(a, offset, b - a, thickness) : rect(offset, a, thickness, b - a);
    if (opening) wall.opening = opening;
    walls.push({ ...wall, axis });
  }
  for (const [a, b, kind] of openings) {
    segment(start, a);
    segment(a, b, kind);
    start = b;
  }
  segment(start, end);
  return walls;
}

function exterior(upper: boolean): Wall[] {
  const gable: Opening[] = [
    [2065, 3515, "window"],
    [4985, 6435, "window"],
  ];
  const west: Opening[] = [
    [1565, 3265, "door"],
    [5235, 6935, "door"],
  ];
  const east: Opening[] = [[5395, 5975, "window"]];
  const left: Opening = [1375, 2825, "window"];
  const centre: Opening = [5085, 6535, "window"];
  const right: Opening = [8795, 10245, "window"];
  return [
    ...run("y", 0, 0, 8500, 410, ...(upper ? gable : west)),
    ...run("y", 11210, 0, 8500, 410, ...(upper ? gable : east)),
    ...run("x", 0, 410, 11210, 410, ...(upper ? [] : [left, centre, right])),
    ...run("x", 8090, 410, 3810, 410, ...(upper ? [] : [left])),
    ...run("x", 8090, 7810, 11210, 410, ...(upper ? [] : [right])),
    rect(3810, 8090, 410, 500),
    rect(7400, 8090, 410, 500),
    ...run("x", 8590, 3810, 7810, 410, upper ? centre : [4810, 6810, "door"]),
  ].map((wall) => ({ ...wall, exterior: true }));
}

// Slice a 45° wall from its southwest end, including the bevels at both ends.
function diagonal(x: number, y: number, span: number, thickness: number): Wall[] {
  const bevel = thickness / Math.SQRT2;
  const strips: Wall[] = [];
  for (let a = 0; a < span + bevel; a += 10) {
    const b = Math.min(a + 10, span + bevel);
    const mid = (a + b) / 2;
    const left = mid - 2 * Math.min(mid, bevel);
    const right = 2 * Math.min(mid, span) - mid;
    // Keep fine collision strips, but draw one continuous rotated wall.
    strips.push({
      ...rect(x + left, y - b, right - left, b - a),
      diagonal: a
        ? "skip"
        : {
            length: (span * Math.SQRT2) / 1000,
            thickness: thickness / 1000,
            x: (x + (span - bevel) / 2) / 1000,
            y: (y - (span + bevel) / 2) / 1000,
          },
    });
  }
  return strips;
}

const stairwell = rect(5900, 3150, 2155, 2000);
const chimney = rect(4030, 3970, 440, 510);

export const floors: Floor[] = [
  {
    name: "Ground floor",
    slabs: [rect(0, 0, 11620, 8500), rect(3810, 8500, 4000, 500)],
    stairs: [stairwell],
    walls: [
      ...exterior(false),
      chimney,
      rect(4470, 4170, 150, 3920),
      // The clear gap between the two diagonal returns is the kitchen door.
      ...diagonal(4620, 4230, 276, 150),
      ...diagonal(5532, 3318, 198, 150),
      rect(5624, 3015, 2431, 150),
      rect(8055, 410, 150, 4760),
      ...run("x", 4070, 8205, 11210, 150, [8340, 9120, "door"]),
      ...run("y", 9180, 4220, 6190, 115, [4900, 6080, "door"]),
      rect(9295, 6075, 1915, 115),
      ...run("x", 6190, 8055, 9295, 115, [8205, 8985, "door"]),
      ...diagonal(7270, 7090, 785, 115),
      rect(7155, 7090, 115, 1500),
      rect(6695, 7090, 460, 115),
      rect(6580, 7090, 115, 1500),
    ],
  },
  {
    name: "First floor",
    slabs: [
      rect(410, 410, 10800, 2740),
      rect(410, 3150, 5490, 2000),
      rect(8055, 3150, 3155, 2000),
      rect(410, 5150, 10800, 2940),
      rect(4220, 8090, 3180, 500),
    ],
    stairs: [stairwell],
    walls: [
      ...exterior(true),
      chimney,
      ...run("y", 4470, 410, 8090, 115, [3280, 4060, "door"], [4790, 5570, "door"]),
      rect(410, 4190, 3620, 110),
      ...run("x", 3015, 4585, 8055, 150, [5350, 6130, "door"]),
      rect(7865, 410, 115, 1460),
      ...run("y", 8055, 3015, 8090, 150, [6000, 6780, "door"]),
      rect(8205, 4225, 3005, 115),
      rect(9090, 4340, 115, 870),
      rect(9205, 5175, 2005, 115),
      // Stair guards on the south and lower west edges.
      rect(5900, 5150, 2155, 100),
      rect(5900, 4070, 90, 1080),
    ],
  },
];

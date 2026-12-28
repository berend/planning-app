import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

export const catalog: { kind: string; name: string; w: number; d: number; h: number }[] = [
  { kind: "sofa", name: "Sofa", w: 2.2, d: 0.95, h: 0.85 },
  { kind: "chair", name: "Dining chair", w: 0.5, d: 0.55, h: 0.85 },
  { kind: "armchair", name: "Armchair", w: 0.9, d: 0.9, h: 0.85 },
  { kind: "dining", name: "Dining table", w: 1.8, d: 0.9, h: 0.76 },
  { kind: "coffee", name: "Coffee table", w: 1.1, d: 0.6, h: 0.42 },
  { kind: "bed", name: "Double bed", w: 1.8, d: 2.1, h: 1 },
  { kind: "single", name: "Single bed", w: 1, d: 2.1, h: 1 },
  { kind: "wardrobe", name: "Wardrobe", w: 1.6, d: 0.6, h: 2.2 },
  { kind: "desk", name: "Desk", w: 1.4, d: 0.7, h: 0.76 },
  { kind: "shelf", name: "Bookcase", w: 1, d: 0.35, h: 1.8 },
  { kind: "plant", name: "Potted plant", w: 0.6, d: 0.6, h: 1.2 },
  { kind: "tv", name: "TV & console", w: 1.6, d: 0.4, h: 1.3 },
  { kind: "nightstand", name: "Nightstand", w: 0.5, d: 0.45, h: 0.55 },
  { kind: "kitchen", name: "Kitchen & sink", w: 2.4, d: 0.65, h: 1.2 },
  { kind: "island", name: "Kitchen island", w: 1.8, d: 0.9, h: 0.92 },
  { kind: "toilet", name: "Toilet", w: 0.4, d: 0.7, h: 0.8 },
  { kind: "bath", name: "Bathtub", w: 1.7, d: 0.8, h: 0.6 },
];

const oak = 0xc99565,
  honey = 0xe1b587,
  walnut = 0x85583e;
const ivory = 0xfff8eb,
  linen = 0xe8dbc6,
  clay = 0xc66c4e,
  sage = 0x849e86;
const pine = 0x45675a,
  ink = 0x303335,
  brass = 0xc59852,
  porcelain = 0xfafbf7;
const books = [pine, linen, clay, 0x8295a1, 0xd9a34e, ivory];
const materials = new Map<number, THREE.MeshStandardMaterial>();
const geometries = new Map<string, THREE.BufferGeometry>();
const sphere = new THREE.SphereGeometry(1, 20, 12);

function geometry(key: string, create: () => THREE.BufferGeometry) {
  let shape = geometries.get(key);
  if (!shape) {
    shape = create();
    geometries.set(key, shape);
  }
  return shape;
}

// Coordinates locate the centre of each piece, except turned profiles which start at the base.
export function furniture(kind: string): THREE.Group {
  const group = new THREE.Group();
  group.name = kind;
  const item = catalog.find((entry) => entry.kind === kind);
  if (!item) return group;
  const { w, d, h } = item;
  const sides = [-1, 1];

  function add(shape: THREE.BufferGeometry, color: number, x: number, y: number, z: number) {
    let material = materials.get(color);
    if (!material) {
      material = new THREE.MeshStandardMaterial({
        color,
        roughness: color === porcelain || color === brass ? 0.29 : 0.78,
        metalness: color === brass ? 0.57 : 0,
      });
      materials.set(color, material);
    }
    const mesh = new THREE.Mesh(shape, material);
    mesh.position.set(x, y, z);
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  }

  function box(
    color: number,
    x: number,
    y: number,
    z: number,
    width: number,
    height: number,
    depth: number,
    radius = 0.008,
  ) {
    const shape = geometry(`box:${width}:${height}:${depth}:${radius}`, () =>
      radius
        ? new RoundedBoxGeometry(width, height, depth, radius > 0.03 ? 3 : 1, radius)
        : new THREE.BoxGeometry(width, height, depth),
    );
    return add(shape, color, x, y, z);
  }

  function round(color: number, x: number, y: number, z: number, top: number, height: number, bottom = top) {
    const shape = geometry(
      `round:${top}:${height}:${bottom}`,
      () => new THREE.CylinderGeometry(top, bottom, height, 24),
    );
    return add(shape, color, x, y, z);
  }

  function turned(color: number, x: number, y: number, z: number, profile: [number, number][]) {
    const shape = geometry(
      `lathe:${profile}`,
      () =>
        new THREE.LatheGeometry(
          profile.map(([r, a]) => new THREE.Vector2(r, a)),
          48,
        ),
    );
    return add(shape, color, x, y, z);
  }

  function legs(x: number, z: number, height: number, radius = 0.035) {
    for (const i of sides)
      for (const j of sides) round(walnut, i * x, height / 2, j * z, radius, height, radius * 0.68);
  }

  function stack(x: number, base: number, z: number) {
    for (let i = 0; i < 3; i++) {
      const y = base + 0.032 * i + 0.016;
      const angle = [0, 0.09, -0.07][i];
      box(books[i], x, y, z, 0.235, 0.032, 0.16, 0.003).rotation.y = angle;
      box(ivory, x, y, z, 0.236, 0.021, 0.158, 0.001).rotation.y = angle;
    }
  }

  function plant(x: number, base: number, z: number, scale: number) {
    round(clay, x, base + 0.16 * scale, z, 0.179 * scale, 0.32 * scale, 0.134 * scale);
    round(0xd98865, x, base + 0.31 * scale, z, 0.19 * scale, 0.045 * scale);
    round(0x513b30, x, base + 0.334 * scale, z, 0.166 * scale, 0.009 * scale);
    for (let i = 0; i < 15; i++) {
      const a = i * 2.4;
      const reach = 0.162 - i * 0.008;
      const dx = Math.cos(a) * reach * scale,
        dz = Math.sin(a) * reach * scale;
      const rise = (0.18 + i * 0.035) * scale;
      const direction = new THREE.Vector3(dx, rise, dz);
      const stem = round(
        pine,
        x + dx / 2,
        base + 0.33 * scale + rise / 2,
        z + dz / 2,
        0.005 * scale,
        direction.length(),
      );
      stem.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize());
      const leaf = add(
        sphere,
        [pine, 0x688957, 0x87a65e, 0x427754][i % 4],
        x + dx,
        base + 0.33 * scale + rise,
        z + dz,
      );
      leaf.rotation.order = "YXZ";
      leaf.rotation.y = Math.PI / 2 - a;
      leaf.rotation.x = 1.22 - i * 0.076;
      leaf.scale.set(0.062 * scale, (0.127 + i * 0.00525) * scale, 0.019 * scale);
    }
  }

  switch (kind) {
    case "sofa":
    case "armchair": {
      const sofa = kind === "sofa";
      const fabric = sofa ? sage : clay;
      const frame = sofa ? 0x708d75 : 0xb55940;
      const count = sofa ? 3 : 1;
      const seat = (w - 0.32) / count;
      legs(w / 2 - 0.115, d / 2 - 0.12, 0.14);
      box(oak, 0, 0.14, 0, w - 0.11, 0.055, d - 0.1, 0.025);
      box(frame, 0, 0.245, 0, w - 0.02, 0.19, d - 0.02, 0.065);
      box(frame, 0, 0.53, -d / 2 + 0.09, w, 0.54, 0.18, 0.083);
      for (const s of sides) box(frame, s * (w / 2 - 0.08), 0.413, 0.034, 0.16, 0.465, d - 0.068, 0.078);
      for (let i = 0; i < count; i++) {
        const x = (i - (count - 1) / 2) * seat;
        box(fabric, x, 0.386, 0.092, seat - 0.006, 0.174, d - 0.19, 0.069);
        box(fabric, x, 0.615, -d / 2 + 0.257, seat - 0.004, 0.45, 0.205, 0.095).rotation.x = -0.15;
      }
      for (const s of sofa ? sides : [1]) {
        const pillow = box(
          s < 0 ? 0xe6ac67 : ivory,
          s * (w / 2 - 0.36),
          0.605,
          -0.005,
          0.342,
          0.33,
          0.155,
          0.077,
        );
        pillow.rotation.set(-0.26, -s * 0.26, -s * 0.17);
      }
      if (sofa) {
        box(linen, -0.525, 0.481, 0.244, 0.365, 0.028, 0.45, 0.014);
        box(linen, -0.525, 0.364, 0.458, 0.365, 0.26, 0.034, 0.016);
        for (const y of [0.26, 0.279]) box(clay, -0.525, y, 0.474, 0.36, 0.008, 0.002, 0);
      }
      break;
    }
    case "chair":
      legs(0.192, 0.197, 0.425, 0.026);
      box(oak, 0, 0.427, 0, w, 0.055, d, 0.027);
      box(linen, 0, 0.472, 0.033, 0.472, 0.064, 0.477, 0.032);
      for (const s of sides) round(oak, s * 0.192, 0.595, -0.22, 0.021, 0.36).rotation.x = -0.1;
      box(oak, 0, 0.77, -0.234, 0.49, 0.16, 0.066, 0.033);
      break;
    case "coffee":
      for (const s of sides) round(oak, s * 0.31, 0.19, 0, 0.105, 0.38, 0.135);
      round(honey, 0, 0.39, 0, 0.55, 0.06).scale.z = 0.3 / 0.55;
      break;
    case "dining":
    case "desk":
      legs(w / 2 - 0.09, d / 2 - 0.09, 0.71, 0.046);
      box(oak, 0, 0.68, 0, w - 0.17, 0.08, d - 0.17, 0.014);
      box(honey, 0, 0.73, 0, w, 0.06, d, 0.025);
      if (kind === "desk") {
        box(oak, 0.384, 0.594, 0, 0.435, 0.125, 0.58, 0.015);
        box(walnut, 0.384, 0.606, 0.293, 0.124, 0.018, 0.02);
      }
      break;
    case "bed":
    case "single": {
      const count = kind === "bed" ? 2 : 1;
      legs(w / 2 - 0.11, 0.92, 0.18);
      box(oak, 0, 0.216, 0, w, 0.2, d, 0.045);
      box(oak, 0, 0.595, -0.986, w, 0.81, 0.128, 0.05);
      box(linen, 0, 0.691, -0.914, w - 0.115, 0.52, 0.084, 0.041);
      box(ivory, 0, 0.413, 0.053, w - 0.08, 0.25, 1.95, 0.079);
      box(0xf6efdf, 0, 0.543, 0.341, w - 0.012, 0.172, 1.415, 0.085);
      box(ivory, 0, 0.628, -0.246, w - 0.026, 0.079, 0.27, 0.039);
      for (let i = 0; i < count; i++) {
        const x = (i - (count - 1) / 2) * 0.815;
        box(ivory, x, 0.614, -0.652, 0.795, 0.197, 0.449, 0.097).rotation.x = 0.13;
        box(i ? clay : sage, x, 0.679, -0.469, 0.46, 0.153, 0.238, 0.076).rotation.x = 0.34;
      }
      box(sage, 0, 0.633, 0.689, w, 0.051, 0.461, 0.025);
      for (const s of sides) {
        box(sage, s * (w / 2 - 0.02), 0.525, 0.689, 0.04, 0.249, 0.461, 0.019);
        for (const offset of [0.163, 0.186])
          box(linen, 0, 0.659, 0.689 + s * offset, w - 0.03, 0.003, 0.01, 0);
      }
      break;
    }
    case "wardrobe":
    case "nightstand": {
      const tall = kind === "wardrobe";
      box(walnut, 0, 0.045, 0, w - 0.11, 0.09, d - 0.11);
      box(oak, 0, h / 2 + 0.04, -0.03, w, h - 0.08, d - 0.06, 0.019);
      for (const s of sides) {
        const x = tall ? s * 0.394 : 0;
        const y = tall ? 1.14 : 0.315 + s * 0.109;
        box(honey, x, y, d / 2 - 0.045, tall ? 0.777 : 0.466, tall ? 2.086 : 0.208, 0.036);
        box(brass, tall ? s * 0.053 : 0, y, d / 2 - 0.015, tall ? 0.018 : 0.106, tall ? 0.355 : 0.016, 0.03);
      }
      break;
    }
    case "shelf":
      box(walnut, 0, 0.919, -0.162, 0.97, 1.75, 0.026);
      for (const s of sides) box(oak, s * 0.48, 0.9, 0, 0.04, 1.8, d);
      for (let i = 0; i <= 5; i++) {
        const base = 0.08 + i * 0.344;
        box(honey, 0, base - 0.019, 0, 0.93, 0.038, d);
        if (i === 5) break;
        const side = i % 2 ? -1 : 1;
        for (let j = 0; j < 6 + i; j++) {
          const height = 0.18 + ((j * 7 + i) % 5) * 0.021;
          const x = side * (0.432 - j * 0.046);
          box(books[(j + i) % 6], x, base + height / 2, 0, 0.044, height, 0.213, 0.003);
          box(linen, x, base + height - 0.043, 0.107, 0.032, 0.008, 0.002, 0);
        }
        if (i === 3) plant(-side * 0.26, base, 0, 0.246);
        else stack(-side * 0.26, base, 0);
      }
      break;
    case "plant":
      plant(0, 0, 0, 1);
      break;
    case "tv":
      legs(0.68, 0.129, 0.12);
      box(oak, 0, 0.267, 0, w, 0.322, d, 0.023);
      box(walnut, 0, 0.267, 0.18, 1.55, 0.25, 0.026);
      for (let i = -19; i <= 19; i++) box(honey, i * 0.0395, 0.267, 0.195, 0.029, 0.25, 0.01, 0.004);
      box(ink, 0, 0.442, -0.035, 0.54, 0.028, 0.229);
      box(ink, 0, 0.5, -0.056, 0.122, 0.135, 0.064);
      box(ink, 0, 0.908, -0.056, 1.368, 0.784, 0.05, 0.019);
      box(0x172432, 0, 0.91, -0.03, 1.333, 0.742, 0.006, 0.003);
      break;
    case "kitchen":
    case "island": {
      const sink = kind === "kitchen";
      const depth = sink ? 0.595 : 0.718;
      const count = sink ? 4 : 3;
      box(walnut, 0, 0.055, 0, w - 0.19, 0.11, depth - 0.12);
      box(sink ? pine : oak, 0, 0.489, 0, w - 0.06, 0.772, depth);
      for (let i = 0; i < count; i++) {
        const x = (i - (count - 1) / 2) * 0.583;
        box(sink ? sage : honey, x, 0.49, depth / 2, 0.572, 0.743, 0.021);
        box(brass, x, 0.803, depth / 2 + 0.016, 0.174, 0.014, 0.02);
      }
      if (!sink) {
        box(ivory, 0, 0.895, 0, w, 0.05, d, 0.019);
        break;
      }
      // Four worktop sections leave a real recess for the sink.
      box(ivory, -0.85, 0.895, 0, 0.7, 0.05, d, 0.005);
      box(ivory, 0.65, 0.895, 0, 1.1, 0.05, d, 0.005);
      box(ivory, -0.2, 0.895, -0.25, 0.6, 0.05, 0.15, 0.004);
      box(ivory, -0.2, 0.895, 0.275, 0.6, 0.05, 0.1, 0.004);
      box(0x9aa9a8, -0.2, 0.88, 0.025, 0.6, 0.014, 0.4);
      round(ink, -0.2, 0.888, 0, 0.032, 0.003);
      round(brass, -0.2, 1.05, -0.24, 0.021, 0.26);
      box(brass, -0.2, 1.179, -0.132, 0.043, 0.042, 0.258, 0.02);
      round(brass, -0.2, 1.151, -0.025, 0.019, 0.058);
      box(ink, 0.683, 0.927, 0, 0.649, 0.014, 0.502);
      for (const i of sides)
        for (const j of sides) {
          const r = i === j ? 0.104 : 0.081;
          round(0x667074, 0.683 + i * 0.151, 0.935, j * 0.117, r, 0.003);
          round(ink, 0.683 + i * 0.151, 0.937, j * 0.117, r - 0.006, 0.003);
        }
      plant(-1.007, 0.92, -0.124, 0.217);
      break;
    }
    case "toilet":
      box(porcelain, 0, 0.481, -0.25, 0.395, 0.604, 0.2, 0.039);
      box(porcelain, 0, 0.776, -0.25, 0.4, 0.036, 0.2, 0.018);
      round(brass, 0, 0.797, -0.25, 0.029, 0.006);
      turned(porcelain, 0, 0, 0.071, [
        [0, 0],
        [0.132, 0],
        [0.114, 0.15],
        [0.176, 0.273],
        [0.191, 0.35],
        [0.191, 0.394],
        [0, 0.394],
      ]).scale.z = 1.43;
      round(linen, 0, 0.403, 0.071, 0.185, 0.018).scale.z = 1.44;
      round(porcelain, 0, 0.427, 0.071, 0.193, 0.034).scale.z = 1.44;
      break;
    case "bath":
      turned(porcelain, 0, 0, 0, [
        [0, 0],
        [0.618, 0],
        [0.672, 0.026],
        [0.743, 0.119],
        [0.844, 0.522],
        [0.85, 0.579],
        [0.837, 0.598],
        [0.789, 0.6],
        [0.762, 0.581],
        [0.681, 0.229],
        [0.61, 0.152],
        [0.521, 0.124],
        [0, 0.124],
      ]).scale.z = 0.4 / 0.85;
      round(brass, -0.458, 0.126, 0, 0.039, 0.004);
      break;
  }
  return group;
}

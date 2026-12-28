import * as T from "three";
import type { Floor, Rect } from "./plan";

export type Mode = "Auto" | "Full" | "Low";

function parquet() {
  const c = document.createElement("canvas");
  c.width = c.height = 1024;
  const g = c.getContext("2d")!;
  let seed = 12;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  g.fillStyle = "#b19474";
  g.fillRect(0, 0, 1024, 1024);
  for (let y = 0; y < 1024; y += 32) {
    for (let x = -Math.floor(random() * 512); x < 1024; x += 512) {
      g.fillStyle = `hsl(${31 + random() * 3} 46% ${72 + random() * 9}%)`;
      g.fillRect(x, y, 511, 31);
      for (let i = 0; i < 80; i++) {
        g.fillStyle = random() > 0.5 ? "#88512412" : "#ffffff24";
        g.fillRect(x + random() * 350, y + random() * 30, random() * 160, 1);
      }
    }
  }
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.anisotropy = 8;
  return map;
}

export function house(floor: Floor) {
  const group = new T.Group();
  const bounds = new T.Box3();
  const box = new T.BoxGeometry();
  const oak = parquet();
  function block(
    parent: T.Group,
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number,
    color: string,
  ) {
    const mesh = new T.Mesh(box, new T.MeshStandardMaterial({ color }));
    mesh.scale.set(w, h, d);
    mesh.position.set(x, y, z);
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }
  for (const s of floor.slabs) {
    const base = block(group, s.w, 0.28, s.d, s.x + s.w / 2, -0.145, s.y + s.d / 2, "#b8afa0");
    bounds.expandByObject(base);
    const geometry = new T.PlaneGeometry(s.w, s.d);
    const uv = geometry.attributes.uv;
    for (let i = 0; i < uv.count; i++)
      uv.setXY(i, (s.x + uv.getX(i) * s.w) / 5, (-s.y - s.d + uv.getY(i) * s.d) / 5);
    const surface = new T.Mesh(geometry, new T.MeshStandardMaterial({ map: oak }));
    surface.rotation.x = -Math.PI / 2;
    surface.position.set(s.x + s.w / 2, 0, s.y + s.d / 2);
    surface.receiveShadow = true;
    group.add(surface);
  }
  const center = bounds.getCenter(new T.Vector3());
  const switches = floor.walls
    .filter((w) => w.diagonal !== "skip")
    .map((wall) => {
      const diagonal = wall.diagonal === "skip" ? undefined : wall.diagonal;
      const alongX = wall.axis ? wall.axis === "x" : wall.w >= wall.d;
      const span = diagonal?.length ?? (alongX ? wall.w : wall.d);
      const thick = diagonal?.thickness ?? (alongX ? wall.d : wall.w);
      const full = new T.Group(),
        low = new T.Group();
      for (const part of [full, low]) {
        part.position.set(diagonal?.x ?? wall.x + wall.w / 2, 0, diagonal?.y ?? wall.y + wall.d / 2);
        part.rotation.y = diagonal ? Math.PI / 4 : alongX ? 0 : Math.PI / 2;
        group.add(part);
      }
      const plaster = "#f4efe5",
        trim = "#fffaf2",
        frame = "#66726f";
      if (wall.opening !== "door") {
        block(low, span, 0.32, thick, 0, 0.16, 0, plaster);
        block(low, span, 0.025, thick + 0.012, 0, 0.33, 0, wall.opening ? frame : trim);
      }
      if (!wall.opening) {
        block(full, span, 2.5, thick, 0, 1.25, 0, plaster);
        block(full, span, 0.105, thick + 0.04, 0, 0.055, 0, "#dfd5c6");
      } else {
        block(full, span, 0.31, thick, 0, 2.345, 0, plaster);
        if (wall.opening === "window") {
          const sill = span > 1.8 ? 0.08 : 0.78;
          block(full, span, sill, thick, 0, sill / 2, 0, plaster);
          block(full, span + 0.06, 0.05, thick + 0.095, 0, sill, 0, trim);
          const glass = block(full, span, 2.19 - sill, 0.018, 0, (2.19 + sill) / 2, 0, "#add3df");
          glass.material.transparent = true;
          glass.material.opacity = 0.54;
          for (const y of [sill + 0.045, 2.16]) block(full, span, 0.06, 0.09, 0, y, 0, frame);
          for (const x of [-span / 2 + 0.03, 0, span / 2 - 0.03])
            block(full, 0.055, 2.19 - sill, 0.09, x, (2.19 + sill) / 2, 0, frame);
        } else {
          for (const x of [-span / 2 + 0.025, span / 2 - 0.025])
            block(full, 0.05, 2.19, thick + 0.025, x, 1.095, 0, "#c6a47b");
        }
      }
      const ghost = block(group, span, 2.5, thick, full.position.x, 1.25, full.position.z, "#a4b9b2");
      ghost.rotation.copy(full.rotation);
      Object.assign(ghost.material, {
        transparent: true,
        opacity: 0.08,
        depthWrite: false,
        forceSinglePass: true,
      });
      return (mode: Mode, view: T.Vector3) => {
        const near = alongX ? (full.position.z - center.z) * view.z : (full.position.x - center.x) * view.x;
        full.visible = mode === "Full" || (mode === "Auto" && !!wall.exterior && near < 0 && !!wall.axis);
        low.visible = !full.visible;
        ghost.visible = !full.visible && mode === "Auto" && !wall.opening;
        if (mode === "Auto" && !wall.exterior) low.scale.y = near < 0 ? 2.8 : 1.55;
        else low.scale.y = 1;
      };
    });
  floor.stairs.forEach((s: Rect) => {
    const step = s.w / 9;
    for (let i = 0; i < 9; i++) {
      const h = (i + 1) * 0.155;
      const x = s.x + step * (i + 0.5);
      block(group, step, h, s.d, x, h / 2, s.y + s.d / 2, "#e7d0ac");
      block(
        group,
        step + 0.022,
        0.04,
        s.d,
        x - 0.011,
        h,
        s.y + s.d / 2,
        i % 2 ? "#bf956d" : "#cca379",
      ).castShadow = true;
      if (i % 2 === 0) block(group, 0.032, 0.72, 0.032, x, h + 0.36, s.y + s.d - 0.055, "#554f46");
    }
    block(
      group,
      Math.hypot(step, 0.155) * 8.5,
      0.06,
      0.065,
      s.x + s.w / 2,
      1.495,
      s.y + s.d - 0.055,
      "#755236",
    ).rotation.z = Math.atan2(0.155, step);
  });
  return {
    group,
    update(mode: Mode, view: T.Vector3) {
      switches.forEach((fn) => fn(mode, view));
    },
  };
}

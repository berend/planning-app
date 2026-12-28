import * as T from "three";
import { catalog, furniture } from "./furniture";
import type { Floor } from "./plan";
import { house, type Mode } from "./house";
import { snap, type Item } from "./layout";

type Actions = {
  select(id?: string): void;
  move(item: Item): void;
  zoom(value: number): void;
  blocked(): void;
};

function dispose(root: T.Object3D) {
  root.traverse((obj) => {
    if (obj instanceof T.Mesh || obj instanceof T.Line) {
      obj.geometry.dispose();
      for (const m of [obj.material].flat()) {
        m.map?.dispose();
        m.dispose();
      }
    }
  });
}

export function viewport(canvas: HTMLCanvasElement, floor: Floor, actions: Actions) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 100);
  const scene = new T.Scene();
  const thumbnails = new Map<string, string>();
  function previews() {
    if (thumbnails.size) return thumbnails;
    renderer.setSize(144, 106, false);
    for (const { kind } of catalog) {
      const preview = new T.Scene(),
        obj = furniture(kind);
      preview.add(obj, new T.HemisphereLight(0xfffaff, 0xffeee0, 2));
      const sun = new T.DirectionalLight(0xfff6e8, 2);
      sun.position.set(3, 6, 4);
      preview.add(sun);
      const bounds = new T.Box3().setFromObject(obj);
      const radius = bounds.getBoundingSphere(new T.Sphere()).radius;
      const cam = new T.OrthographicCamera(-radius * 1.35, radius * 1.35, radius, -radius, 0.1, 30);
      cam.position.set(5, 4, 8).add(bounds.getCenter(new T.Vector3()));
      cam.lookAt(bounds.getCenter(new T.Vector3()));
      renderer.render(preview, cam);
      thumbnails.set(kind, canvas.toDataURL());
    }
    renderer.setSize(canvas.clientWidth, canvas.clientHeight, false);
    draw();
    return thumbnails;
  }
  const light = new T.DirectionalLight(0xfff6e8, 2.1);
  light.shadow.mapSize.set(2048, 2048);
  light.shadow.normalBias = 0.012;
  light.castShadow = true;
  scene.add(light, light.target, new T.HemisphereLight(0xfffaff, 0xffeee0, 1.83));
  const pieces = new T.Group();
  const highlight = new T.Box3Helper(new T.Box3(), 0x008464);
  scene.add(pieces, highlight);
  highlight.visible = false;
  let home = house(floor),
    mode: Mode = "Auto";
  scene.add(home.group);
  let items: Item[] = [],
    selected: string | undefined;
  let angle = 0.58,
    tilt = 0.68,
    zoom = 1;
  const target = new T.Vector3();
  let span = 0;
  function fit() {
    const bounds = new T.Box3().setFromObject(home.group);
    bounds.getCenter(target);
    target.y = 0.8;
    const size = bounds.getSize(new T.Vector3());
    span = Math.hypot(size.x, size.z);
    const radius = span * 0.6 + 1;
    light.target.position.set(target.x, 0, target.z);
    light.position
      .set(-5, 14, 5)
      .multiplyScalar(radius / 9)
      .add(light.target.position);
    Object.assign(light.shadow.camera, {
      left: -radius,
      right: radius,
      top: radius,
      bottom: -radius,
      near: 0.1,
      far: radius * 4,
    });
    light.shadow.camera.updateProjectionMatrix();
    angle = 0.58;
    tilt = 0.68;
    zoom = 1;
    actions.zoom(100);
  }
  fit();
  const view = new T.Vector3();
  function draw() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    const scale = Math.min(w / (span * 1.14), h / (span * 0.76 + 3.2)) * zoom;
    view.set(Math.sin(angle) * Math.cos(tilt), Math.sin(tilt), Math.cos(angle) * Math.cos(tilt));
    camera.position.copy(target).addScaledVector(view, 50);
    camera.lookAt(target);
    Object.assign(camera, {
      left: -w / scale / 2,
      right: w / scale / 2,
      top: h / scale / 2,
      bottom: -h / scale / 2,
    });
    camera.updateProjectionMatrix();
    home.update(mode, view);
    const active = selected && pieces.getObjectByName(selected);
    highlight.visible = !!active;
    if (active) highlight.box.setFromObject(active).expandByScalar(0.04);
    renderer.render(scene, camera);
  }
  const resize = new ResizeObserver(() => {
    renderer.setSize(canvas.clientWidth, canvas.clientHeight, false);
    draw();
  });
  resize.observe(canvas);

  function position(obj: T.Object3D, item: Item) {
    const spec = catalog.find((c) => c.kind === item.kind)!;
    obj.position.set(item.x, 0, item.y);
    obj.scale.set(item.w / spec.w, item.h / spec.h, item.d / spec.d);
    obj.rotation.y = (-item.rotation * Math.PI) / 180;
  }
  function update(layout: Item[], nextFloor: Floor, level: number, walls: Mode, id?: string) {
    if (nextFloor !== floor) {
      scene.remove(home.group);
      dispose(home.group);
      floor = nextFloor;
      home = house(floor);
      scene.add(home.group);
      fit();
    }
    items = layout.filter((i) => i.floor === level);
    mode = walls;
    selected = id;
    for (const obj of [...pieces.children])
      if (!items.some((i) => i.id === obj.name && i.kind === obj.userData.kind)) {
        pieces.remove(obj);
        // Furniture meshes reuse a shared catalog of geometries and materials.
      }
    for (const item of items) {
      let obj = pieces.getObjectByName(item.id);
      if (!obj) {
        obj = furniture(item.kind);
        obj.name = item.id;
        obj.userData.kind = item.kind;
        pieces.add(obj);
      }
      position(obj, item);
    }
    draw();
  }
  const ray = new T.Raycaster();
  const plane = new T.Plane(new T.Vector3(0, 1, 0), 0);
  function point(e: MouseEvent) {
    const b = canvas.getBoundingClientRect();
    ray.setFromCamera(
      new T.Vector2(((e.clientX - b.left) / b.width) * 2 - 1, 1 - ((e.clientY - b.top) / b.height) * 2),
      camera,
    );
    return ray.ray.intersectPlane(plane, new T.Vector3())!;
  }
  function hit() {
    let obj: T.Object3D | undefined = ray.intersectObjects(pieces.children)[0]?.object;
    while (obj && obj.parent !== pieces) obj = obj.parent ?? undefined;
    return items.find((i) => i.id === obj?.name);
  }
  let drag:
    | {
        start: PointerEvent;
        origin: T.Vector3;
        item?: Item;
        next?: Item;
        moved: boolean;
        pan: boolean;
        angle: number;
        tilt: number;
      }
    | undefined;
  canvas.oncontextmenu = (e) => e.preventDefault();
  canvas.onpointerdown = (e) => {
    if (drag) return;
    canvas.setPointerCapture(e.pointerId);
    const origin = point(e);
    const pan = e.button !== 0 || e.shiftKey;
    drag = { start: e, origin, item: pan ? undefined : hit(), moved: false, angle, tilt, pan };
    canvas.style.cursor = "grabbing";
  };
  canvas.onpointermove = (e) => {
    const p = point(e);
    if (!drag) {
      canvas.style.cursor = hit() ? "move" : "grab";
      return;
    }
    if (drag.start.pointerId !== e.pointerId) return;
    const dx = e.clientX - drag.start.clientX,
      dy = e.clientY - drag.start.clientY;
    if (!drag.moved && Math.hypot(dx, dy) < 4) return;
    drag.moved = true;
    const { item, origin } = drag;
    if (item) {
      selected = item.id;
      const next = { ...item, x: item.x + p.x - origin.x, y: item.y + p.z - origin.z };
      drag.next = snap(next, items, floor);
      position(pieces.getObjectByName(item.id)!, drag.next ?? next);
      (highlight.material as T.LineBasicMaterial).color.set(drag.next ? 0x008464 : 0xee3124);
      canvas.style.cursor = drag.next ? "grabbing" : "not-allowed";
    } else if (drag.pan) target.add(origin.clone().sub(p));
    else {
      angle = drag.angle - dx * 0.008;
      tilt = T.MathUtils.clamp(drag.tilt + dy * 0.005, 0.25, 1.53);
    }
    draw();
  };
  canvas.onpointerup = canvas.onpointercancel = (e) => {
    if (!drag || drag.start.pointerId !== e.pointerId) return;
    const { item, next, moved, pan } = drag;
    drag = undefined;
    canvas.style.cursor = "grab";
    (highlight.material as T.LineBasicMaterial).color.set(0x008464);
    if (item) {
      if (next && e.type === "pointerup") actions.move(next);
      else {
        position(pieces.getObjectByName(item.id)!, item);
        if (moved) actions.blocked();
      }
      actions.select(item.id);
      draw();
    } else if (!pan && !moved) actions.select();
  };
  function magnify(factor: number) {
    zoom = T.MathUtils.clamp(zoom * factor, 0.45, 4);
    actions.zoom(Math.round(100 * zoom));
    draw();
  }
  canvas.onwheel = (e) => {
    e.preventDefault();
    const before = point(e);
    magnify(Math.exp(-e.deltaY * 0.0018));
    target.add(before.sub(point(e)));
    draw();
  };
  return {
    update,
    magnify,
    target,
    previews,
    rotate(direction: number) {
      angle += (direction * Math.PI) / 4;
      draw();
    },
    reset() {
      fit();
      draw();
    },
    destroy() {
      resize.disconnect();
      dispose(scene);
      light.dispose();
      renderer.dispose();
    },
  };
}

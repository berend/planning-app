import { catalog } from "./furniture";
import { valid, type Item } from "./layout";
import { floors } from "./plan";
import { seed } from "./seed";

const key = "forma:layout:v1";

export function parseLayout(text: string): Item[] {
  const items = JSON.parse(text)?.items;
  if (!Array.isArray(items)) throw Error("Missing furniture list");
  const accepted: Item[] = [];
  const ids = new Set<string>();
  for (const item of items) {
    if (
      typeof item?.id !== "string" ||
      !item.id ||
      ids.has(item.id) ||
      !catalog.some((entry) => entry.kind === item.kind) ||
      !Number.isInteger(item.floor) ||
      !floors[item.floor] ||
      !Number.isFinite(item.x) ||
      !Number.isFinite(item.y) ||
      ![0, 90, 180, 270].includes(item.rotation) ||
      !valid(item, accepted)
    )
      throw Error("Invalid furniture or placement");
    ids.add(item.id);
    accepted.push(item);
  }
  return accepted;
}

export function loadLayout() {
  try {
    const text = localStorage.getItem(key);
    return { items: text === null ? seed : parseLayout(text), failed: false };
  } catch {
    return { items: seed, failed: true };
  }
}

export function saveLayout(items: Item[]) {
  localStorage.setItem(key, JSON.stringify({ items }));
}

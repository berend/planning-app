import { catalog } from "./furniture";
import { valid, type Item } from "./layout";
import { floors as builtIn, type Floor } from "./plan";
import { compilePlan, type Plan } from "./customPlan";
import { seed } from "./seed";

const key = "forma:layout:v1";

export type Project = { plan?: Plan; floors: Floor[]; items: Item[] };
export const example: Project = { floors: builtIn, items: seed };

export function parseLayout(text: string): Project {
  const data = JSON.parse(text);
  if (!data || typeof data !== "object" || Object.keys(data).some((k) => k !== "items" && k !== "plan"))
    throw Error("Expected a JSON object with plan and/or items");
  const { plan, floors } =
    data.plan === undefined ? { plan: undefined, floors: builtIn } : compilePlan(data.plan);
  const items = data.items === undefined && plan ? [] : data.items;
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
      !valid(item, accepted, floors[item.floor])
    )
      throw Error("Invalid furniture or placement");
    ids.add(item.id);
    accepted.push(item);
  }
  return { plan, floors, items: accepted };
}

export function loadLayout() {
  try {
    const text = localStorage.getItem(key);
    return { project: text === null ? example : parseLayout(text), failed: false };
  } catch {
    return { project: example, failed: true };
  }
}

export function serialize({ plan, items }: Project) {
  return JSON.stringify({ plan, items }, null, 2);
}

export function saveLayout(project: Project) {
  localStorage.setItem(key, serialize(project));
}

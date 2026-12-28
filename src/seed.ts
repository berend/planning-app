import { catalog } from "./furniture";
import type { Item } from "./layout";

// Editable example arrangement for a new database.
const rooms: [string, number, number, number?][][] = [
  [
    ["plant", 0.85, 0.85],
    ["dining", 2.4, 2.1],
    ["chair", 1.94, 1.31],
    ["chair", 2.86, 1.31],
    ["chair", 1.94, 2.89, 180],
    ["chair", 2.86, 2.89, 180],
    ["chair", 1.15, 2.1, 270],
    ["chair", 3.65, 2.1, 90],
    ["kitchen", 5.81, 0.735],
    ["island", 6.1, 2.22],
    ["plant", 7.65, 0.85],
    ["sofa", 2.05, 4.84],
    ["coffee", 2.1, 6.12],
    ["armchair", 3.63, 6.21, 90],
    ["tv", 2.1, 7.89, 180],
    ["plant", 0.83, 7.64],
    ["shelf", 4.295, 7.43, 90],
    ["desk", 9.54, 0.8],
    ["chair", 9.54, 1.51, 180],
    ["shelf", 11.035, 1.1, 90],
    ["armchair", 10.55, 3.37, 90],
    ["plant", 8.55, 1.68],
    ["toilet", 10.46, 4.57],
    ["wardrobe", 10.91, 7.17, 90],
    ["plant", 5.04, 7.61],
    ["nightstand", 9.66, 5.83, 180],
  ],
  [
    ["single", 1.05, 1.6],
    ["desk", 3.39, 0.76],
    ["chair", 3.39, 1.5, 180],
    ["shelf", 2, 4.015, 180],
    ["single", 1.05, 6.95, 180],
    ["desk", 3.39, 7.74, 180],
    ["chair", 3.39, 7],
    ["plant", 0.86, 4.79],
    ["wardrobe", 5.5, 0.71],
    ["wardrobe", 7.05, 1.55, 90],
    ["bed", 9.7, 1.46],
    ["nightstand", 8.5, 0.65],
    ["nightstand", 10.9, 0.65],
    ["plant", 10.76, 3.76],
    ["bath", 9.8, 7.67, 180],
    ["toilet", 8.65, 4.69],
    ["armchair", 6.3, 6.53],
    ["plant", 7.42, 7.62],
  ],
];
export const seed: Item[] = rooms.flatMap((room, floor) =>
  room.map(([kind, x, y, rotation = 0], n) => {
    const { w, d, h } = catalog.find((c) => c.kind === kind)!;
    return { id: `${floor}-${n}`, floor, kind, x, y, rotation, w, d, h };
  }),
);

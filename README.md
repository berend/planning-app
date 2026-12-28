# Forma

Static house planner built with React, TypeScript and Three.js.

With Node 24 and pnpm 12 installed, run `pnpm install` and `pnpm dev` from
the project root. Open the printed URL in a WebGL 2 browser.

Furniture on both floors saves automatically in the current browser's
`localStorage`. A new browser or origin starts with an example layout.
Use **My house → Export JSON** to back up your layout before clearing site
data or moving from localhost to GitHub Pages. **Import JSON** replaces both
floors after checking the furniture and positions. Undo restores the previous
layout. These files contain furniture, not architectural plans.

`src/plan.ts` describes the two floors from `Architec-8.sc` and the
floor drawings. It uses metres, with the origin at the upper left. Walls and
stairwells are fixed, and the staircase is schematic. The editor checks rotated
rectangular footprints against the floor outline, walls, openings, stairs and
other furniture. Door swing arcs and sloped roof clearance are not modelled.

- Drag empty space to orbit; Shift-drag or right-drag to pan. Scroll to zoom.
- Auto walls fade and lower as you rotate. Use Full or Low for a fixed view.
- Add furniture from the catalogue. Drag to move; a red outline means the drop
  will be rejected. Edges snap within 10 cm.
- Click furniture to rotate, delete or edit dimensions in centimetres.
  Press Enter or leave a field to apply it. Escape closes the panel.
- Undo with Cmd/Ctrl+Z and redo with Cmd/Ctrl+Shift+Z.

## GitHub Pages

Select **Settings → Pages → Build and deployment → Source → GitHub Actions**
in the repository. Push to `main` or run **Deploy Forma** manually. The workflow
runs `pnpm test` and `pnpm build`, then publishes only `dist/`. Relative asset
URLs support both repository subpaths and custom domains. The published app
includes the floor geometry and example layout, not local edits or backups.

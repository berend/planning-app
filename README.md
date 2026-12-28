# Forma

Static house planner built with React, TypeScript and Three.js.

With Node 24 and pnpm 12 installed, run `pnpm install` and `pnpm dev` from
the project root. Open the printed URL in a WebGL 2 browser.

Furniture on both floors saves automatically in the current browser's
`localStorage`. A new browser or origin starts with an example layout.
Use **My plan → Save complete Plan** before clearing site data, switching devices
or starting another plan. **Load Plan** restores a saved plan with its furniture.
Undo restores the previous project until you reload the page.

## Use your own floor plan

1. Open **My plan → How to create your Layout** and click **Copy prompt**.
2. Paste it into a vision-capable assistant and attach a straight-on photo
   or scan of each floor. Include at least one known length per drawing,
   ideally the outer width and depth. Crop out addresses and title blocks.
3. Answer measurement questions and save the returned JSON as `floor-plan.json`.
4. Choose **My plan → New Plan from your Layout** to start without furniture. Check window and door locations and
   room dimensions against the drawing before relying on the result. If
   Forma rejects a file, send the error and JSON back for correction.

The app reads JSON locally. No image upload or AI account is needed in Forma.
To try it without an assistant, save the complete example object at the end
of the [prompt](src/floor-plan-prompt.txt) as a JSON file.

The version 1 `plan` contains floors, non-overlapping rectangular slabs,
horizontal and vertical walls, openings and optional stair footprints in
integer millimetres. Opening offsets are relative to each wall's start.
The [validator](src/customPlan.ts) converts them to metres for rendering and
placement. Custom plans start empty; subsequent exports include the plan
and furniture (`items`, in metres). Older items-only files use the built-in
house. Diagonal or curved custom walls are not supported.

## Built-in house and controls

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

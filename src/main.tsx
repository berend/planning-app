import { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  Check,
  ChevronDown,
  Download,
  Upload,
  Save,
  Layers3,
  RotateCcw,
  RotateCw,
  Undo2,
  Redo2,
  Plus,
  Minus,
  Scan,
  X,
  Trash2,
  Mouse,
  Box,
  Search,
  BrickWall,
} from "lucide-react";
import "@fontsource-variable/inter";
import "./style.css";
import { viewport } from "./viewport";
import { floors } from "./plan";
import { catalog } from "./furniture";
import { valid, place, type Item } from "./layout";
import { loadLayout, parseLayout, saveLayout } from "./storage";
import type { Mode } from "./house";

const levels = ["Ground floor", "First floor"];
const modes: Mode[] = ["Auto", "Full", "Low"];

function App() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const view = useRef<ReturnType<typeof viewport>>(null);
  const [initial] = useState(loadLayout);
  const [items, setItems] = useState(initial.items);
  const current = useRef(items);
  const past = useRef<Item[][]>([]),
    future = useRef<Item[][]>([]);
  const [level, setLevel] = useState(0),
    [mode, setMode] = useState<Mode>("Auto");
  const [zoom, setZoom] = useState(100);
  const [selected, select] = useState<string>();
  const [panel, setPanel] = useState("");
  const [query, search] = useState("");
  const [images, setImages] = useState(new Map<string, string>());
  const [saved, setSaved] = useState(!initial.failed);
  const file = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState("");
  const timer = useRef(0);
  const autosave = useRef(!initial.failed);
  const active = items.find((i) => i.id === selected && i.floor === level);
  function notice(text = "Not enough space here") {
    setMessage(text);
    clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setMessage(""), 2300);
  }
  function save(next: Item[]) {
    try {
      saveLayout(next);
      autosave.current = true;
      setSaved(true);
    } catch {
      setSaved(false);
      notice("Save failed. Export JSON to keep your changes.");
    }
  }
  function download() {
    const link = document.createElement("a");
    const blob = new Blob([JSON.stringify({ items }, null, 2)], { type: "application/json" });
    link.href = URL.createObjectURL(blob);
    link.download = "forma-layout.json";
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    setPanel("");
  }
  async function restore(backup: File) {
    setPanel("");
    try {
      const next = parseLayout(await backup.text());
      select(undefined);
      commit(next);
    } catch {
      notice("Could not import this layout. Check the JSON and furniture positions.");
    }
  }
  function commit(next: Item[], record = true) {
    if (record) {
      past.current = [...past.current.slice(-49), current.current];
      future.current = [];
    }
    current.current = next;
    setItems(next);
    if (autosave.current) save(next);
  }
  function history(redo: boolean) {
    const next = (redo ? future : past).current.pop();
    if (!next) return;
    (redo ? past : future).current.push(current.current);
    select(undefined);
    commit(next, false);
  }
  function change(item: Item) {
    if (!valid(item, current.current)) return notice();
    commit(current.current.map((i) => (i.id === item.id ? item : i)));
  }
  useEffect(() => {
    const v = viewport(canvas.current!, {
      select(id) {
        select(id);
        setPanel("");
      },
      move: change,
      zoom: setZoom,
      blocked: () => notice(),
    });
    view.current = v;
    if (initial.failed) notice("Could not load local data. Autosave paused.");
    function key(e: KeyboardEvent) {
      if (e.key === "Escape") {
        select(undefined);
        setPanel("");
      }
      if (e.target instanceof HTMLInputElement) return;
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "z") {
        e.preventDefault();
        history(e.shiftKey);
      }
    }
    window.addEventListener("keydown", key);
    return () => {
      window.removeEventListener("keydown", key);
      v.destroy();
    };
  }, []);
  useEffect(() => view.current?.update(items, level, mode, selected), [items, level, mode, selected]);
  function toggle(name: string) {
    select(undefined);
    search("");
    setPanel(panel === name ? "" : name);
    if (name === "catalog") setImages(view.current!.previews());
  }
  function add({ kind, w, d, h }: (typeof catalog)[number]) {
    const target = view.current!.target;
    const piece = place(
      { id: crypto.randomUUID(), kind, w, d, h, floor: level, rotation: 0, x: target.x, y: target.z },
      items,
    );
    if (!piece) return notice("No space for this item on this floor");
    commit([...items, piece]);
    setPanel("");
    select(piece.id);
  }
  return (
    <>
      <header>
        <div className="brand">
          <svg width="34" height="36" viewBox="0 0 34 36" fill="currentColor">
            <path d="M1 10 17 1l16 9-7 4-9-5-9 5v10l-7-4zM1 23l7 4 9-5v-8l7 4v8L8 35l-7-4zM26 17l7-4v13l-7 4z" />
          </svg>
          Forma
        </div>
        <i />
        <div className="files">
          <button title="Layout files" aria-expanded={panel === "files"} onClick={() => toggle("files")}>
            <span className="title">My house</span>
            <ChevronDown />
          </button>
          {panel === "files" && (
            <div className="float menu">
              <button onClick={download}>
                <Download />
                Export JSON
              </button>
              <button onClick={() => file.current?.click()}>
                <Upload />
                Import JSON
              </button>
            </div>
          )}
          <input
            hidden
            ref={file}
            type="file"
            accept=".json,application/json"
            onChange={(e) => {
              const backup = e.target.files?.[0];
              e.target.value = "";
              if (backup) void restore(backup);
            }}
          />
        </div>
        <div className="spacer" />
        {!saved ? (
          <button title="Save current layout locally" onClick={() => save(items)}>
            <Save /> Save
          </button>
        ) : (
          <span className="saved">
            <Check size={18} />
            Saved locally
          </span>
        )}
        <i />
        <button title="Undo" disabled={!past.current.length} onClick={() => history(false)}>
          <Undo2 />
        </button>
        <button title="Redo" disabled={!future.current.length} onClick={() => history(true)}>
          <Redo2 />
        </button>
        <button className="primary" onClick={() => toggle("catalog")}>
          <Plus />
          Add furniture
        </button>
      </header>
      <main>
        <canvas ref={canvas} aria-label="Interactive 3D house plan" />
        <div className="options">
          <div>
            <button className="float" onClick={() => toggle("floor")}>
              <Layers3 />
              {levels[level]}
              <ChevronDown />
            </button>
            {panel === "floor" && (
              <div className="float menu">
                {floors.map((f, n) => (
                  <button
                    key={f.name}
                    onClick={() => {
                      setLevel(n);
                      setPanel("");
                      view.current?.reset();
                    }}
                  >
                    {levels[n]}
                    {n === level && <Check />}
                  </button>
                ))}
              </div>
            )}
          </div>
          <div>
            <button className="float" onClick={() => toggle("walls")}>
              <BrickWall />
              Walls: {mode}
              <ChevronDown />
            </button>
            {panel === "walls" && (
              <div className="float menu">
                {modes.map((m) => (
                  <button
                    key={m}
                    onClick={() => {
                      setMode(m);
                      setPanel("");
                    }}
                  >
                    {m}
                    {m === mode && <Check />}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
        {panel === "catalog" && (
          <aside className="float">
            <h2>
              Furniture
              <button title="Close" onClick={() => setPanel("")}>
                <X />
              </button>
            </h2>
            <label className="search">
              <Search />
              <input
                autoFocus
                placeholder="Search furniture"
                value={query}
                onChange={(e) => search(e.target.value)}
              />
            </label>
            <div className="catalog">
              {catalog
                .filter((c) => c.name.toLowerCase().includes(query.toLowerCase()))
                .map((c) => (
                  <button key={c.kind} onClick={() => add(c)}>
                    <img alt="" src={images.get(c.kind)} />
                    {c.name}
                  </button>
                ))}
            </div>
          </aside>
        )}
        {active && (
          <aside className="float edit">
            <h2>
              <Box />
              {catalog.find((c) => c.kind === active.kind)?.name}
              <button title="Close" onClick={() => select(undefined)}>
                <X />
              </button>
            </h2>
            {(["w", "d", "h"] as const).map((field, n) => (
              <label key={field}>
                {["Width", "Length", "Height"][n]}
                <input
                  type="number"
                  key={`${active.id}-${active[field]}`}
                  defaultValue={Math.round(active[field] * 100)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") e.currentTarget.blur();
                  }}
                  onBlur={(e) => {
                    const value = Number(e.target.value) / 100;
                    if (value === active[field]) return;
                    change({ ...active, [field]: value });
                    e.target.value = String(Math.round(active[field] * 100));
                  }}
                />
                cm
              </label>
            ))}
            <footer>
              <button onClick={() => change({ ...active, rotation: (active.rotation + 90) % 360 })}>
                <RotateCw />
                Rotate
              </button>
              <button
                title="Delete furniture"
                onClick={() => {
                  commit(items.filter((i) => i !== active));
                  select(undefined);
                }}
              >
                <Trash2 />
              </button>
            </footer>
          </aside>
        )}
        {message && (
          <div className="notice" role="status">
            {message}
          </div>
        )}
        <div className="hint">
          <Mouse size={16} />
          Drag to rotate <b /> Scroll to zoom
        </div>
        <div className="toolbar float">
          <button title="Rotate left" onClick={() => view.current?.rotate(-1)}>
            <RotateCcw />
          </button>
          <button title="Rotate right" onClick={() => view.current?.rotate(1)}>
            <RotateCw />
          </button>
          <i />
          <button title="Zoom out" onClick={() => view.current?.magnify(1 / 1.2)}>
            <Minus />
          </button>
          <span>{zoom}%</span>
          <button title="Zoom in" onClick={() => view.current?.magnify(1.2)}>
            <Plus />
          </button>
          <i />
          <button title="Fit to view" onClick={() => view.current?.reset()}>
            <Scan />
          </button>
        </div>
      </main>
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);

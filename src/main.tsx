import { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  Check,
  ChevronDown,
  CircleHelp,
  Info,
  Copy,
  FilePlus2,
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
import { catalog } from "./furniture";
import { valid, place, type Item } from "./layout";
import { loadLayout, parseLayout, saveLayout, serialize, type Project } from "./storage";
import prompt from "./floor-plan-prompt.txt?raw";
import type { Mode } from "./house";

const modes: Mode[] = ["Auto", "Full", "Low"];

function App() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const view = useRef<ReturnType<typeof viewport>>(null);
  const [initial] = useState(loadLayout);
  const [project, setProject] = useState(initial.project);
  const { items, floors } = project;
  const current = useRef(project);
  const past = useRef<Project[]>([]),
    future = useRef<Project[]>([]);
  const [level, setLevel] = useState(0),
    [mode, setMode] = useState<Mode>("Auto");
  const [zoom, setZoom] = useState(100);
  const [selected, select] = useState<string>();
  const [panel, setPanel] = useState("");
  const [query, search] = useState("");
  const [images, setImages] = useState(new Map<string, string>());
  const [saved, setSaved] = useState(!initial.failed);
  const file = useRef<HTMLInputElement>(null);
  const upload = useRef<"new" | "load">("load");
  const guide = useRef<HTMLDialogElement>(null);
  const about = useRef<HTMLDialogElement>(null);
  const [copyStatus, setCopyStatus] = useState<"idle" | "copied" | "failed">("idle");
  const [message, setMessage] = useState("");
  const timer = useRef(0);
  const autosave = useRef(!initial.failed);
  const active = items.find((i) => i.id === selected && i.floor === level);
  function notice(text = "Not enough space here", duration = 2300) {
    setMessage(text);
    clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setMessage(""), duration);
  }
  function save(next: Project) {
    try {
      saveLayout(next);
      autosave.current = true;
      setSaved(true);
    } catch {
      setSaved(false);
      notice("Local save failed. Use Save complete Plan to download a copy.");
    }
  }
  function download() {
    const link = document.createElement("a");
    const blob = new Blob([serialize(project)], { type: "application/json" });
    link.href = URL.createObjectURL(blob);
    link.download = "forma-plan.json";
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    setPanel("");
  }
  function chooseFile(action: "new" | "load") {
    upload.current = action;
    file.current?.click();
  }
  async function restore(backup: File, action: "new" | "load") {
    setPanel("");
    try {
      const next = parseLayout(await backup.text());
      if (action === "new") {
        if (!next.plan) throw Error("This file only contains furniture. Use Load Plan instead.");
        next.items = [];
      }
      select(undefined);
      commit(next);
    } catch (error) {
      notice(error instanceof Error ? error.message : "Could not import this layout.", 12000);
    }
  }
  function commit(next: Project, record = true) {
    if (record) {
      past.current = [...past.current.slice(-49), current.current];
      future.current = [];
    }
    if (current.current.floors !== next.floors) setLevel(0);
    current.current = next;
    setProject(next);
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
    const p = current.current;
    if (!valid(item, p.items, p.floors[item.floor])) return notice();
    commit({ ...p, items: p.items.map((i) => (i.id === item.id ? item : i)) });
  }
  useEffect(() => {
    const v = viewport(canvas.current!, initial.project.floors[0], {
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
      if (guide.current?.open || about.current?.open) return;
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
  useEffect(
    () => view.current?.update(items, floors[level], level, mode, selected),
    [items, floors, level, mode, selected],
  );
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
      floors[level],
    );
    if (!piece) return notice("No space for this item on this floor");
    commit({ ...project, items: [...items, piece] });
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
          <button aria-label="My plan" aria-expanded={panel === "files"} onClick={() => toggle("files")}>
            <span className="title">My plan</span>
            <ChevronDown />
          </button>
          {panel === "files" && (
            <div className="float menu">
              <button onClick={() => chooseFile("new")}>
                <FilePlus2 />
                New Plan from your Layout
              </button>
              <button onClick={download}>
                <Download />
                Save complete Plan
              </button>
              <button onClick={() => chooseFile("load")}>
                <Upload />
                Load Plan
              </button>
              <button
                onClick={() => {
                  setPanel("");
                  setCopyStatus("idle");
                  guide.current?.showModal();
                }}
              >
                <CircleHelp />
                How to create your Layout
              </button>
              <button
                onClick={() => {
                  setPanel("");
                  about.current?.showModal();
                }}
              >
                <Info />
                About this app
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
              if (backup) void restore(backup, upload.current);
            }}
          />
        </div>
        <div className="spacer" />
        {!saved ? (
          <button title="Save current layout locally" onClick={() => save(project)}>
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
      <dialog
        ref={guide}
        aria-labelledby="guide-title"
        onClick={(e) => {
          if (e.target === e.currentTarget) guide.current?.close();
        }}
      >
        <section>
          <h2 id="guide-title">
            How to create your Layout
            <button title="Close" onClick={() => guide.current?.close()}>
              <X />
            </button>
          </h2>
          <ol>
            <li>
              Take clear photos of the floor plan from your landlord or architect. Make sure the measurements
              are readable.
            </li>
            <li>
              Upload the photos to an AI chat that accepts images. Copy the prompt below, paste it into the
              chat and send it.
              <button
                className="primary"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(prompt);
                    setCopyStatus("copied");
                  } catch {
                    setCopyStatus("failed");
                  }
                }}
              >
                {copyStatus === "copied" ? <Check /> : <Copy />}
                <span aria-live="polite">{copyStatus === "copied" ? "Prompt copied" : "Copy prompt"}</span>
              </button>
              {copyStatus === "failed" && (
                <p role="alert">Allow clipboard access in your browser and try again.</p>
              )}
            </li>
            <li>
              Save the JSON file from the chat. In Forma, choose{" "}
              <strong>My plan → New Plan from your Layout</strong>, upload the file and start planning!
            </li>
          </ol>
        </section>
      </dialog>
      <dialog
        ref={about}
        aria-labelledby="about-title"
        onClick={(e) => {
          if (e.target === e.currentTarget) about.current?.close();
        }}
      >
        <section>
          <h2 id="about-title">
            About this app
            <button title="Close" onClick={() => about.current?.close()}>
              <X />
            </button>
          </h2>
          <p>Forma is a small app for planning your floor layout. I built it in a morning with help from AI tools.</p>
          <p>
            It’s just a webpage. Your plans stay on your device in your browser’s local storage.
            There’s no account or server-side storage. I don’t track you, and Forma never sends your
            floor plans anywhere.
          </p>
          <p>
            To move a plan to another device, use <strong>My plan → Save complete Plan</strong> to export
            it, then use <strong>Load Plan</strong> on the other device to import it.
          </p>
          <p>
            If you have feedback or find a bug, feel free to report an issue{" "}
            <a href="https://github.com/berend/planning-app/issues" target="_blank" rel="noopener noreferrer">
              here
            </a>.
          </p>
          <p>Cheers,<br />Berend</p>
        </section>
      </dialog>
      <main>
        <canvas ref={canvas} aria-label="Interactive 3D floor plan" />
        <div className="options">
          <div>
            <button className="float" onClick={() => toggle("floor")}>
              <Layers3 />
              {floors[level].name}
              <ChevronDown />
            </button>
            {panel === "floor" && (
              <div className="float menu">
                {floors.map((f, n) => (
                  <button
                    key={n}
                    onClick={() => {
                      setLevel(n);
                      setPanel("");
                    }}
                  >
                    {f.name}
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
                  commit({ ...project, items: items.filter((i) => i !== active) });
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

import { useEffect, useState, useMemo, useRef } from "react";
import { createRoot } from "react-dom/client";
import { X } from "lucide-react";
import { layout } from "./data/layout";
import DataCredit from "./components/DataCredit";
import { sources, fromNpy, names, type Source } from "./data/npy";
import {
  localView,
  opening,
  readLos,
  classify,
  events,
  type Matrices,
} from "./data/los";
import type { Filter } from "./types/traffic";
import { inject } from "./utils/metrics";
import TopBar from "./components/TopBar";
import NetworkCanvas from "./components/NetworkCanvas";
import NodeDiagnostics from "./components/NodeDiagnostics";
import TimelineBar from "./components/TimelineBar";
import WaterfallCanvas from "./components/WaterfallCanvas";
import "./style.css";
import { observations } from "./data/observations";

type Position = { day: number; center: number; t: number; node: string };
function start(day: number, center: number): Position {
  return { day, center, t: 0, node: String(center) };
}
function App({ initial }: { initial: Matrices }) {
  const [waiting, setWaiting] = useState<Source | null>(null);
  const generation = useRef(0);
  const imports = useRef(new Set<Source>());

  const [sourcesByName, setFiles] = useState<Partial<Record<Source, Matrices>>>(
    { [initial.name]: initial },
  );
  const [name, setName] = useState<Source>(initial.name);
  const memory = useRef(new Map<Source, Position>());
  const [pos, setPos] = useState(() => opening(initial));
  const [wave, setWave] = useState<{ node: number; time: number } | null>(null);
  const [playing, play] = useState(false),
    [rate, setRate] = useState(1),
    [filter, filterBy] = useState<Filter>("all"),
    [err, toggle] = useState(false),
    [msg, tell] = useState("");
  const file = sourcesByName[name]!;
  const { day, center, t, node } = pos;
  const base = useMemo(
    () => localView(file, day, center, layout),
    [file, day, center],
  );
  const n = Math.max(
    0,
    base.nodes.findIndex((s) => s.id === node),
  );
  const d = useMemo(() => {
    const data = wave ? inject(base, wave.time, wave.node) : base;
    return { ...data, regimes: classify(data.actual, n) };
  }, [base, wave, n]);
  const points = useMemo(() => events(d, n), [d, n]);
  const scene = { d, t, n, filter, shock: !!wave };
  function switchTo(key: Source, next: Position) {
    generation.current++;
    setWaiting(null);
    setName(key);
    setPos(next);
    setWave(null);
    play(false);
    filterBy("all");
    tell("");
    toggle(false);
    setRate(1);
  }
  async function change(key: Source, revert = false) {
    if (name === key && !revert && !waiting) return;
    const token = ++generation.current;
    if (!revert) memory.current.set(name, pos);
    play(false);
    let target = revert ? undefined : sourcesByName[key];
    try {
      if (!target) {
        setWaiting(key);
        target = await observations(key);
      }
      if (token !== generation.current) return;
      if (revert) {
        imports.current.delete(key);
        memory.current.delete(key);
      }
      setFiles((prev) => ({ ...prev, [key]: target }));
      switchTo(key, memory.current.get(key) ?? opening(target));
    } catch (e) {
      if (token === generation.current)
        tell("实测数据加载失败 · " + (e as Error).message);
    } finally {
      if (token === generation.current) setWaiting(null);
    }
  }
  function reset() {
    switchTo(name, opening(file));
  }
  function remove() {
    void change(name, true);
  }
  async function load(list: File[]) {
    const token = ++generation.current;
    setWaiting(null);
    play(false);
    try {
      const files = new Map(list.map((f) => [f.name.toLowerCase(), f]));
      const additions: Partial<Record<Source, Matrices>> = {};
      for (const key of sources) {
        const prefix = key === "LOS-LOOP" ? "los" : names[key],
          ext = key === "LOS-LOOP" ? ".csv" : ".npy";
        const speed = files.get(prefix + "_speed" + ext),
          adj = files.get(prefix + "_adj" + ext);
        if (!speed && !adj) continue;
        if (!speed || !adj)
          throw Error(
            "请一起选择 " +
              prefix +
              "_speed" +
              ext +
              " 和 " +
              prefix +
              "_adj" +
              ext,
          );
        additions[key] =
          key === "LOS-LOOP"
            ? readLos(await speed.text(), await adj.text())
            : fromNpy(key, await speed.arrayBuffer(), await adj.arrayBuffer());
      }
      if (token !== generation.current) return;
      const first = sources.find((k) => additions[k]);
      if (!first)
        throw Error(
          "请选择同组的速度与邻接文件，文件名前缀为 los、metr_la 或 pems_bay",
        );
      memory.current.set(name, pos);
      for (const key of sources)
        if (additions[key]) {
          memory.current.delete(key);
          imports.current.add(key);
        }
      setFiles((prev) => ({ ...prev, ...additions }));
      switchTo(first, opening(additions[first]!));
    } catch (e) {
      tell((e as Error).message);
    }
  }
  useEffect(() => {
    if (!playing) return;
    const timer = setInterval(
      () => setPos((p) => ({ ...p, t: (p.t + 1) % d.timestamps.length })),
      1800 / rate,
    );
    return () => clearInterval(timer);
  }, [playing, rate, d.timestamps.length]);
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (
        e.code === "Space" &&
        !e.repeat &&
        !(e.target instanceof HTMLSelectElement)
      ) {
        e.preventDefault();
        play((x) => !x);
      }
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);
  function select(i: number) {
    setPos((p) => ({ ...p, node: d.nodes[i].id }));
  }
  function shockAt(i = n) {
    if (!Number.isFinite(base.actual[t][i])) {
      tell("此处缺测，请选择有车速记录的时刻");
      return;
    }
    select(i);
    setWave({ node: i, time: t });
    play(true);
  }
  function jump(i: number) {
    play(false);
    setPos((p) => ({ ...p, t: i }));
  }
  return (
    <main className="has-source">
      <TopBar
        {...scene}
        csv={load}
        reset={reset}
        filterBy={filterBy}
        demo={!imports.current.has(name)}
        restore={remove}
        shockAt={() => shockAt()}
      />
      <div className="sourcebar">
        <div className="seg flex datasets" role="group" aria-label="数据集">
          {sources.map((k) => (
            <button key={k} aria-pressed={k === name} onClick={() => change(k)}>
              {waiting === k
                ? "载入中…"
                : k === "LOS-LOOP" && !imports.current.has(k)
                  ? "LOS-LOOP 同期"
                  : k}
            </button>
          ))}
        </div>
        <b className="local">
          {wave
            ? "模拟干预中"
            : imports.current.has(name)
              ? "本地导入"
              : "实测车速"}
        </b>
        <select
          aria-label="观测日"
          value={day}
          onChange={(e) => switchTo(name, start(+e.target.value, center))}
        >
          {Array.from(
            { length: Math.ceil(file.speed.length / 288) },
            (_, i) => (
              <option key={i} value={i}>
                第 {i + 1} 天
                {file.speed.length - i * 288 < 288 ? "（不完整）" : ""}
              </option>
            ),
          )}
        </select>
        <select
          aria-label="中心节点"
          value={center}
          onChange={(e) => switchTo(name, start(day, +e.target.value))}
        >
          {file.adj.map((_, i) => (
            <option key={i} value={i}>
              中心节点 {i}
            </option>
          ))}
        </select>
        <span>
          {d.nodes.length} / {file.adj.length} 节点 · 相对时间 · 示意路网
        </span>
        <strong>12 步持久性基线</strong>
        <DataCredit />
      </div>
      {msg && (
        <button role="alert" className="toast" onClick={() => tell("")}>
          {msg}
          <X />
        </button>
      )}
      <div className="stage">
        <NetworkCanvas
          {...scene}
          select={select}
          shockAt={shockAt}
          clear={() => setWave(null)}
        />
        <NodeDiagnostics {...scene} base={base} shockAt={() => shockAt()} />
      </div>
      <WaterfallCanvas {...scene} jump={jump} err={err} toggle={toggle} />
      <TimelineBar
        {...scene}
        playing={playing}
        play={play}
        jump={jump}
        rate={rate}
        setRate={setRate}
        points={points}
      />
    </main>
  );
}
const root = createRoot(document.getElementById("root")!);
async function boot() {
  root.render(<div className="p-6">正在载入洛杉矶首周实测车速…</div>);
  try {
    const initial = await observations("LOS-LOOP");
    root.render(<App initial={initial} />);
  } catch (e) {
    root.render(
      <div className="p-6">
        无法载入实测车速 · {(e as Error).message}
        <button onClick={boot}>重试</button>
      </div>,
    );
  }
}
void boot();

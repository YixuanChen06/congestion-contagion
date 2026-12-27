import { useLayoutEffect, useRef, type PointerEvent } from "react";
import { ChartNoAxesColumn } from "lucide-react";
import { stamp, type Scene } from "../types/traffic";
import { error, speed } from "../utils/colorScale";
import { current } from "../utils/metrics";
export default function WaterfallCanvas({
  d,
  t,
  n,
  filter,
  jump,
  err,
  toggle,
}: Scene & {
  jump: (t: number) => void;
  err: boolean;
  toggle: (b: boolean) => void;
}) {
  const ref = useRef<HTMLCanvasElement>(null),
    T = d.timestamps.length;
  const left = 64,
    right = 22;
  useLayoutEffect(() => {
    const el = ref.current!,
      c = el.getContext("2d")!;
    const groups = [...new Set(d.nodes.map((a) => a.corridor))];
    const rows = d.nodes
      .map((a, i) => ({ ...a, i }))
      .sort(
        (a, b) =>
          groups.indexOf(a.corridor) - groups.indexOf(b.corridor) ||
          (a.orderIndex ?? a.i) - (b.orderIndex ?? b.i),
      );
    function draw() {
      const w = el.clientWidth,
        h = el.clientHeight,
        scale = devicePixelRatio;
      el.width = w * scale;
      el.height = h * scale;
      c.scale(scale, scale);
      const focusRow = rows.findIndex((a) => a.i === n);
      const rw = (w - left - right) / T,
        rh = (h - 25) / rows.length;
      c.font = "11px system-ui";
      c.textBaseline = "middle";
      let start = 0;
      rows.forEach((node, j) => {
        const y = 3 + rh * j;
        for (let i = 0; i < T; i++) {
          const v = err ? current(d, i, node.i) : d.actual[i][node.i];
          c.fillStyle = isFinite(v)
            ? (err ? error : speed)(v, d.unit)
            : "#101726";
          c.globalAlpha =
            (filter === "all" || d.regimes[i] === filter ? 1 : 0.26) *
            (j === focusRow ? 1 : err ? 0.92 : 0.77);
          c.fillRect(left + rw * i, y, rw + 0.25, rh + 0.2);
        }
        c.globalAlpha = 1;
        if (node.i === n) {
          c.fillStyle = "white";
          c.fillRect(left - 6, y, 4, rh);
        }
        if (node.corridor !== rows[j + 1]?.corridor) {
          c.fillStyle = "#0b101a";
          c.fillRect(left, y + rh - 1, w - left, 2);
          c.fillStyle = "#b4c2d4";
          c.textAlign = "right";
          if ((j + 1 - start) * rh >= 10 || groups.length <= 3)
            c.fillText(
              node.corridor,
              left - 12,
              3 + ((start + j + 1) * rh) / 2,
              49,
            );
          start = j + 1;
        }
      });
      const total = Math.min(T, w < 600 ? 4 : 12);
      for (let i = 0; i <= total; i++) {
        const k = Math.floor((i * T) / total);
        if (
          k === T &&
          (T * d.stepMinutes !== 1440 || stamp(d.timestamps[0]) !== "00:00")
        )
          continue;
        const x = left + k * rw;
        c.textAlign = "center";
        c.fillStyle = "#91a4bc";
        c.font = "11px monospace";
        c.fillText(k === T ? "24:00" : stamp(d.timestamps[k]), x, h - 10, 48);
        c.fillStyle = "#0b13222b";
        c.fillRect(x, 3, 1, h - 25);
      }
    }
    const observer = new ResizeObserver(draw);
    observer.observe(el);
    draw();
    return () => observer.disconnect();
  }, [d, n, err, filter]);
  function move(e: PointerEvent<HTMLCanvasElement>) {
    const r = e.currentTarget.getBoundingClientRect();
    jump(
      Math.max(
        0,
        Math.min(
          T - 1,
          Math.floor(
            ((e.clientX - r.left - left) / (r.width - left - right)) * T,
          ),
        ),
      ),
    );
  }
  return (
    <section className="water">
      <div className="panelhead">
        <h2>
          <ChartNoAxesColumn />
          时空瀑布图
          <small>示意路径排序 · 拖动定位时间</small>
        </h2>
        <div className="flex items-center gap-5">
          <div className={"legend " + (err ? "error" : "")}>
            {err ? "低误差" : "拥堵"}
            <i />
            {err ? "高误差" : "畅通"} · {d.unit}
          </div>
          <div className="seg flex">
            <button aria-pressed={!err} onClick={() => toggle(false)}>
              车速热力图
            </button>
            <button aria-pressed={err} onClick={() => toggle(true)}>
              预测误差热力图
            </button>
          </div>
        </div>
      </div>
      <div className="relative flex-1 min-h-0">
        <canvas
          ref={ref}
          className="cursor-ew-resize touch-none"
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            move(e);
          }}
          onPointerMove={(e) => {
            if (e.currentTarget.hasPointerCapture(e.pointerId)) move(e);
          }}
        />
        <div className="headtrack" style={{ left, right }}>
          <div style={{ left: ((t + 0.5) / T) * 100 + "%" }} />
        </div>
      </div>
    </section>
  );
}

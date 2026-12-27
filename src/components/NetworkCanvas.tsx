import { useEffect, useRef, useState, type PointerEvent } from "react";
import { Waypoints, MousePointer2 } from "lucide-react";
import { labels, type Scene } from "../types/traffic";
import { mph, speed } from "../utils/colorScale";
import { distances, current } from "../utils/metrics";

function map(c: CanvasRenderingContext2D, w: number, h: number) {
  c.fillStyle = "#0d1521";
  c.fillRect(0, 0, w, h);
  for (let k = 0; k < 4; k++) {
    c.save();
    c.beginPath();
    c.rect(
      (k % 2) * w * 0.52,
      Math.floor(k / 2) * h * 0.53,
      w * 0.52,
      h * 0.53,
    );
    c.clip();
    c.rotate([-0.32, 0.27, 0.16, -0.44][k]);
    for (let i = -50; i < 100; i++)
      for (let j = -50; j < 100; j++) {
        const x = i * 26,
          y = j * 16;
        if (x < -w || x > w * 1.4 || y < -h || y > h + w * 0.5) continue;
        c.fillStyle = Math.sin(i * 65 + j * 34) > 0 ? "#131e2d" : "#111c2a";
        c.fillRect(
          x,
          y,
          25 - (i % 5 === 0 ? 3 : 0),
          15 - (j % 6 === 0 ? 3 : 0),
        );
      }
    c.restore();
  }
  c.strokeStyle = "#202e3f";
  c.lineWidth = 1.5;
  for (let i = 0; i < 8; i++) {
    c.beginPath();
    c.moveTo(-5, h * i * 0.21);
    c.bezierCurveTo(
      w * 0.5,
      h * (i * 0.22 - 0.52),
      w * 0.62,
      h * i * 0.25,
      w * 1.1,
      h * (i * 0.15 - 0.35),
    );
    c.stroke();
  }
  c.beginPath();
  c.moveTo(w * 0.66, -10);
  c.bezierCurveTo(w * 0.45, h * 0.37, w, h * 0.68, w * 0.79, h * 1.1);
  c.strokeStyle = "#192d40";
  c.lineWidth = 23;
  c.stroke();
  c.lineWidth = 20;
  c.strokeStyle = "#0a1d30";
  c.stroke();
}
export default function NetworkCanvas({
  d,
  t,
  n,
  select,
  shock,
  shockAt,
  clear,
}: Scene & {
  select: (i: number) => void;
  shockAt: (i: number) => void;
  clear: () => void;
}) {
  const ref = useRef<HTMLCanvasElement>(null),
    [tip, hover] = useState({ i: -1, x: 0, y: 0 }),
    frame = useRef({ t, n, i: -1 });
  frame.current = { t, n, i: tip.i };
  useEffect(() => {
    const el = ref.current!,
      c = el.getContext("2d")!,
      bg = document.createElement("canvas");
    let w = 0,
      h = 0,
      ratio = 0,
      raf = 0,
      last = 0,
      focus = -1,
      lit = new Set<string>();
    const index = new Map(d.nodes.map((a, i) => [a.id, i]));
    const roads = d.edges.map((e) => ({
      a: index.get(e.from)!,
      b: index.get(e.to)!,
      p: 0,
    }));
    function draw(time: number) {
      const delta = Math.min(0.05, (time - last) / 1000);
      last = time;
      if (
        w !== el.clientWidth ||
        h !== el.clientHeight ||
        ratio !== devicePixelRatio
      ) {
        w = el.clientWidth;
        h = el.clientHeight;
        ratio = devicePixelRatio;
        bg.width = el.width = w * ratio;
        bg.height = el.height = h * ratio;
        c.scale(ratio, ratio);
        const g = bg.getContext("2d")!;
        g.scale(ratio, ratio);
        map(g, w, h);
      }
      c.drawImage(bg, 0, 0, w, h);
      const { t, n, i } = frame.current;
      if (n !== focus) {
        focus = n;
        lit = new Set([
          ...distances(d, n).keys(),
          ...distances(d, n, false).keys(),
        ]);
      }
      const xy = d.nodes.map((a) => [a.x * w, a.y * h]),
        v = d.actual[t],
        u = d.unit;
      c.lineCap = "round";
      roads.forEach((r) => {
        const { a, b } = r,
          [x, y] = xy[a],
          [X, Y] = xy[b],
          dx = X - x,
          dy = Y - y;
        const av = (v[a] + v[b]) / 2,
          s = mph(av, u),
          color = speed(av, u);
        c.globalAlpha =
          lit.has(d.nodes[a].id) && lit.has(d.nodes[b].id) ? 1 : 0.22;
        const grad = c.createLinearGradient(x, y, X, Y);
        grad.addColorStop(0, speed(v[a], u));
        grad.addColorStop(1, speed(v[b], u));
        const bend = dy * 0.16;
        c.beginPath();
        c.moveTo(x, y);
        c.quadraticCurveTo(x + dx * 0.5, y + dy * 0.5 + bend, X, Y);
        c.strokeStyle = "#080c14";
        c.lineWidth = 11;
        c.stroke();
        c.strokeStyle = grad;
        c.shadowColor = color;
        c.shadowBlur = 14 * ratio;
        c.lineWidth = 6;
        c.stroke();
        c.shadowBlur = 0;
        c.strokeStyle = "#0b1429a8";
        c.lineWidth = 3.5;
        c.stroke();
        if (!Number.isFinite(s)) return;
        const count = Math.ceil(
          (1.6 + Math.max(0, 58 - s) / 11) *
            Math.max(0.7, Math.hypot(dx, dy) / 64),
        );
        r.p = (r.p + delta * (0.05 + s * 0.012)) % 1;
        c.shadowColor = color;
        c.shadowBlur = 6 * ratio;
        c.strokeStyle = s < 35 ? "#ffa0ad" : "#ccffff";
        c.lineWidth = 1.8;
        for (let j = 0; j < count; j++) {
          const p = (r.p + j / count) % 1;
          c.beginPath();
          for (const q of [p, Math.min(1, p + 0.05)])
            c.lineTo(x + dx * q, y + dy * q + 2 * q * (1 - q) * bend);
          c.stroke();
        }
        c.shadowBlur = 0;
        c.save();
        c.translate(x + dx * 0.52, y + dy * 0.52 + bend * 0.5);
        c.rotate(Math.atan2(dy, dx));
        c.beginPath();
        c.moveTo(-2, -3);
        c.lineTo(1, 0);
        c.lineTo(-2, 3);
        c.stroke();
        c.restore();
      });
      d.nodes.forEach((node, j) => {
        const [x, y] = xy[j],
          col = speed(v[j], u),
          active = j === n || j === i;
        c.globalAlpha = lit.has(node.id) || active ? 1 : 0.35;
        function circle(
          radius: number,
          fill: string,
          stroke: string,
          width: number,
        ) {
          c.beginPath();
          c.arc(x, y, radius, 0, Math.PI * 2);
          c.fillStyle = fill;
          c.fill();
          c.strokeStyle = stroke;
          c.lineWidth = width;
          c.stroke();
        }
        if (active) {
          circle(19 + Math.sin(time / 400) * 3, col + "28", col + "88", 1);
          circle(12, col + "55", "#ffffff", 1.6);
        }
        circle(active ? 8 : w < 520 ? 4 : 6, "#0b1322", col, 2);
        circle(active ? 5 : 2.5, active ? "white" : col, col, 0.5);
        c.font = "11px ui-monospace,monospace";
        c.textAlign = "center";
        c.fillStyle = "#bfcbdb";
        if (!active && d.nodes.length <= 45 && (w > 640 || j % 3 === 0))
          c.fillText(
            node.id,
            j === 27 ? x + 23 : x,
            y + (j === 27 ? 4 : j >= 21 || j <= 9 ? 21 : -14),
            36,
          );
      });
      c.globalAlpha = 1;
      const [x, y] = xy[n],
        node = d.nodes[n],
        col = speed(v[n], u);

      const bx = Math.max(5, Math.min(w - 119, x - 57));
      let by = 5,
        best = Infinity;
      for (let top = 6; top <= h - 59; top += 5) {
        const cost =
          Math.abs(top + 26 - y) +
          xy.reduce(
            (sum, [px, py], k) =>
              sum +
              (px > bx - 15 && px < bx + 129 && py > top - 21 && py < top + 75
                ? k === n
                  ? 5000
                  : 140
                : 0),
            0,
          );
        if (cost < best) {
          best = cost;
          by = top;
        }
      }
      c.strokeStyle = col;
      c.lineWidth = 1;
      c.setLineDash([3, 4]);
      c.beginPath();
      c.moveTo(x, y + (by > y ? 14 : -14));
      c.lineTo(bx + 57, by > y ? by : by + 53);
      c.stroke();
      c.setLineDash([]);

      c.beginPath();
      c.roundRect(bx, by, 114, 53, 8);
      c.fillStyle = "#0b111ff2";
      c.fill();
      c.strokeStyle = col;
      c.lineWidth = 1;
      c.stroke();
      c.textAlign = "center";
      c.fillStyle = "white";
      c.font = "bold 13px system-ui";
      c.fillText(node.label, bx + 57, by + 20, 104);
      c.fillStyle = col;
      c.font = "bold 15px monospace";
      c.fillText(
        Number.isFinite(v[n]) ? v[n].toFixed(1) + " " + u : "缺测",
        bx + 57,
        by + 41,
        106,
      );
      raf = requestAnimationFrame(draw);
    }
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [d]);
  function hit(e: PointerEvent<HTMLCanvasElement>) {
    const r = e.currentTarget.getBoundingClientRect(),
      x = e.clientX - r.left,
      y = e.clientY - r.top;
    let best = 19,
      i = -1;
    d.nodes.forEach((a, j) => {
      const dist = Math.hypot(x - a.x * r.width, y - a.y * r.height);
      if (dist < best) {
        best = dist;
        i = j;
      }
    });
    return {
      i,
      x: Math.max(4, Math.min(x + 16, r.width - 220)),
      y: Math.max(4, Math.min(y + 10, r.height - 142)),
    };
  }
  const i = tip.i,
    rows = d.actual.slice(Math.max(0, t - 5), t + 1);
  return (
    <section className="network">
      <div className="panelhead">
        <h2>
          <Waypoints />
          路网示意{" "}
          <small>
            {d.nodes.length} 个节点 ·{" "}
            {new Set(d.nodes.map((a) => a.corridor)).size} 组路径
          </small>
        </h2>
        <div className="legend">
          拥堵
          <i />
          畅通 · {d.unit}
        </div>
      </div>
      <div className="relative flex-1 min-h-0">
        <canvas
          ref={ref}
          style={{ cursor: i < 0 ? "default" : "pointer" }}
          onPointerMove={(e) => hover(hit(e))}
          onPointerLeave={() => hover({ ...tip, i: -1 })}
          onPointerDown={(e) => {
            const j = hit(e).i;
            if (j >= 0) e.shiftKey ? shockAt(j) : select(j);
          }}
        />
        {shock && (
          <button className="shock" onClick={clear}>
            模拟冲击波已激活 · 点击重置恢复
          </button>
        )}
        {i >= 0 && d.nodes[i] && (
          <div className="tip" style={{ left: tip.x, top: tip.y }}>
            {d.nodes[i].label} · {d.nodes[i].id}
            <br />
            当前车速　{d.actual[t][i].toFixed(1).replace("NaN", "缺测")}{" "}
            {d.unit}
            <br />近 {rows.length} 步均速　
            {(
              rows.reduce((a, r) => a + (r[i] || 0), 0) /
              rows.filter((r) => Number.isFinite(r[i])).length
            )
              .toFixed(1)
              .replace("NaN", "—")}
            <br />
            焦点速度段 ·{labels[d.regimes[t]]}
            <br />
            {d.predHorizon[t].length} 步 MAE　
            {current(d, t, i).toFixed(2).replace("NaN", "—")}
          </div>
        )}
        <small className="hint">
          <MousePointer2 />
          点击节点查看诊断　 Shift + 点击制造拥堵波
        </small>
      </div>
    </section>
  );
}

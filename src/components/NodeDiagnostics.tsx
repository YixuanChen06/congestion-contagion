import { useMemo, useState } from "react";
import { Crosshair, Zap } from "lucide-react";
import {
  labels,
  stamp,
  type Scene,
  type TrafficDataset,
} from "../types/traffic";
import { metrics, current } from "../utils/metrics";
import { speed } from "../utils/colorScale";
const cyan = "#22d3ee",
  gold = "#ffb543",
  purple = "#a78bfa",
  red = "#fb526e";
function grid(max: number, y: (v: number) => number) {
  return [0, 0.5, 1].map((k) => (
    <g key={k}>
      <line
        x1="32"
        x2="459"
        y1={y(k * max)}
        y2={y(k * max)}
        stroke="#263447"
        strokeDasharray="4 4"
      />
      <text x="24" y={y(k * max) + 4} textAnchor="end">
        {+(k * max).toFixed(1)}
      </text>
    </g>
  ));
}
export default function NodeDiagnostics({
  d,
  t,
  n,
  filter,
  base,
  shock,
  shockAt,
}: Scene & { base: TrafficDataset; shockAt: () => void }) {
  const stats = useMemo(() => metrics(d, n, filter), [d, n, filter]);
  const [hover, set] = useState(-1);
  const node = d.nodes[n],
    H = stats.length,
    u = d.unit,
    v = d.actual[t][n],
    pred = d.predHorizon[t].map((a) => a[n]);
  const start = Math.max(0, t - 18),
    end = Math.min(t + H, d.actual.length - 1);
  const values = (a: TrafficDataset, i: number, j: number) =>
    a.actual.slice(i, j + 1).map((r) => r[n]);
  const top = Math.max(
    u === "mph" ? 80 : 120,
    Math.ceil(
      Math.max(
        ...values(base, start, end).filter(Number.isFinite),
        ...pred.filter(Number.isFinite),
        0,
      ) / 20,
    ) * 20,
  );
  const x = (i: number) => 34 + ((i - start) * 416) / (t + H - start),
    y = (a: number) => 106 - (a / top) * 94;
  const line = (vs: number[], i: number) =>
    vs.map((a, j) => [x(i + j), y(a)].join(",")).join(" ");
  const path = (vs: number[], i: number) =>
    vs
      .map((a, j) =>
        Number.isFinite(a)
          ? (j && Number.isFinite(vs[j - 1]) ? "L" : "M") +
            x(i + j) +
            " " +
            y(a)
          : "",
      )
      .join(" ");
  const limit = Math.max(
      2,
      Math.ceil(Math.max(...stats.map((s) => s.rmse || 0)) / 2) * 2,
    ),
    b = (a: number) => 87 - (a / limit) * 77,
    w = 420 / H;
  const total = stats.reduce((a, s) => a + s.count, 0);
  const mae =
    filter === "all"
      ? current(d, t, n)
      : stats.reduce((a, s) => a + (s.mae || 0) * s.count, 0) / total;
  const ticks = [
    ...new Set([
      start,
      Math.floor((start + t) / 2),
      t,
      ...(H === 1 ? [] : [t + 6, t + 12]),
    ]),
  ].filter((i) => i <= end && !(t - i < 4 && i < t));
  return (
    <section className="diagnostics">
      <div className="panelhead">
        <h2>
          <Crosshair />
          {node.label}
          <small>{node.corridor}</small>
          <span className={"regime " + d.regimes[t]}>
            {labels[d.regimes[t]]}
          </span>
        </h2>
        <button className="zap" title="在这里制造拥堵波" onClick={shockAt}>
          <Zap />
          制造拥堵波
        </button>
      </div>
      <div className="kpis grid grid-cols-3 gap-2">
        <div>
          {shock ? "干预后车速" : "当前车速"}
          <strong style={{ color: speed(v, u) }}>
            {v.toFixed(1).replace("NaN", "—")} <small>{u}</small>
          </strong>
        </div>
        <div title="全部速度段显示当前起报时刻的平均误差，筛选后汇总所选速度段的有效预测">
          {filter === "all" ? "当前" : "速度段"} MAE
          <strong style={{ color: gold }}>
            {isFinite(mae) ? mae.toFixed(2) : "—"} <small>{u}</small>
          </strong>
        </div>
        <div title="当前视图中有车速记录的节点数">
          有效节点
          <strong>
            {d.actual[t].filter(Number.isFinite).length}{" "}
            <small>/ {d.nodes.length}</small>
          </strong>
        </div>
      </div>
      <div className="chart">
        <h3>
          车速与 {H} 步基线{" "}
          <small>
            <em style={{ color: cyan }}>━</em>{" "}
            {base.source === "real" ? "观测" : "车速"}　
            <em style={{ color: gold }}>┅</em> 基线　
            {shock && <em style={{ color: red }}>━ 冲击后</em>}
          </small>
        </h3>
        <svg viewBox="0 0 470 130" preserveAspectRatio="none">
          {grid(top, y)}
          <rect
            x={x(t)}
            y="9"
            width={450 - x(t)}
            height="97"
            fill="#f59e0b08"
          />
          <line
            x1={x(t)}
            x2={x(t)}
            y1="6"
            y2="108"
            stroke="#a6b5c6"
            strokeDasharray="3 3"
          />

          {pred.slice(0, end - t).map((a, h) => {
            const pair = [
              h ? pred[h - 1] : base.actual[t][n],
              a,
              d.actual[t + h + 1][n],
              d.actual[t + h][n],
            ];
            return pair.every(Number.isFinite) ? (
              <polygon
                key={h}
                fill="#f59e0b35"
                points={
                  line(pair.slice(0, 2), t + h) +
                  " " +
                  line(pair.slice(2).reverse(), t + h)
                    .split(" ")
                    .reverse()
                    .join(" ")
                }
              />
            ) : null;
          })}
          <g fill="none" strokeWidth={2} strokeLinejoin="round">
            <path d={path(values(base, start, t), start)} stroke={cyan} />
            <path
              d={path(values(base, t, end), t)}
              stroke={cyan}
              strokeDasharray="4 4"
              opacity=".5"
            />
            {shock && (
              <path d={path(values(d, start, end), start)} stroke={red} />
            )}
            <path
              d={path([base.actual[t][n], ...pred], t)}
              stroke={gold}
              strokeDasharray="5 4"
              style={{ filter: "drop-shadow(0 0 3px #ffaa3355)" }}
            />
          </g>
          {Number.isFinite(v) && (
            <circle cx={x(t)} cy={y(v)} r="4" fill={cyan} stroke="white" />
          )}
          {ticks.map((i) => (
            <text
              key={i}
              x={x(i)}
              y="125"
              textAnchor="middle"
              style={{ fill: i === t ? "white" : "" }}
            >
              {stamp(d.timestamps[i])}
            </text>
          ))}
        </svg>
      </div>
      <div className="chart relative">
        <h3>
          持久性基线误差{" "}
          <small>
            <em style={{ color: purple }}>▮</em> MAE　
            <em style={{ color: gold }}>━</em> RMSE · {u}
          </small>
        </h3>
        <svg
          viewBox="0 0 470 110"
          preserveAspectRatio="none"
          onPointerLeave={() => set(-1)}
        >
          {grid(limit, b)}
          <defs>
            <linearGradient id="bar" x2="0" y2="1">
              <stop stopColor={purple} />
              <stop offset="1" stopColor="#6958bd" />
            </linearGradient>
          </defs>
          {stats.map((s, i) => (
            <g key={i}>
              <rect
                x={34 + i * w + w * 0.21}
                y={b(s.mae || 0)}
                width={w * 0.58}
                height={87 - b(s.mae || 0)}
                fill={hover === i ? "#d0baff" : "url(#bar)"}
                rx="3"
              />
              <text x={34 + (i + 0.5) * w} y="105" textAnchor="middle">
                {i + 1}
              </text>
            </g>
          ))}
          <polyline
            stroke={gold}
            points={stats
              .map((s, i) =>
                s.count ? [34 + (i + 0.5) * w, b(s.rmse)].join(",") : "",
              )
              .join(" ")}
          />
          {stats.map((s, i) => (
            <g key={i}>
              {!!s.count && (
                <circle
                  cx={34 + (i + 0.5) * w}
                  cy={b(s.rmse)}
                  r="3"
                  fill={gold}
                />
              )}
              <rect
                fill="transparent"
                x={34 + i * w}
                y="0"
                width={w}
                height="108"
                onPointerEnter={() => set(i)}
              />
            </g>
          ))}
          {!stats.some((s) => s.count) && (
            <text x="235" y="50" textAnchor="middle">
              当前筛选下暂无有效样本
            </text>
          )}
        </svg>
        {stats[hover] && (
          <div
            className="tip top-6"
            style={hover > 5 ? { left: 30 } : { right: 30 }}
          >
            第 {hover + 1} 步 · {stats[hover].count} 个样本
            <br />
            {stats[hover].count
              ? "MAE " +
                stats[hover].mae.toFixed(2) +
                "　RMSE " +
                stats[hover].rmse.toFixed(2)
              : "暂无观测"}
          </div>
        )}
      </div>
    </section>
  );
}

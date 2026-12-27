import type { TrafficDataset, RegimeType } from "../types/traffic";
import type { Source } from "./npy";
type Row = number[] | Float32Array;
export type Matrices = { name: Source; speed: Row[]; adj: Row[] };
export function readLos(speed: string, adj: string): Matrices {
  function matrix(text: string, count: number, name: string) {
    const rows = text
      .trim()
      .split(/\r?\n/)
      .map((line) => line.split(",").map((v) => (v.trim() ? Number(v) : NaN)));
    if (
      rows.length !== count ||
      rows.some(
        (r) => r.length !== 207 || r.some((v) => !Number.isFinite(v) || v < 0),
      )
    )
      throw Error(name + " 应为 " + count + " × 207 的非负数矩阵，不含表头");
    return rows;
  }
  return {
    name: "LOS-LOOP",
    speed: matrix(speed, 2016, "los_speed.csv"),
    adj: matrix(adj, 207, "los_adj.csv"),
  };
}
function neighborhood(adj: Row[], center: number) {
  const columns = new Map([[9, center]]),
    seen = new Set([center]);
  const arms = [
    [8, 7, 6, 5, 4, 3, 2, 1, 0],
    [20, 19, 18, 17, 16, 15, 14],
    [27, 26, 25, 24, 23, 22, 21],
    [10, 11, 12, 13],
  ];
  for (let depth = 0; depth < 9; depth++)
    for (const arm of arms) {
      const prev = columns.get(depth ? arm[depth - 1] : 9);
      if (prev === undefined || depth >= arm.length) continue;
      let best = -1,
        weight = 0;
      adj[prev].forEach((value, j) => {
        const v = arm[0] === 10 ? value : adj[j][prev];
        if (!seen.has(j) && v > weight) {
          best = j;
          weight = v;
        }
      });
      if (best >= 0) {
        columns.set(arm[depth], best);
        seen.add(best);
      }
    }
  return columns;
}
// Keep the diagram legible by projecting four disjoint paths around the chosen column.
export function localView(
  { speed, adj, name }: Matrices,
  day: number,
  center: number,
  layout: Pick<TrafficDataset, "nodes" | "edges" | "timestamps">,
): TrafficDataset {
  const columns = neighborhood(adj, center);
  const ids = new Map<string, string>();
  const nodes = layout.nodes.flatMap((a, i) => {
    const col = columns.get(i);
    if (col === undefined) return [];
    ids.set(a.id, String(col));
    return [
      {
        ...a,
        id: String(col),
        label: "节点 " + col,
        corridor: i < 14 ? "路径 A" : i < 21 ? "路径 B" : "路径 C",
      },
    ];
  });
  const edges = layout.edges.flatMap((e) => {
    const from = ids.get(e.from),
      to = ids.get(e.to);
    return from && to ? [{ from, to }] : [];
  });
  const actual = speed
    .slice(day * 288, day * 288 + 288)
    .map((row) =>
      nodes.map((node) => (row[+node.id] === 0 ? NaN : row[+node.id])),
    );
  return {
    dataset: name,
    source: "real",
    unit: "mph",
    stepMinutes: 5,
    timestamps: layout.timestamps.slice(0, actual.length),
    defaultNodeId: String(center),
    nodes,
    edges,
    actual,
    predHorizon: actual.map((row) => Array.from({ length: 12 }, () => row)),
    regimes: classify(
      actual,
      nodes.findIndex((a) => +a.id === center),
    ),
  };
}

export function classify(rows: number[][], n: number): RegimeType[] {
  return rows.map((row) =>
    !Number.isFinite(row[n])
      ? "missing"
      : row[n] >= 58
        ? "fast"
        : row[n] >= 40
          ? "medium"
          : "slow",
  );
}
export function events(data: TrafficDataset, n: number) {
  const v = data.actual.map((row) => row[n]);
  const low = v.indexOf(Math.min(...v.filter(Number.isFinite)));
  return [
    v.findIndex((x) => x >= 58),
    low,
    v.findIndex((x, i) => low >= 0 && i > low && x >= 58),
  ];
}

// Choose an illustrative viewport independently of the persistence forecast.
export function opening(file: Matrices) {
  const firstDay = Math.max(0, Math.floor(file.speed.length / 576) - 3);
  const rows = file.speed.slice(firstDay * 288, (firstDay + 7) * 288);
  let best = -1,
    t = 0;
  rows.forEach((row, i) => {
    let slow = 0,
      valid = 0;
    for (const value of row)
      if (value > 0) {
        valid++;
        if (value < 40) slow++;
      }
    if (valid >= row.length * 0.9 && slow > best) {
      best = slow;
      t = i;
    }
  });
  let center = 0,
    coverage = -1;
  rows[t].forEach((value, i) => {
    if (value <= 0 || (best > 0 && value >= 40)) return;
    const count = neighborhood(file.adj, i).size;
    if (count > coverage) {
      coverage = count;
      center = i;
    }
  });
  return {
    day: firstDay + Math.floor(t / 288),
    center,
    t: t % 288,
    node: String(center),
  };
}

import type { TrafficDataset as Data, Filter } from "../types/traffic";
export function metrics(d: Data, n: number, f: Filter) {
  return d.predHorizon[0].map((_, h) => {
    let sum = 0,
      sq = 0,
      count = 0;
    for (let t = 0; t + h + 1 < d.actual.length; t++) {
      if (f !== "all" && f !== d.regimes[t]) continue;
      const e = d.predHorizon[t][h][n] - d.actual[t + h + 1][n];
      if (!Number.isFinite(e)) continue;
      sum += Math.abs(e);
      sq += e * e;
      count++;
    }
    return { mae: sum / count, rmse: Math.sqrt(sq / count), count };
  });
}
export function current(d: Data, t: number, n: number) {
  const values = d.predHorizon[t].slice(0, d.actual.length - t - 1);
  let sum = 0,
    count = 0;
  values.forEach((row, h) => {
    const e = row[n] - d.actual[t + h + 1][n];
    if (Number.isFinite(e)) {
      sum += Math.abs(e);
      count++;
    }
  });
  return sum / count;
}
export function distances(d: Data, n: number, up = true) {
  const hops = new Map([[d.nodes[n].id, 0]]);
  for (const [id, k] of hops)
    for (const edge of d.edges) {
      const [a, b] = up ? [edge.to, edge.from] : [edge.from, edge.to];
      if (id === a && !hops.has(b)) hops.set(b, k + 1);
    }
  return hops;
}
export function inject(d: Data, t: number, n: number): Data {
  const hops = distances(d, n);
  return {
    ...d,
    actual: d.actual.map((row, i) =>
      i < t || i >= t + 18
        ? row
        : row.map((v, j) => {
            const k = hops.get(d.nodes[j].id);
            if (k === undefined || i - t < 2 * k) return v;
            return (
              v * (1 - 0.65 * Math.pow(0.92, k) * Math.min(1, (18 - i + t) / 5))
            );
          }),
    ),
  };
}

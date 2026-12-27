import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { fromNpy } from "../src/data/npy.ts";
import { opening, localView } from "../src/data/los.ts";
import { layout } from "../src/data/layout.ts";
import { current, metrics, inject } from "../src/utils/metrics.ts";
function load(name) {
  const buf = gunzipSync(readFileSync("observations/" + name + ".bin"));
  return buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
}
const la = fromNpy("METR-LA", load("metr_la_speed"), load("metr_la_adj"));
const week = fromNpy("LOS-LOOP", load("week_speed"), load("metr_la_adj"));
const bay = fromNpy("PEMS-BAY", load("pems_bay_speed"), load("pems_bay_adj"));
assert.deepEqual(week.speed, la.speed.slice(0, 2016));
for (const [m, t, n, last] of [
  [week, 2016, 207, 288],
  [la, 34272, 207, 288],
  [bay, 52116, 325, 276],
]) {
  assert.equal(m.speed.length, t);
  assert.equal(m.adj.length, n);
  const pos = opening(m);
  const d = localView(m, pos.day, pos.center, layout);
  assert.equal(d.edges.length, d.nodes.length - 1);
  for (const e of d.edges) assert(m.adj[+e.from][+e.to] > 0);
  for (const [i, row] of d.actual.entries()) {
    assert.equal(d.predHorizon[i].length, 12);
    for (const [j, v] of row.entries()) {
      const raw = m.speed[pos.day * 288 + i][+d.nodes[j].id];
      assert.equal(v, raw === 0 ? NaN : raw);
      assert(d.predHorizon[i].every((h) => Object.is(h[j], v)));
    }
  }
  const finalDay = localView(m, Math.floor((t - 1) / 288), n - 1, layout);
  assert.equal(finalDay.actual.length, last);
  assert(Number.isNaN(current(finalDay, last - 1, 0)));
  const j = d.nodes.findIndex((x) => x.id === d.defaultNodeId);
  const altered = inject(d, pos.t, j);
  assert.equal(altered.predHorizon, d.predHorizon);
  assert(altered.actual[pos.t][j] < d.actual[pos.t][j]);
  console.log(m.name, "通过矩阵、边方向、持久性预测和末日检查");
}
const fixture = {
  actual: [[20], [NaN], [30], [10]],
  predHorizon: [[20], [NaN], [30], [10]].map((row) => Array(12).fill(row)),
  regimes: Array(4).fill("slow"),
};
assert.equal(current(fixture, 0, 0), 10);
assert.deepEqual(metrics(fixture, 0, "all")[0], {
  count: 1,
  mae: 20,
  rmse: 20,
});

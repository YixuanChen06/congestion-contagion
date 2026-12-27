import { readFileSync, readdirSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { createHash } from "node:crypto";
import assert from "node:assert/strict";
const manifest = JSON.parse(readFileSync("observations/manifest.json", "utf8"));
const names = [
  "metr_la_adj",
  "metr_la_speed",
  "pems_bay_adj",
  "pems_bay_speed",
  "week_speed",
];
assert.deepEqual(Object.keys(manifest).sort(), names);
assert.deepEqual(
  readdirSync("observations")
    .filter((x) => x.endsWith(".bin"))
    .sort(),
  names.map((k) => k + ".bin"),
);
for (const name of names) {
  const bytes = readFileSync("observations/" + name + ".bin");
  assert(bytes.length < 25 * 1024 ** 2);
  const raw = gunzipSync(bytes);
  assert.equal(
    createHash("sha256").update(raw).digest("hex"),
    manifest[name],
    name + " 内容与发布清单不符",
  );
}
console.log("已核对两个区域的车速、邻接矩阵及洛杉矶首周切片。");

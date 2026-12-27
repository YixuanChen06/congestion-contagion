/// <reference types="vite/client" />
import type { Matrices } from "./los";
import { fromNpy, names, type Source } from "./npy";
const assets = import.meta.glob<string>("../../observations/*.bin", {
  query: "?url",
  import: "default",
  eager: true,
});
const loading = new Map<Source, Promise<Matrices>>();
async function matrix(key: string) {
  const url = assets["../../observations/" + key + ".bin"];
  if (!url) throw new Error("未找到矩阵 " + key);
  const response = await fetch(url);
  if (!response.ok) throw new Error("矩阵加载失败 " + response.status);
  if (!response.body || typeof DecompressionStream === "undefined")
    throw new Error("浏览器不支持解压，请使用新版浏览器");
  return new Response(
    response.body.pipeThrough(new DecompressionStream("gzip")),
  ).arrayBuffer();
}
export function observations(name: Source) {
  const prev = loading.get(name);
  if (prev) return prev;
  const week = name === "LOS-LOOP";
  const id = week ? "metr_la" : names[name];
  const data = Promise.all([
    matrix(week ? "week_speed" : id + "_speed"),
    matrix(id + "_adj"),
  ]).then(([speed, adj]) => fromNpy(name, speed, adj));
  loading.set(name, data);
  data.catch(() => loading.delete(name));
  return data;
}

import type { TrafficDataset } from "../types/traffic";
export const paths = [
  [
    [8, 72],
    [15, 70],
    [21, 65],
    [26, 56],
    [31, 48],
    [38, 45],
    [45, 47],
    [51, 52],
    [58, 55],
    [65, 53],
    [71, 45],
    [77, 34],
    [84, 29],
    [92, 28],
  ],
  [
    [14, 21],
    [21, 19],
    [28, 20],
    [35, 26],
    [41, 34],
    [48, 36],
    [54, 42],
  ],
  [
    [30, 86],
    [37, 81],
    [44, 80],
    [51, 83],
    [58, 84],
    [64, 78],
    [67, 67],
  ],
];

export function geometry() {
  const nodes: TrafficDataset["nodes"] = [],
    edges: TrafficDataset["edges"] = [];
  paths.forEach((path, k) =>
    path.forEach(([x, y], i) => {
      const id = String(nodes.length);
      nodes.push({
        id,
        label: "节点 " + id,
        x: x / 100,
        y: y / 100,
        corridor: ["主干道", "北支线", "南支线"][k],
        orderIndex: i,
      });
      if (i) edges.push({ from: String(+id - 1), to: id });
      if (k && i === path.length - 1) edges.push({ from: id, to: "9" });
    }),
  );
  const timestamps = Array.from({ length: 288 }, (_, i) =>
    new Date(i * 300000).toISOString().slice(11, 16),
  );
  return { nodes, edges, timestamps };
}
export const layout = geometry();

export type RegimeType = "missing" | "fast" | "slow" | "medium";

export interface SensorNode {
  id: string;
  label: string;
  x: number; // 0..1 归一化画布横坐标
  y: number; // 0..1 归一化画布纵坐标
  corridor: string;
  orderIndex?: number; // 瀑布图纵轴排序（上游 -> 下游）
}

export interface RoadEdge {
  from: string;
  to: string;
}

export interface TrafficDataset {
  dataset: string;
  source: "synthetic" | "real";
  unit: string; // 如 "mph" 或 "km/h"
  stepMinutes: number; // 如 5
  timestamps: string[]; // 长度 T
  defaultNodeId: string;
  nodes: SensorNode[]; // 长度 N
  edges: RoadEdge[];
  actual: number[][]; // [T][N]
  predHorizon: number[][][]; // [T][H][N]，标准 H = 12（兼容单步 H = 1）
  regimes: RegimeType[]; // 长度 T
}

export const labels = {
  missing: "缺测",
  fast: "畅通",
  medium: "减速",
  slow: "拥堵",
};
export type Filter = RegimeType | "all";
export type Scene = {
  d: TrafficDataset;
  t: number;
  n: number;
  filter: Filter;
  shock: boolean;
};
export const stamp = (s: string) => s.match(/\d\d?:\d\d/)?.[0] ?? s;

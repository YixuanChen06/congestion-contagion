import { Upload, RotateCcw, Zap } from "lucide-react";
import { labels, type Filter, type Scene } from "../types/traffic";
export default function TopBar({
  filter,
  filterBy,

  csv,
  reset,
  shockAt,
  demo,
  restore,
}: Scene & {
  filterBy: (f: Filter) => void;
  csv: (files: File[]) => void;

  reset: () => void;
  shockAt: () => void;
  demo: boolean;
  restore: () => void;
}) {
  return (
    <header className="flex items-center justify-between gap-3">
      <div className="flex items-center gap-3">
        <svg
          width="39"
          height="40"
          viewBox="0 0 40 40"
          fill="none"
          stroke="currentColor"
          strokeWidth="3.4"
          strokeLinecap="round"
          className="text-cyan-300"
        >
          {[0, 8, 16].map((i) => (
            <path
              key={i}
              d={`M3 ${15 + i} C 16 ${15 + i} 17 ${5 + i} 25 ${5 + i} L36 ${5 + i}`}
            />
          ))}
        </svg>
        <div>
          <h1>拥堵是如何传染的？</h1>
          <small>高速公路拥堵传播与 12 步预测误差交互实验室</small>
        </div>
      </div>
      <span className="badge">公开数据演示</span>
      <div className="seg flex">
        {Object.entries({ all: "全部速度段", ...labels })
          .filter(([k]) => k !== "missing")
          .map(([k, v]) => (
            <button
              key={k}
              aria-pressed={filter === k}
              onClick={() => filterBy(k as Filter)}
            >
              {v}
            </button>
          ))}
      </div>
      <div className="flex gap-2">
        <label
          className="btn"
          title="同时选择一组或多组速度及邻接矩阵（CSV / NPY）"
        >
          <Upload />
          导入数据
          <input
            className="sr-only"
            type="file"
            multiple
            accept=".csv,.npy"
            onChange={(e) => {
              if (e.target.files?.length) csv(Array.from(e.target.files));
              e.target.value = "";
            }}
          />
        </label>
        <button
          className="primary"
          title="在焦点节点制造拥堵波"
          onClick={shockAt}
        >
          <Zap />
          制造拥堵波
        </button>
        <button title="重置" onClick={reset}>
          <RotateCcw />
          重置
        </button>
        {!demo && <button onClick={restore}>移除导入</button>}
      </div>
    </header>
  );
}

import {
  Play,
  Pause,
  Bookmark,
  Flag,
  SkipBack,
  SkipForward,
} from "lucide-react";
import { stamp, type Scene } from "../types/traffic";
export default function TimelineBar({
  d,
  t,
  jump,
  playing,
  play,
  rate,
  setRate,
  points,
}: Scene & {
  jump: (i: number) => void;
  playing: boolean;
  play: (v: boolean) => void;
  rate: number;
  setRate: (x: number) => void;
  points: number[];
}) {
  const T = d.timestamps.length;
  return (
    <footer className="flex items-center gap-3">
      <div className="flex gap-2 items-center">
        <button title="上一步" onClick={() => jump((t + T - 1) % T)}>
          <SkipBack />
        </button>
        <button
          className="primary round"
          title={playing ? "暂停（空格）" : "播放（空格）"}
          onClick={() => play(!playing)}
        >
          {playing ? (
            <Pause fill="currentColor" />
          ) : (
            <Play fill="currentColor" />
          )}
        </button>
        <button title="下一步" onClick={() => jump((t + 1) % T)}>
          <SkipForward />
        </button>
      </div>
      <strong title={d.timestamps[t]}>{stamp(d.timestamps[t])}</strong>
      <small>
        第 {t + 1} / {T} 步
      </small>
      <div className="seg flex">
        {[0.5, 1, 2, 4].map((x) => (
          <button key={x} onClick={() => setRate(x)} aria-pressed={rate === x}>
            {x}×
          </button>
        ))}
      </div>
      <div className="flex gap-2 items-center ml-auto">
        <span className="flex items-center gap-1 mr-1">
          <Bookmark />
          剧情书签
        </span>
        {["畅通时刻", "最低车速", "恢复畅通"].map((v, i) => (
          <button
            key={i}
            disabled={points[i] < 0}
            onClick={() => jump(points[i])}
          >
            <Flag style={{ color: ["#22d3ee", "#fb6179", "#fbbf24"][i] }} />
            {v}
          </button>
        ))}
      </div>
    </footer>
  );
}

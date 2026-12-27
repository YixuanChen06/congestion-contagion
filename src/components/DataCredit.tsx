import { useRef } from "react";
import { BookOpen, X } from "lucide-react";
export default function DataCredit() {
  const ref = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button className="credit" onClick={() => ref.current?.showModal()}>
        <BookOpen />
        来源与许可
      </button>
      <dialog ref={ref} aria-label="数据来源与许可">
        <div className="flex items-center justify-between">
          <h2>数据来源与许可</h2>
          <button aria-label="关闭" onClick={() => ref.current?.close()}>
            <X />
          </button>
        </div>
        <p>
          内置数据来自 Semin Kwak 发布的{" "}
          <a
            href="https://doi.org/10.5281/zenodo.5724362"
            target="_blank"
            rel="noopener noreferrer"
          >
            PEMS-BAY and METR-LA in csv（Zenodo v6）
          </a>
          ，采用{" "}
          <a
            href="https://creativecommons.org/licenses/by/4.0/"
            target="_blank"
            rel="noopener noreferrer"
          >
            CC BY 4.0
          </a>{" "}
          许可。原始研究为 Li、Yu、Shahabi、Liu 的{" "}
          <a
            href="https://github.com/liyaguang/DCRNN"
            target="_blank"
            rel="noopener noreferrer"
          >
            DCRNN（ICLR 2018）
          </a>
          。
        </p>
        <p>
          <b>LOS-LOOP 同期</b>取自 METR-LA 首周（2012 年 3 月 1 日至 7
          日），使用 METR-LA 邻接矩阵。它与完整序列重叠，未采用 T-GCN
          发布的插值文件。你可在本地导入自己的 LOS-LOOP 文件。
        </p>
        <p>
          车速与邻接矩阵按原始列序转为 Float32
          并压缩。零值视为缺测，时间从首行起按每步 5
          分钟显示。节点为列索引，路网位置仅示意。
        </p>
        <p>
          每次起报将当下车速复制到未来 12
          步。误差只统计可配对的观测。制造拥堵波会临时改变比较用的车速，基线仍使用原观测。
        </p>
      </dialog>
    </>
  );
}

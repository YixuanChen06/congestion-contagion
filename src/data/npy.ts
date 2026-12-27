import type { Matrices } from "./los";
export const sources = ["LOS-LOOP", "METR-LA", "PEMS-BAY"] as const;
export type Source = (typeof sources)[number];
export const names = { "METR-LA": "metr_la", "PEMS-BAY": "pems_bay" };

export function fromNpy(
  name: Source,
  speed: ArrayBuffer,
  adj: ArrayBuffer,
): Matrices {
  const width = name === "PEMS-BAY" ? 325 : 207;
  function matrix(buf: ArrayBuffer, rows: number) {
    const bytes = new Uint8Array(buf);
    if (
      bytes[0] !== 147 ||
      String.fromCharCode(...bytes.slice(1, 6)) !== "NUMPY" ||
      ![1, 2, 3].includes(bytes[6])
    )
      throw Error("无法识别 NPY 文件");
    const v = new DataView(buf);
    const start = bytes[6] === 1 ? 10 : 12,
      offset =
        start + (start === 10 ? v.getUint16(8, true) : v.getUint32(8, true));
    const header = new TextDecoder().decode(bytes.subarray(start, offset));
    const shape = header.match(/'shape':\s*\((\d+),\s*(\d+)\)/);
    if (
      !shape ||
      +shape[1] !== rows ||
      +shape[2] !== width ||
      !/'descr':\s*'<f4'/.test(header) ||
      !/'fortran_order':\s*False/.test(header) ||
      buf.byteLength !== offset + rows * width * 4
    )
      throw Error(
        name + " 需要 " + rows + " × " + width + " 的小端 Float32 行优先矩阵",
      );
    const data = new Float32Array(buf, offset);
    for (let i = 0; i < data.length; i++)
      if (!Number.isFinite(data[i]) || data[i] < 0)
        throw Error(name + " 含无效数值");
    return Array.from({ length: rows }, (_, i) =>
      data.subarray(i * width, (i + 1) * width),
    );
  }
  return {
    name,
    adj: matrix(adj, width),
    speed: matrix(
      speed,
      name === "LOS-LOOP" ? 2016 : name === "METR-LA" ? 34272 : 52116,
    ),
  };
}

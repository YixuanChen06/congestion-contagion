function ramp(x: number, stops: number[], colors: string[]) {
  const j = stops.findIndex((s) => x <= s);
  if (j < 1) return colors[j === 0 ? 0 : colors.length - 1];
  const f = (x - stops[j - 1]) / (stops[j] - stops[j - 1]);
  return (
    "#" +
    [1, 3, 5]
      .map((i) => {
        const c = (k: number) => parseInt(colors[k].slice(i, i + 2), 16);
        return Math.round(c(j - 1) * (1 - f) + c(j) * f)
          .toString(16)
          .padStart(2, "0");
      })
      .join("")
  );
}
export const mph = (x: number, u: string) => (u === "km/h" ? x / 1.609344 : x);
export const speed = (v: number, u: string) =>
  !Number.isFinite(v)
    ? "#8896ab"
    : ramp(
        mph(v, u),
        [0, 20, 40, 58, 68],
        ["#be123c", "#f43f5e", "#f59e0b", "#14b8a6", "#22d3ee"],
      );
export const error = (v: number, u: string) =>
  ramp(mph(v, u), [0, 8, 18], ["#1e293b", "#a855f7", "#f43f5e"]);

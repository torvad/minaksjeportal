export interface PricePoint { t: number; close: number }

export interface ChartGeometry {
  path: string;
  coords: { x: number; y: number }[];
  min: number;
  max: number;
}

/** Maps price points into an SVG polyline path inside a width×height box (with vertical padding). */
export function buildChartGeometry(points: PricePoint[], width: number, height: number, padY = 8): ChartGeometry {
  if (points.length === 0) return { path: "", coords: [], min: 0, max: 0 };
  const closes = points.map(p => p.close);
  const min = Math.min(...closes);
  const max = Math.max(...closes);
  const span = max - min || 1;
  const stepX = points.length > 1 ? width / (points.length - 1) : 0;
  const coords = points.map((p, i) => ({
    x: points.length > 1 ? i * stepX : width / 2,
    y: padY + (1 - (p.close - min) / span) * (height - 2 * padY),
  }));
  const path = coords.map((c, i) => `${i === 0 ? "M" : "L"}${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(" ");
  return { path, coords, min, max };
}

/** Percent change from first to last close; null with fewer than two points or a zero start. */
export function periodChangePercent(points: PricePoint[]): number | null {
  if (points.length < 2 || points[0].close === 0) return null;
  return ((points[points.length - 1].close - points[0].close) / points[0].close) * 100;
}

/** Index of the point nearest to x (in chart coordinates). */
export function nearestIndex(x: number, width: number, count: number): number {
  if (count <= 1) return 0;
  const i = Math.round((x / width) * (count - 1));
  return Math.max(0, Math.min(count - 1, i));
}

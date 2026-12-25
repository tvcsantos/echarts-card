// chart_type: radar: the slots on its axes, a polygon per series

// The fill of a radar's polygons without an `opacity`, ApexCharts' one
export const RADAR_OPACITY = 0.2;
// A radar's outlines, in both layouts, and its points: ApexCharts' ones
export const RADAR_STROKE_WIDTH = 2;
export const RADAR_MARKER_SIZE = 5;
// How far a label is drawn from its point
export const LABEL_GAP = 10;

/**
 * The size of a radar (from its centre to its points) and how far down to move it, to fill a plot of `width` ×
 * `height` with its labels around it. ECharts draws a circle in the middle, but a radar with an odd number of points
 * (3: a triangle) reaches only r·cos(π/n) under its centre, where its labels are at the height of their points.
 */
export function radarFit(
  n: number,
  width: number,
  height: number,
  label: { height: number; width: number },
): { size: number; offsetY: number } {
  // One point is an axis straight up from the centre, which reaches nothing under it
  const odd = n % 2 === 1 && n > 1;
  const under = odd ? Math.cos(Math.PI / n) : 1;
  const top = LABEL_GAP + label.height;
  const bottom = odd ? label.height : top;
  // How far the points reach on the sides, where their labels go on
  const side = Math.max(...Array.from({ length: n }, (_, i) => Math.abs(Math.sin((2 * Math.PI * i) / n))));
  const high = (height - top - bottom) / (1 + under);
  // No point on the sides (one point, or two), no label there
  const wide = side ? (width / 2 - LABEL_GAP - label.width) / side : Infinity;
  // Names too long to fit beside it: a third of what the plot leaves it, the names running over the sides
  const size = Math.max(0, Math.min(high, wide), Math.min(high, width / 2) / 3);
  return { size, offsetY: (size * (1 - under) + top - bottom) / 2 };
}

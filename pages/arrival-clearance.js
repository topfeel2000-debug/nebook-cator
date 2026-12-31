// Distance from a point to an axis-aligned footprint, measured in shelf space.
export const ARRIVAL_CLEARANCE = .45;
export function shelfFootprintDistance(x, z, width, depth) {
  return Math.hypot(Math.max(Math.abs(x) - width / 2, 0), Math.max(Math.abs(z) - depth / 2, 0));
}

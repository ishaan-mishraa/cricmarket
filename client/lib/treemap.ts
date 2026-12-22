export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

interface Entry<T> {
  item: T;
  area: number;
}

/** Worst aspect ratio in a row laid along a side of this length. Lower is squarer. */
function worstRatio<T>(row: Entry<T>[], side: number): number {
  const total = row.reduce((sum, entry) => sum + entry.area, 0);
  const largest = Math.max(...row.map((entry) => entry.area));
  const smallest = Math.min(...row.map((entry) => entry.area));
  return Math.max((side * side * largest) / (total * total), (total * total) / (side * side * smallest));
}

/** Place one row along the shorter side of the box and return the space that is left. */
function placeRow<T>(row: Entry<T>[], box: Box, out: (Box & { item: T })[]): Box {
  const total = row.reduce((sum, entry) => sum + entry.area, 0);
  if (box.w >= box.h) {
    const w = total / box.h;
    let y = box.y;
    for (const { item, area } of row) {
      out.push({ x: box.x, y, w, h: area / w, item });
      y += area / w;
    }
    return { x: box.x + w, y: box.y, w: box.w - w, h: box.h };
  }
  const h = total / box.w;
  let x = box.x;
  for (const { item, area } of row) {
    out.push({ x, y: box.y, w: area / h, h, item });
    x += area / h;
  }
  return { x: box.x, y: box.y + h, w: box.w, h: box.h - h };
}

/**
 * Squarified treemap (Bruls, Huizing and van Wijk, 2000): one box per item, with areas in
 * proportion to their values and shapes kept close to square. Items without a positive value are left out.
 */
export function squarify<T>(items: T[], valueOf: (item: T) => number, box: Box): (Box & { item: T })[] {
  const valued = items.map((item) => ({ item, value: valueOf(item) })).filter(({ value }) => value > 0);
  const total = valued.reduce((sum, { value }) => sum + value, 0);
  if (total === 0 || box.w <= 0 || box.h <= 0) return [];

  const scale = (box.w * box.h) / total;
  const entries = valued.map(({ item, value }) => ({ item, area: value * scale })).sort((a, b) => b.area - a.area);
  const out: (Box & { item: T })[] = [];
  let space = box;
  let row: Entry<T>[] = [];
  for (const entry of entries) {
    const side = Math.min(space.w, space.h);
    if (row.length === 0 || worstRatio([...row, entry], side) <= worstRatio(row, side)) {
      row.push(entry);
    } else {
      space = placeRow(row, space, out);
      row = [entry];
    }
  }
  if (row.length > 0) placeRow(row, space, out);
  return out;
}

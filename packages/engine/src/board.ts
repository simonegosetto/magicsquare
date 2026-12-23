import type { BoardSize, Cell, Offset } from './types';

export function sameCell(a: Cell, b: Cell): boolean {
  return a.x === b.x && a.y === b.y;
}

export function hasCell(cells: readonly Cell[], cell: Cell): boolean {
  return cells.some((c) => sameCell(c, cell));
}

export function isInside(size: BoardSize, { x, y }: Cell): boolean {
  return Number.isInteger(x) && Number.isInteger(y) && x >= 0 && y >= 0 && x < size.width && y < size.height;
}

export function allCells({ width, height }: BoardSize): Cell[] {
  return Array.from({ length: width * height }, (_, i) => ({ x: i % width, y: Math.floor(i / width) }));
}

export function destinations(size: BoardSize, moves: readonly Offset[], from: Cell): Cell[] {
  return moves.map(({ dx, dy }) => ({ x: from.x + dx, y: from.y + dy })).filter((cell) => isInside(size, cell));
}

import { jumpsFrom } from '../index';
import type { Cell, GameState } from '../types';

/**
 * Partita ridotta a un grafo: caselle numerate e salti possibili fra loro. È l'unico punto che
 * conosce il motore: le mosse arrivano da `jumpsFrom`, quindi cambiarle non tocca la ricerca.
 * Assunzioni comuni alle varianti: non si ripassa su una casella e i salti non cambiano
 * durante la partita.
 */
export interface Problem {
  readonly cells: readonly Cell[];
  /** Destinazioni dei salti da ogni casella, escluse quelle bloccate. */
  readonly next: readonly (readonly number[])[];
  /** Caselle da cui si arriva a ogni casella. */
  readonly previous: readonly (readonly number[])[];
  /** Caselle già toccate. L'ultima è la posizione attuale. */
  readonly played: readonly number[];
  /** Partenze possibili se non è stata toccata nessuna casella. */
  readonly starts: readonly number[];
  readonly freeCells: number;
  readonly objective: 'longest-path' | 'target';
  /** Obiettivi ancora da toccare. */
  readonly targets: readonly number[];
  /** Massimo di caselle toccate concesso dal limite di salti. */
  readonly maxVisited: number;
}

export function toProblem(state: GameState): Problem {
  const { size, level } = state;
  const indexOf = (cell: Cell): number => cell.y * size.width + cell.x;
  const cells = Array.from({ length: size.width * size.height }, (_, index) => ({
    x: index % size.width,
    y: Math.floor(index / size.width),
  }));
  const blocked = new Set(level.blocked.map(indexOf));
  const next = cells.map((cell, index) =>
    blocked.has(index) ? [] : jumpsFrom(state, cell).map(indexOf).filter((to) => !blocked.has(to)),
  );
  const previous: number[][] = cells.map(() => []);
  next.forEach((destinations, from) => destinations.forEach((to) => previous[to]!.push(from)));

  const played = state.path.map(indexOf);
  const starts = played.length > 0 ? [] : cells.map((_, index) => index).filter((index) => !blocked.has(index));
  const freeCells = cells.length - blocked.size;
  return {
    cells,
    next,
    previous,
    played,
    starts,
    freeCells,
    objective: state.variant,
    targets: [...new Set(level.targets.map(indexOf))].filter((target) => !played.includes(target)),
    maxVisited: Math.min(freeCells, level.moveLimit === null ? Infinity : level.moveLimit + 1),
  };
}

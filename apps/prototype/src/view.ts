import { jumpsFrom, legalMoves, type Cell, type GameState, type Outcome } from '@magicsquare/engine';

export const cellKey = (c: Cell): string => `${c.x},${c.y}`;

/** Quello che la scena disegna. Tutto viene dal motore: qui non ci sono regole. */
export interface BoardView {
  readonly width: number;
  readonly height: number;
  /** Caselle toccate, in ordine. L'ultima è la posizione attuale. */
  readonly path: readonly Cell[];
  readonly available: readonly Cell[];
  readonly targets: readonly Cell[];
  readonly obstacles: readonly Cell[];
  /** Senza più mosse: le caselle a portata di salto che non si possono usare, cioè il motivo del blocco. */
  readonly deadEnds: readonly Cell[];
  /** `null` finché si gioca. */
  readonly outcome: Outcome | null;
}

export function toView(state: GameState): BoardView {
  const last = state.path.at(-1);
  return {
    width: state.size.width,
    height: state.size.height,
    path: state.path,
    available: state.result ? [] : legalMoves(state),
    targets: state.level.targets,
    obstacles: state.level.blocked,
    deadEnds: last && state.result?.reason === 'no_legal_moves' ? jumpsFrom(state, last) : [],
    outcome: state.result?.outcome ?? null,
  };
}

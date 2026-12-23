import { jumpsFrom, legalMoves, type Cell, type GameState } from '@magicsquare/engine';

export const cellKey = (c: Cell): string => `${c.x},${c.y}`;

/** Quello che la scena disegna. Tutto viene dal motore: qui non ci sono regole. */
export interface BoardView {
  readonly width: number;
  readonly height: number;
  /** Caselle toccate, in ordine. L'ultima è la posizione attuale. */
  readonly path: readonly Cell[];
  /** Numero della prima casella. 0 (non scritto) se la partenza è già data: così i numeri contano le mosse. */
  readonly firstNumber: 0 | 1;
  readonly available: readonly Cell[];
  readonly targets: readonly Cell[];
  readonly obstacles: readonly Cell[];
  /** Senza più mosse: le caselle a portata di salto che non si possono usare, cioè il motivo del blocco. */
  readonly deadEnds: readonly Cell[];
}

export function toView(state: GameState): BoardView {
  const last = state.path.at(-1);
  return {
    width: state.size.width,
    height: state.size.height,
    path: state.path,
    firstNumber: state.level.start ? 0 : 1,
    available: state.result ? [] : legalMoves(state),
    targets: state.level.targets,
    obstacles: state.level.blocked,
    deadEnds: last && state.result?.reason === 'no_legal_moves' ? jumpsFrom(state, last) : [],
  };
}

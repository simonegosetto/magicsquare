import { applyMove, legalMoves } from '../index';
import { createRandom } from '../random';
import type { Cell, GameState } from '../types';
import type { DifficultyEstimate, DifficultyOptions, SolveResult } from './types';

/** Raccoglie i segnali di difficoltà di una partita, data la soluzione trovata da `solve` per lo stesso stato. */
export function estimateDifficulty(
  state: GameState,
  solution: SolveResult,
  options: DifficultyOptions = {},
): DifficultyEstimate {
  return {
    solution: solution.path === null ? null : describePath(state, solution.path),
    randomPlay: playRandomly(state, options.randomGames ?? 200, options.seed ?? state.seed),
  };
}

function describePath(start: GameState, path: readonly Cell[]): DifficultyEstimate['solution'] {
  let state = start;
  let jumps = 0;
  let forcedMoves = 0;
  let choices = 0;
  for (const cell of path) {
    if (state.path.length > 0) {
      const available = legalMoves(state).length;
      jumps += 1;
      choices += available;
      if (available === 1) forcedMoves += 1;
    }
    state = play(state, cell);
  }
  return { jumps, forcedMoves, averageChoices: jumps === 0 ? 0 : choices / jumps };
}

function playRandomly(start: GameState, games: number, seed: string): DifficultyEstimate['randomPlay'] {
  const random = createRandom(`difficulty:${seed}`);
  let wins = 0;
  let deadEnds = 0;
  let visited = 0;
  for (let game = 0; game < games; game += 1) {
    let state = start;
    while (state.result === null) {
      const moves = legalMoves(state);
      state = play(state, moves[random(moves.length)]!);
    }
    if (state.result.outcome === 'won') wins += 1;
    if (state.result.reason === 'no_legal_moves') deadEnds += 1;
    visited += state.path.length;
  }
  return { games, wins, deadEnds, averageVisited: games === 0 ? 0 : visited / games };
}

function play(state: GameState, cell: Cell): GameState {
  const result = applyMove(state, cell);
  if (!result.ok) throw new Error(`Mossa non valida: ${cell.x},${cell.y} (${result.error})`);
  return result.state;
}

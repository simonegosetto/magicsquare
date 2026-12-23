import type { GameState } from '../types';
import { Budget } from './budget';
import { findFewestJumps } from './fewestJumps';
import { findLongestPath } from './longestPath';
import { toProblem } from './problem';
import type { SolveOptions, SolveResult } from './types';

/**
 * Cerca la migliore continuazione dallo stato dato: a inizio partita risolve il livello, a metà
 * dice se si può ancora vincere. In `longest-path` massimizza le caselle toccate, in `target`
 * minimizza i salti entro il limite del livello. Una partita già finita non ha altre mosse.
 */
export function solve(state: GameState, options: SolveOptions = {}): SolveResult {
  const budget = new Budget(options);
  if (state.result !== null) return finished(state, budget);

  const problem = toProblem(state);
  const isLongest = problem.objective === 'longest-path';
  const { path, bound } = isLongest ? findLongestPath(problem, budget) : findFewestJumps(problem, budget);
  const visited = path?.length ?? null;

  let status: SolveResult['status'];
  if (visited === null) status = bound === Infinity ? 'unsolvable' : 'unknown';
  else status = visited === bound ? 'optimal' : 'feasible';

  let winnable: boolean | null;
  if (isLongest) winnable = visited === problem.freeCells ? true : bound < problem.freeCells ? false : null;
  else winnable = visited !== null ? true : status === 'unsolvable' ? false : null;

  return {
    status,
    winnable,
    path: path?.slice(state.path.length).map((index) => problem.cells[index]!) ?? null,
    visited,
    jumps: visited === null ? null : visited - 1,
    bound: status === 'unsolvable' ? null : isLongest ? bound : bound - 1,
    stoppedBy: status === 'optimal' ? null : budget.stoppedBy,
    search: { nodes: budget.nodes, deadEnds: budget.deadEnds, elapsedMs: budget.elapsedMs() },
  };
}

function finished({ variant, result }: GameState, budget: Budget): SolveResult {
  const { outcome, visited, jumps } = result!;
  const winnable = outcome === 'won';
  const search = { nodes: 0, deadEnds: 0, elapsedMs: budget.elapsedMs() };
  if (variant === 'target' && !winnable) {
    return { status: 'unsolvable', winnable, path: null, visited: null, jumps: null, bound: null, stoppedBy: null, search };
  }
  const bound = variant === 'target' ? jumps : visited;
  return { status: 'optimal', winnable, path: [], visited, jumps, bound, stoppedBy: null, search };
}

import { createRandom } from '../random';
import type { Budget } from './budget';
import type { Problem } from './problem';
import { Trail } from './trail';

type Random = (maxExclusive: number) => number;

export interface Found {
  /** Percorso intero, comprese le caselle già toccate. */
  readonly path: readonly number[] | null;
  /** Limite dimostrato, in caselle toccate. */
  readonly bound: number;
}

const PROBE_ATTEMPTS = 40;
const PROBE_NODES_PER_CELL = 20;

/**
 * Prima tentativi brevi, che partono da punti diversi e quasi sempre trovano subito un percorso
 * ottimo o vicino; poi ricerca completa, che lo migliora o dimostra che non si può.
 */
export function findLongestPath(problem: Problem, budget: Budget): Found {
  const trail = new Trail(problem);
  const limit = upperBound(problem, trail);
  let best: number[] = [...trail.path];
  let nodesLeft = Infinity;
  let random: Random | null = null;
  let complete = false;

  /** `false` quando la ricerca va interrotta. */
  const search = (): boolean => {
    if (nodesLeft <= 0 || !budget.spend()) return false;
    nodesLeft -= 1;
    if (trail.path.length > best.length) best = [...trail.path];
    if (best.length >= limit) return false;
    if (trail.path.length >= problem.maxVisited) return true;
    if (trail.path.length > 0) {
      trail.survey();
      if (trail.reachable === 0) {
        budget.deadEnds += 1;
        return true;
      }
      if (longestFrom(trail) <= best.length) return true;
      if (complete && trail.alreadySeen()) return true;
    }
    for (const cell of tightestFirst(trail, random)) {
      trail.push(cell);
      const goOn = search();
      trail.pop();
      if (!goOn) return false;
    }
    return true;
  };

  const probeNodes = PROBE_NODES_PER_CELL * problem.freeCells;
  random = createRandom('longest-path');
  for (let attempt = 0; attempt < PROBE_ATTEMPTS; attempt += 1) {
    nodesLeft = probeNodes;
    // Se un tentativo finisce da solo ha già esaminato tutto.
    if (search()) return { path: best, bound: best.length };
    if (best.length >= limit || budget.stoppedBy !== null) return { path: best, bound: limit };
  }
  random = null;
  nodesLeft = Infinity;
  complete = true;
  const finished = search();
  return { path: best, bound: finished ? best.length : limit };
}

function upperBound(problem: Problem, trail: Trail): number {
  if (trail.path.length === 0) {
    let largest = 0;
    for (const start of problem.starts) {
      trail.push(start);
      trail.survey();
      largest = Math.max(largest, longestFrom(trail));
      trail.pop();
    }
    return Math.min(problem.maxVisited, largest);
  }
  trail.survey();
  return Math.min(problem.maxVisited, longestFrom(trail));
}

function longestFrom(trail: Trail): number {
  return trail.path.length + trail.reachable - Math.max(0, trail.onlyAsLast - 1);
}

/**
 * Prima le caselle con meno uscite: lasciarle indietro le renderebbe irraggiungibili (regola di
 * Warnsdorff). Il caso decide solo le parità, e la partenza se è libera.
 */
function tightestFirst(trail: Trail, random: Random | null): number[] {
  const freeStart = random !== null && trail.path.length === 0;
  return trail
    .moves()
    .map((cell) => ({ cell, exits: freeStart ? 0 : trail.exits(cell), tie: random === null ? cell : random(1 << 20) }))
    .sort((a, b) => a.exits - b.exits || a.tie - b.tie)
    .map(({ cell }) => cell);
}

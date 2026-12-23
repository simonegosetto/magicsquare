import type { Budget } from './budget';
import type { Found } from './longestPath';
import type { Problem } from './problem';
import { Trail } from './trail';

const PROBE_NODES = 2000;
/** Oltre questo numero di obiettivi il calcolo esatto dell'ordine di visita costerebbe troppa memoria. */
const MAX_ORDERED_TARGETS = 12;

/**
 * Un tentativo breve per avere subito una soluzione, poi ricerca a profondità crescente (IDA*):
 * la prima soluzione che trova è la più corta, e se finisce le posizioni la soluzione non esiste.
 */
export function findFewestJumps(problem: Problem, budget: Budget): Found {
  const trail = new Trail(problem);
  const minimumLeft = createEstimator(problem);
  const isSolved = (): boolean => problem.targets.every((target) => trail.used[target] === 1);
  let best: number[] | null = null;
  let longestAllowed = problem.maxVisited;
  let nextLimit = Infinity;
  let nodesLeft = PROBE_NODES;

  /** Cerca una soluzione di al massimo `limit` caselle. `false` quando la ricerca va interrotta. */
  const search = (limit: number, isProbe: boolean): boolean => {
    if (nodesLeft <= 0 || !budget.spend()) return false;
    nodesLeft -= 1;
    if (isSolved()) {
      best = [...trail.path];
      return false;
    }
    if (trail.path.length > 0) {
      trail.survey();
      if (trail.reachable === 0) budget.deadEnds += 1;
      if (!trail.canStillTouch(problem.targets)) return true;
      if (!isProbe && trail.alreadySeen()) return true;
    }
    const moves = trail
      .moves()
      .map((cell) => ({ cell, total: trail.path.length + 1 + minimumLeft(cell, trail) }))
      .sort((a, b) => a.total - b.total || a.cell - b.cell);
    for (const { cell, total } of moves) {
      if (total > limit) {
        nextLimit = Math.min(nextLimit, total);
        break;
      }
      trail.push(cell);
      const goOn = search(limit, isProbe);
      trail.pop();
      if (!goOn) return false;
    }
    return true;
  };

  let limit = trail.path.length === 0
    ? 1 + Math.min(...problem.starts.map((start) => minimumLeft(start, trail)))
    : trail.path.length + minimumLeft(trail.current, trail);
  if (limit > longestAllowed) return { path: null, bound: Infinity };

  search(longestAllowed, true);
  const probed = best as number[] | null;
  if (probed !== null) longestAllowed = probed.length - 1;

  nodesLeft = Infinity;
  best = null;
  while (limit <= longestAllowed) {
    nextLimit = Infinity;
    trail.forgetSeen();
    const finished = search(limit, false);
    if (best !== null) return { path: best, bound: limit };
    if (!finished) return { path: probed, bound: limit };
    limit = nextLimit;
  }
  return { path: probed, bound: probed === null ? Infinity : probed.length };
}

/**
 * Salti che servono almeno per toccare gli obiettivi rimasti partendo da una casella, ignorando
 * il divieto di ripassare sulle caselle future: non supera mai il valore vero.
 */
function createEstimator(problem: Problem): (from: number, trail: Trail) => number {
  const { targets } = problem;
  const played = new Set(problem.played.slice(0, -1));
  const distances = targets.map((target) => distancesTo(problem, target, played));

  if (targets.length > MAX_ORDERED_TARGETS) {
    return (from, trail) =>
      targets.reduce((most, target, i) => (trail.used[target] === 1 ? most : Math.max(most, distances[i]![from]!)), 0);
  }

  // orders[insieme * n + i]: salti minimi per toccare tutti gli obiettivi dell'insieme partendo dall'i-esimo.
  const count = targets.length;
  const orders = new Float64Array(count << count).fill(Infinity);
  for (let set = 1; set < 1 << count; set += 1) {
    for (let first = 0; first < count; first += 1) {
      if ((set & (1 << first)) === 0) continue;
      const rest = set & ~(1 << first);
      let least = rest === 0 ? 0 : Infinity;
      for (let second = 0; second < count; second += 1) {
        if ((rest & (1 << second)) === 0) continue;
        least = Math.min(least, distances[second]![targets[first]!]! + orders[rest * count + second]!);
      }
      orders[set * count + first] = least;
    }
  }
  return (from, trail) => {
    let left = 0;
    targets.forEach((target, i) => {
      if (trail.used[target] === 0 && target !== from) left |= 1 << i;
    });
    if (left === 0) return 0;
    let least = Infinity;
    for (let i = 0; i < count; i += 1) {
      if ((left & (1 << i)) !== 0) least = Math.min(least, distances[i]![from]! + orders[left * count + i]!);
    }
    return least;
  };
}

/** Salti minimi da ogni casella fino a `target`, senza passare dalle caselle già toccate. */
function distancesTo(problem: Problem, target: number, played: ReadonlySet<number>): Float64Array {
  const distances = new Float64Array(problem.cells.length).fill(Infinity);
  distances[target] = 0;
  const queue = [target];
  for (const cell of queue) {
    for (const from of problem.previous[cell]!) {
      if (distances[from] !== Infinity || played.has(from)) continue;
      distances[from] = distances[cell]! + 1;
      queue.push(from);
    }
  }
  return distances;
}

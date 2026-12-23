import { describe, expect, it } from 'vitest';
import {
  applyMove,
  createGame,
  legalMoves,
  type Cell,
  type GameConfig,
  type GameState,
  type Level,
  type Offset,
} from '../src/index';
import { estimateDifficulty, solve, type SolveResult } from '../src/solver/index';

const size5 = { width: 5, height: 5 };
const size7 = { width: 7, height: 7 };
const unlimited = { timeLimitMs: null };
const STEPS: Offset[] = [
  { dx: 1, dy: 0 },
  { dx: -1, dy: 0 },
  { dx: 0, dy: 1 },
  { dx: 0, dy: -1 },
];

function play(state: GameState, path: readonly Cell[]): GameState {
  return path.reduce((current, cell) => {
    const next = applyMove(current, cell);
    if (!next.ok) throw new Error(`${cell.x},${cell.y}: ${next.error}`);
    return next.state;
  }, state);
}

/** Rigioca la soluzione con il motore e controlla che i numeri dichiarati tornino. */
function verify(state: GameState, result: SolveResult): GameState {
  const end = play(state, result.path!);
  expect(end.path.length).toBe(result.visited);
  expect(end.path.length - 1).toBe(result.jumps);
  return end;
}

/** Risposta esatta per forza bruta, usando solo il motore. */
function bruteForce(state: GameState): number | null {
  let best: number | null = null;
  const visit = (current: GameState): void => {
    const visited = current.path.length;
    if (state.variant === 'longest-path') best = Math.max(best ?? 0, visited);
    else if (current.result?.outcome === 'won') best = Math.min(best ?? Infinity, visited);
    for (const cell of legalMoves(current)) visit(play(current, [cell]));
  };
  visit(state);
  return best;
}

function game(config: Omit<GameConfig, 'seed'>, seed = 'a'): GameState {
  return createGame({ ...config, seed });
}

function withLevel(variant: GameConfig['variant'], level: Partial<Level>, moves?: Offset[]): GameState {
  return game({
    variant,
    size: size5,
    ...(moves ? { rules: { moves } } : {}),
    level: { start: { x: 0, y: 0 }, blocked: [], targets: [], moveLimit: null, ...level },
  });
}

describe('longest-path', () => {
  it.each([size5, size7])('completa la griglia vuota $width x $height', (size) => {
    const state = game({ variant: 'longest-path', size });
    const result = solve(state, unlimited);
    expect(result).toMatchObject({ status: 'optimal', winnable: true, visited: size.width * size.height });
    expect(verify(state, result).result?.reason).toBe('board_completed');
  });

  it('coincide con la forza bruta', () => {
    for (let seed = 0; seed < 40; seed += 1) {
      const rules = { blockedCount: 5 + (seed % 8), start: seed % 2 ? 'free' : 'seeded' } as const;
      const state = game({ variant: 'longest-path', size: size5, rules }, `lp${seed}`);
      const result = solve(state, unlimited);
      const expected = bruteForce(state);
      expect(result).toMatchObject({ status: 'optimal', visited: expected, bound: expected, stoppedBy: null });
      expect(result.winnable).toBe(expected === 25 - rules.blockedCount);
      verify(state, result);
    }
  });

  it('dichiara ottimo il percorso migliorato dalla ricerca completa', () => {
    const rules = { blockedCount: 10, start: 'seeded' } as const;
    const state = game({ variant: 'longest-path', size: size7, rules }, 'b7');
    const result = solve(state, unlimited);
    expect(result).toMatchObject({ status: 'optimal', winnable: false, visited: 38, bound: 38 });
    verify(state, result);
  });

  it('riparte da una partita iniziata', () => {
    const start = game({ variant: 'longest-path', size: size5, rules: { blockedCount: 8, start: 'seeded' } }, 'mid');
    const state = play(start, [legalMoves(start)[0]!]);
    const result = solve(state, unlimited);
    expect(result.visited).toBe(bruteForce(state));
    verify(state, result);
  });

  it('rispetta il limite di salti', () => {
    const state = withLevel('longest-path', { moveLimit: 4 });
    const result = solve(state, unlimited);
    expect(result).toMatchObject({ status: 'optimal', winnable: false, jumps: 4 });
    verify(state, result);
  });
});

describe('target', () => {
  it('coincide con la forza bruta', () => {
    const statuses = new Set<string>();
    for (let seed = 0; seed < 60; seed += 1) {
      const rules = { blockedCount: 9 + (seed % 5), targetCount: 1 + (seed % 3), minTargetDistance: 1, moveSlack: null };
      const state = game({ variant: 'target', size: size5, rules }, `t${seed}`);
      const result = solve(state, unlimited);
      const expected = bruteForce(state);
      expect(result.status).toBe(expected === null ? 'unsolvable' : 'optimal');
      expect(result.visited).toBe(expected);
      expect(result.winnable).toBe(expected !== null);
      if (result.path) expect(verify(state, result).result?.outcome).toBe('won');
      statuses.add(result.status);
    }
    expect(statuses).toEqual(new Set(['optimal', 'unsolvable']));
  });

  it('accetta il minimo come limite di salti e rifiuta un salto in meno', () => {
    const targets = [{ x: 1, y: 0 }, { x: 4, y: 3 }, { x: 2, y: 2 }];
    const { jumps } = solve(withLevel('target', { targets }), unlimited);
    expect(solve(withLevel('target', { targets, moveLimit: jumps! }), unlimited).status).toBe('optimal');
    expect(solve(withLevel('target', { targets, moveLimit: jumps! - 1 }), unlimited)).toMatchObject({
      status: 'unsolvable',
      winnable: false,
      path: null,
      bound: null,
    });
  });

  it('risolve anche con partenza libera e con mosse a senso unico', () => {
    const state = withLevel('target', { start: null, targets: [{ x: 4, y: 4 }, { x: 3, y: 4 }] }, [
      { dx: 1, dy: 0 },
      { dx: 0, dy: 1 },
    ]);
    const result = solve(state, unlimited);
    expect(result).toMatchObject({ status: 'optimal', jumps: 1, path: [{ x: 3, y: 4 }, { x: 4, y: 4 }] });
    verify(state, result);
  });

  it('risolve 7x7 con cinque obiettivi', () => {
    const rules = { targetCount: 5, blockedCount: 8, minTargetDistance: 1, moveSlack: null };
    const state = game({ variant: 'target', size: size7, rules }, 'sette');
    const result = solve(state, unlimited);
    expect(result.status).toBe('optimal');
    expect(verify(state, result).result?.outcome).toBe('won');
  });
});

describe('regole diverse', () => {
  it('con passi di una casella la parità impedisce di completare la 5x5 da una casella dispari', () => {
    const result = solve(withLevel('longest-path', { start: { x: 1, y: 0 } }, STEPS), unlimited);
    expect(result).toMatchObject({ status: 'optimal', winnable: false, visited: 24, bound: 24 });
  });
});

describe('limiti', () => {
  const hard = withLevel('longest-path', { start: { x: 1, y: 0 } }, STEPS);

  it('dichiara non dimostrato il risultato quando finiscono le posizioni', () => {
    const result = solve(hard, { timeLimitMs: null, nodeLimit: 100 });
    expect(result).toMatchObject({ status: 'feasible', winnable: null, stoppedBy: 'nodes', bound: 25 });
    expect(result.search.nodes).toBe(100);
    verify(hard, result);
  });

  it('si ferma allo scadere del tempo', () => {
    let time = 0;
    const result = solve(hard, { timeLimitMs: 3, now: () => time++ });
    expect(result).toMatchObject({ status: 'feasible', stoppedBy: 'time' });
  });

  it('distingue "non lo so" da "non c’è soluzione"', () => {
    const state = withLevel('target', { targets: [{ x: 1, y: 0 }] });
    expect(solve(state, { nodeLimit: 1 })).toMatchObject({ status: 'unknown', winnable: null, path: null });
  });

  it('a parità di posizioni concesse dà sempre lo stesso risultato', () => {
    const options = { timeLimitMs: null, nodeLimit: 5000, now: () => 0 };
    expect(solve(hard, options)).toEqual(solve(hard, options));
  });
});

describe('partite finite', () => {
  it('non propone altre mosse', () => {
    const target = withLevel('target', { targets: [{ x: 3, y: 0 }], moveLimit: 1 });
    expect(solve(play(target, [{ x: 3, y: 0 }]))).toMatchObject({ status: 'optimal', winnable: true, path: [], jumps: 1 });
    expect(solve(play(target, [{ x: 0, y: 3 }]))).toMatchObject({ status: 'unsolvable', winnable: false, path: null });
  });
});

describe('estimateDifficulty', () => {
  it('conta le scelte forzate lungo la soluzione', () => {
    // Un corridoio: dalla partenza si può solo andare avanti.
    const blocked = [0, 1, 2, 3, 4].map((x) => ({ x, y: 1 }));
    const state = withLevel('longest-path', { blocked }, STEPS);
    const estimate = estimateDifficulty(state, solve(state, unlimited), { randomGames: 10 });
    expect(estimate.solution).toEqual({ jumps: 4, forcedMoves: 4, averageChoices: 1 });
    expect(estimate.randomPlay).toEqual({ games: 10, wins: 0, deadEnds: 10, averageVisited: 5 });
  });

  it('è riproducibile e non inventa una soluzione che manca', () => {
    const state = withLevel('target', { targets: [{ x: 1, y: 0 }], moveLimit: 1 });
    const result = solve(state, unlimited);
    const estimate = estimateDifficulty(state, result);
    expect(estimate.solution).toBeNull();
    expect(estimate.randomPlay).toMatchObject({ games: 200, wins: 0 });
    expect(estimateDifficulty(state, result)).toEqual(estimate);
  });
});

import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  abandonGame,
  applyMove,
  createGame,
  createRecord,
  EngineError,
  jumpsFrom,
  legalMoves,
  replayGame,
  type Cell,
  type GameConfig,
  type GameRecord,
  type GameState,
  type Level,
} from '../src/index';

const size = { width: 5, height: 5 };
const longest: GameConfig = { variant: 'longest-path', size, seed: 'a', rules: { start: 'free' } };
const target: GameConfig = { variant: 'target', size, seed: 'a' };
const key = ({ x, y }: Cell) => `${x},${y}`;
const keys = (cells: readonly Cell[]) => cells.map(key).sort();

function play(state: GameState, ...cells: [number, number][]): GameState {
  return cells.reduce((current, [x, y]) => {
    const next = applyMove(current, { x, y });
    if (!next.ok) throw new Error(`${x},${y}: ${next.error}`);
    return next.state;
  }, state);
}

/** Gioca sempre la prima mossa legale fino alla fine. */
function playOut(state: GameState): GameState {
  while (!state.result) state = play(state, [legalMoves(state)[0]!.x, legalMoves(state)[0]!.y]);
  return state;
}

function level(overrides: Partial<Level>): Level {
  return { start: { x: 0, y: 0 }, blocked: [], targets: [{ x: 1, y: 2 }], moveLimit: null, ...overrides };
}

const info = (moves: number) => ({
  id: 'p1',
  startedAt: '2026-12-23T09:00:00.000Z',
  durationMs: moves * 100,
  moveTimes: Array.from({ length: moves }, (_, i) => (i + 1) * 100),
});

describe('mosse', () => {
  it('coincidono con il vecchio gioco, a parte il refuso noto', () => {
    const url = new URL('../../../legacy/src/assets/data/coordinates.json', import.meta.url);
    const legacy = JSON.parse(readFileSync(url, 'utf8')) as Record<string, string[]>;
    const state = createGame({ ...longest, size: { width: 10, height: 10 } });
    const differences: string[] = [];
    for (let x = 0; x < 10; x++) {
      for (let y = 0; y < 10; y++) {
        const code = `${x + 1}${y + 1}`;
        const ours = jumpsFrom(state, { x, y }).map((c) => `${c.x + 1}${c.y + 1}`).sort();
        if (ours.join() !== [...legacy[code]!].sort().join()) differences.push(code);
      }
    }
    expect(differences).toEqual(['43']);
  });

  it('con partenza libera si può iniziare ovunque, poi solo a salti', () => {
    const state = createGame(longest);
    expect(legalMoves(state)).toHaveLength(25);
    expect(keys(legalMoves(play(state, [0, 0])))).toEqual(['0,3', '2,2', '3,0']);
  });

  it('spiega ogni rifiuto e non modifica lo stato', () => {
    const state = play(createGame({ ...longest, level: level({ targets: [], blocked: [{ x: 3, y: 0 }] }) }), [2, 2]);
    const before = structuredClone(state);
    const error = (x: number, y: number) => {
      const result = applyMove(state, { x, y });
      return result.ok ? null : result.error;
    };
    expect(error(5, 0)).toBe('cell_out_of_board');
    expect(error(0.5, 0)).toBe('cell_out_of_board');
    expect(error(3, 0)).toBe('cell_blocked');
    expect(error(0, 0)).toBe('cell_already_visited');
    expect(error(2, 3)).toBe('cell_not_reachable');
    expect(state).toEqual(before);
    expect(applyMove(abandonGame(state), { x: 4, y: 4 })).toEqual({ ok: false, error: 'game_over' });
  });
});

describe('fine della partita', () => {
  it('longest-path: griglia completata', () => {
    // Percorso completo trovato con una ricerca in profondità con euristica di Warnsdorff.
    const state = completeBoard(createGame(longest));
    expect(state.result).toEqual({ outcome: 'won', reason: 'board_completed', visited: 25, jumps: 24 });
  });

  it('longest-path: senza mosse finisce con un punteggio', () => {
    const blocked = [{ x: 0, y: 3 }, { x: 3, y: 0 }, { x: 0, y: 4 }, { x: 4, y: 0 }, { x: 4, y: 4 }];
    const state = play(createGame({ ...longest, level: level({ targets: [], blocked }) }), [2, 2]);
    expect(state.result).toEqual({ outcome: 'scored', reason: 'no_legal_moves', visited: 2, jumps: 1 });
  });

  it('target: obiettivo raggiunto con l\'ultimo salto disponibile', () => {
    const state = createGame({ ...target, level: level({ moveLimit: 2 }) });
    expect(play(state, [3, 0], [1, 2]).result).toMatchObject({ outcome: 'won', reason: 'targets_reached', jumps: 2 });
    expect(play(state, [2, 2], [4, 4]).result).toMatchObject({ outcome: 'lost', reason: 'move_limit_reached' });
  });

  it('target: restare senza mosse è una sconfitta', () => {
    const blocked = [{ x: 0, y: 3 }, { x: 3, y: 0 }, { x: 2, y: 2 }];
    expect(createGame({ ...target, level: level({ blocked }) }).result).toMatchObject({
      outcome: 'lost',
      reason: 'no_legal_moves',
    });
  });

  it('target: con più obiettivi servono tutti', () => {
    const state = createGame({ ...target, level: level({ targets: [{ x: 3, y: 0 }, { x: 1, y: 2 }] }) });
    expect(play(state, [3, 0]).result).toBeNull();
    expect(play(state, [3, 0], [1, 2]).result?.outcome).toBe('won');
  });
});

describe('generazione dal seed', () => {
  it('è deterministica e cambia con il seed', () => {
    expect(createGame(target)).toEqual(createGame(target));
    const levels = new Set(Array.from({ length: 50 }, (_, i) => JSON.stringify(createGame({ ...target, seed: `${i}` }).level)));
    expect(levels.size).toBeGreaterThan(25);
  });

  it('in longest-path sceglie la partenza e, senza altre regole, non blocca caselle', () => {
    const levels = Array.from({ length: 50 }, (_, i) => createGame({ variant: 'longest-path', size, seed: `${i}` }).level);
    expect(levels.every(({ start, blocked }) => start !== null && blocked.length === 0)).toBe(true);
    expect(new Set(levels.map(({ start }) => key(start!))).size).toBeGreaterThan(10);
  });

  it('non cambia fra una versione e l\'altra senza accorgersene', () => {
    expect(createGame({ ...target, seed: 'esempio' }).level).toMatchInlineSnapshot(`
      {
        "blocked": [],
        "moveLimit": 6,
        "start": {
          "x": 3,
          "y": 1,
        },
        "targets": [
          {
            "x": 4,
            "y": 4,
          },
        ],
      }
    `);
  });

  it('dà sempre un obiettivo raggiungibile entro il limite e non prima della distanza minima', () => {
    for (let i = 0; i < 100; i++) {
      const state = createGame({ ...target, seed: `${i}`, rules: { blockedCount: 3 } });
      const minimum = shortest(state);
      expect(minimum).toBeGreaterThanOrEqual(3);
      expect(state.level.moveLimit).toBe(minimum + 2);
      expect(state.result).toBeNull();
    }
  });

  it('rifiuta configurazioni impossibili con un codice stabile', () => {
    const code = (config: GameConfig) => {
      try {
        createGame(config);
        return null;
      } catch (error) {
        return error instanceof EngineError ? error.code : error;
      }
    };
    expect(code({ ...longest, size: { width: 4, height: 5 } })).toBe('invalid_board_size');
    expect(code({ ...longest, rules: { moves: [] } })).toBe('invalid_rules');
    expect(code({ ...target, rules: { targetCount: 2 } })).toBe('invalid_rules');
    expect(code({ ...target, rules: { minTargetDistance: 99 } })).toBe('level_not_generable');
    expect(code({ ...target, level: level({ targets: [{ x: 0, y: 0 }] }) })).toBe('invalid_level');
  });
});

describe('partite registrate', () => {
  it('si rigiocano dopo un passaggio in JSON, in entrambe le varianti', () => {
    for (const config of [longest, target, { ...longest, rules: { start: 'seeded', blockedCount: 4 } } as GameConfig]) {
      for (let i = 0; i < 20; i++) {
        const final = playOut(createGame({ ...config, seed: `${i}` }));
        const moves = final.path.length - (final.level.start ? 1 : 0);
        const record = JSON.parse(JSON.stringify(createRecord(final, info(moves)))) as GameRecord;
        const replay = replayGame(record);
        expect(replay.ok && replay.states.at(-1)).toEqual(final);
        expect(replay.ok && replay.states).toHaveLength(moves + 1);
      }
    }
  });

  it('conservano l\'abbandono', () => {
    const final = abandonGame(play(createGame(longest), [0, 0], [3, 0]));
    const replay = replayGame(createRecord(final, info(2)));
    expect(replay.ok && replay.states.at(-1)?.result).toEqual({
      outcome: 'abandoned',
      reason: 'player_quit',
      visited: 2,
      jumps: 1,
    });
  });

  it('segnalano dove una partita alterata non torna', () => {
    const record = createRecord(abandonGame(play(createGame(longest), [0, 0], [3, 0])), info(2));
    const [first, second] = record.moves;
    expect(replayGame({ ...record, moves: [first!, { ...second!, x: 1 }] })).toEqual({
      ok: false,
      error: 'cell_not_reachable',
      moveIndex: 1,
    });
    expect(replayGame({ ...record, moves: [first!, { ...second!, t: 50 }] })).toMatchObject({ error: 'invalid_move_time' });
    expect(replayGame({ ...record, result: { ...record.result, visited: 9 } })).toMatchObject({ error: 'result_mismatch' });
  });

  it('una partita in corso non si registra', () => {
    expect(() => createRecord(createGame(target), info(0))).toThrow(EngineError);
  });

  it('l\'esempio del README è valido', () => {
    const readme = readFileSync(new URL('../../../README.md', import.meta.url), 'utf8');
    const record = JSON.parse(/```json\r?\n([\s\S]*?)```/.exec(readme)![1]!) as GameRecord;
    expect(replayGame(record).ok).toBe(true);
    const { variant, size: boardSize, seed, rules } = record;
    expect(createGame({ variant, size: boardSize, seed, rules }).level).toEqual(record.level);
  });
});

/** Minimo numero di salti fino all'obiettivo, calcolato giocando davvero le mosse. */
function shortest(initial: GameState): number {
  const goal = key(initial.level.targets[0]!);
  const seen = new Set([key(initial.level.start!)]);
  let frontier = [initial.level.start!];
  for (let jumps = 1; frontier.length > 0; jumps++) {
    const next: Cell[] = [];
    for (const cell of frontier) {
      for (const cellTo of jumpsFrom(initial, cell)) {
        if (seen.has(key(cellTo)) || keys(initial.level.blocked).includes(key(cellTo))) continue;
        if (key(cellTo) === goal) return jumps;
        seen.add(key(cellTo));
        next.push(cellTo);
      }
    }
    frontier = next;
  }
  return Infinity;
}

function completeBoard(state: GameState): GameState {
  const search = (current: GameState): GameState | null => {
    if (current.result) return current.result.outcome === 'won' ? current : null;
    const options = legalMoves(current)
      .map((cell) => play(current, [cell.x, cell.y]))
      .sort((a, b) => legalMoves(a).length - legalMoves(b).length);
    for (const option of options) {
      const found = search(option);
      if (found) return found;
    }
    return null;
  };
  return search(play(state, [0, 0]))!;
}

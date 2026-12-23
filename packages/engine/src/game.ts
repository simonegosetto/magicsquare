import { allCells, destinations, hasCell, isInside, sameCell } from './board';
import { EngineError } from './errors';
import { generateLevel, validateLevel } from './level';
import { defaultRules, MIN_BOARD_SIDE } from './rules';
import type { BoardSize, Cell, EndReason, GameConfig, GameState, MoveError, MoveResult, Outcome, Rules, Variant } from './types';

/** Crea la partita. Stessa configurazione e stesso seed danno sempre lo stesso stato. */
export function createGame(config: GameConfig): GameState {
  const { variant, size, seed } = config;
  const rules: Rules = { ...defaultRules(variant), ...config.rules };
  validateSize(size);
  validateRules(variant, size, rules, config.level !== undefined);

  const level = config.level ?? generateLevel(variant, size, seed, rules);
  validateLevel(variant, size, level);

  return settle({ variant, size, seed, rules, level, path: level.start ? [level.start] : [], result: null });
}

/** Tutte le destinazioni dentro la griglia da una casella, anche se già toccate o bloccate. */
export function jumpsFrom(state: GameState, cell: Cell): Cell[] {
  return destinations(state.size, state.rules.moves, cell);
}

/** Caselle che `applyMove` accetta adesso. Con partenza libera, all'inizio sono tutte quelle non bloccate. */
export function legalMoves(state: GameState): Cell[] {
  if (state.result) return [];
  const current = state.path.at(-1);
  const reachable = current ? jumpsFrom(state, current) : allCells(state.size);
  return reachable.filter((cell) => !hasCell(state.level.blocked, cell) && !hasCell(state.path, cell));
}

/** Applica una mossa senza modificare lo stato ricevuto. */
export function applyMove(state: GameState, cell: Cell): MoveResult {
  const error = moveError(state, cell);
  if (error) return { ok: false, error };
  return { ok: true, state: settle({ ...state, path: [...state.path, { x: cell.x, y: cell.y }] }) };
}

/** Chiude la partita per abbandono. Su una partita già finita non fa nulla. */
export function abandonGame(state: GameState): GameState {
  return state.result ? state : end(state, 'abandoned', 'player_quit');
}

/** Salti fatti, esclusa la scelta della partenza. */
export function jumpCount(state: GameState): number {
  return Math.max(0, state.path.length - 1);
}

function moveError(state: GameState, cell: Cell): MoveError | null {
  if (state.result) return 'game_over';
  if (!isInside(state.size, cell)) return 'cell_out_of_board';
  if (hasCell(state.level.blocked, cell)) return 'cell_blocked';
  if (hasCell(state.path, cell)) return 'cell_already_visited';
  const current = state.path.at(-1);
  if (current && !jumpsFrom(state, current).some((c) => sameCell(c, cell))) return 'cell_not_reachable';
  return null;
}

/** Imposta l'esito se la posizione è finale. L'ordine conta: una vittoria all'ultimo salto resta una vittoria. */
function settle(state: GameState): GameState {
  const { variant, size, level, path } = state;
  if (variant === 'target' && level.targets.every((target) => hasCell(path, target))) {
    return end(state, 'won', 'targets_reached');
  }
  if (variant === 'longest-path' && path.length === size.width * size.height - level.blocked.length) {
    return end(state, 'won', 'board_completed');
  }
  if (level.moveLimit !== null && jumpCount(state) >= level.moveLimit) {
    return end(state, 'lost', 'move_limit_reached');
  }
  if (legalMoves(state).length === 0) {
    return end(state, variant === 'target' ? 'lost' : 'scored', 'no_legal_moves');
  }
  return state;
}

function end(state: GameState, outcome: Outcome, reason: EndReason): GameState {
  return { ...state, result: { outcome, reason, visited: state.path.length, jumps: jumpCount(state) } };
}

function validateSize({ width, height }: BoardSize): void {
  if (![width, height].every((side) => Number.isInteger(side) && side >= MIN_BOARD_SIDE)) {
    throw new EngineError('invalid_board_size', `I lati devono essere interi di almeno ${MIN_BOARD_SIDE} caselle`);
  }
}

function validateRules(variant: Variant, size: BoardSize, rules: Rules, hasLevel: boolean): void {
  const fail = (message: string): never => {
    throw new EngineError('invalid_rules', message);
  };
  const isCount = (value: number, min: number) => Number.isInteger(value) && value >= min;

  if (rules.moves.length === 0) fail('Serve almeno una mossa');
  if (rules.moves.some(({ dx, dy }) => !Number.isInteger(dx) || !Number.isInteger(dy) || (dx === 0 && dy === 0))) {
    fail('Le mosse devono essere spostamenti interi e non nulli');
  }
  // Con un livello già pronto le regole di generazione non si usano.
  if (hasLevel) return;

  if (!isCount(rules.blockedCount, 0) || rules.blockedCount > size.width * size.height - 2) {
    fail('Numero di caselle bloccate non valido');
  }
  if (variant !== 'target') return;
  if (rules.start !== 'seeded') fail('Per generare un livello target la partenza deve essere seeded');
  if (!isCount(rules.targetCount, 1)) fail('Serve almeno un obiettivo');
  if (!isCount(rules.minTargetDistance, 1)) fail('La distanza minima deve essere almeno 1');
  if (rules.moveSlack !== null && !isCount(rules.moveSlack, 0)) fail('Il margine di salti deve essere zero o positivo');
  if (rules.moveSlack !== null && rules.targetCount > 1) {
    fail('Con più obiettivi usare moveSlack null, oppure un livello con moveLimit già calcolato');
  }
}

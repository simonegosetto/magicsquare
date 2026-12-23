import { EngineError } from './errors';
import { abandonGame, applyMove, createGame } from './game';
import type { GameRecord, GameState, RecordedMove, RejectedMove, ReplayResult } from './types';
import { ENGINE_VERSION } from './version';

/** Dati che il motore non conosce: orologio e identificativi li fornisce chi registra. */
export interface RecordInfo {
  readonly id: string;
  readonly retryOf?: string;
  readonly sessionId?: string;
  readonly startedAt: string;
  readonly durationMs: number;
  /** Tempo di ogni mossa del giocatore, nello stesso ordine del percorso (partenza fissata esclusa). */
  readonly moveTimes: readonly number[];
  readonly rejectedMoves?: readonly RejectedMove[];
}

/** Partita registrata, da uno stato finito. Per una partita interrotta chiamare prima `abandonGame`. */
export function createRecord(state: GameState, info: RecordInfo): GameRecord {
  if (!state.result) throw new EngineError('game_not_over', 'La partita è ancora in corso');
  const chosen = state.level.start ? state.path.slice(1) : state.path;
  if (chosen.length !== info.moveTimes.length) {
    throw new RangeError(`Attesi ${chosen.length} tempi, ricevuti ${info.moveTimes.length}`);
  }
  return {
    schemaVersion: 1,
    id: info.id,
    ...(info.retryOf === undefined ? {} : { retryOf: info.retryOf }),
    engineVersion: ENGINE_VERSION,
    variant: state.variant,
    size: state.size,
    seed: state.seed,
    rules: state.rules,
    level: state.level,
    startedAt: info.startedAt,
    durationMs: info.durationMs,
    ...(info.sessionId === undefined ? {} : { sessionId: info.sessionId }),
    moves: chosen.map(({ x, y }, i): RecordedMove => ({ x, y, t: info.moveTimes[i]! })),
    rejectedMoves: info.rejectedMoves ?? [],
    result: state.result,
  };
}

/** Rigioca una partita mossa per mossa e verifica che l'esito registrato torni. */
export function replayGame(record: GameRecord): ReplayResult {
  if (record.schemaVersion !== 1) return { ok: false, error: 'unsupported_schema_version', moveIndex: null };

  const { variant, size, seed, rules, level } = record;
  let state = createGame({ variant, size, seed, rules, level });
  const states = [state];
  let previousTime = 0;

  for (const [moveIndex, move] of record.moves.entries()) {
    if (!(move.t >= previousTime && move.t <= record.durationMs)) {
      return { ok: false, error: 'invalid_move_time', moveIndex };
    }
    previousTime = move.t;
    const next = applyMove(state, move);
    if (!next.ok) return { ok: false, error: next.error, moveIndex };
    state = next.state;
    states.push(state);
  }

  if (record.result.outcome === 'abandoned') {
    state = abandonGame(state);
    states[states.length - 1] = state;
  }

  const { result } = state;
  const matches =
    result !== null &&
    result.outcome === record.result.outcome &&
    result.reason === record.result.reason &&
    result.visited === record.result.visited &&
    result.jumps === record.result.jumps;
  return matches ? { ok: true, states } : { ok: false, error: 'result_mismatch', moveIndex: null };
}

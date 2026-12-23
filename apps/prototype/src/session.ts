import {
  abandonGame,
  applyMove,
  createGame,
  createRecord,
  type Cell,
  type GameRecord,
  type GameState,
  type MoveError,
  type RecordedMove,
  type RejectedMove,
  type Variant,
} from '@magicsquare/engine';

/** Non usa crypto.randomUUID: manca quando si prova dal telefono in http sulla rete locale. */
export function randomId(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(8));
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

export interface SessionOptions {
  readonly variant: Variant;
  readonly side: number;
  readonly playerId: string;
  /** Partita da ripetere sulla stessa griglia. */
  readonly retry?: { readonly id: string; readonly seed: string };
}

/** Una partita in corso, con i tempi e i tocchi non validi che servono per registrarla. */
export class Session {
  readonly id = randomId();
  state: GameState;
  private readonly startedAt = new Date().toISOString();
  private readonly t0 = performance.now();
  private readonly moves: RecordedMove[] = [];
  private readonly rejected: RejectedMove[] = [];
  private endedAt: number | null = null;

  constructor(private readonly options: SessionOptions) {
    this.state = createGame({
      variant: options.variant,
      size: { width: options.side, height: options.side },
      seed: options.retry?.seed ?? randomId(),
    });
  }

  /** Gioca una casella. Restituisce il motivo se le regole la rifiutano. */
  play({ x, y }: Cell): MoveError | null {
    const t = this.elapsed();
    const result = applyMove(this.state, { x, y });
    if (!result.ok) {
      if (!this.state.result) this.rejected.push({ x, y, t, error: result.error });
      return result.error;
    }
    this.moves.push({ x, y, t });
    this.state = result.state;
    if (this.state.result) this.endedAt = t;
    return null;
  }

  /** Falso finché nessuno ha toccato la griglia: una partita così non va registrata. */
  get touched(): boolean {
    return this.moves.length + this.rejected.length > 0;
  }

  /** La partita com'è adesso. Se è ancora in corso risulta abbandonata. */
  toRecord(): GameRecord {
    const { retry, playerId } = this.options;
    return createRecord(this.state.result ? this.state : abandonGame(this.state), {
      id: this.id,
      ...(retry && { retryOf: retry.id }),
      sessionId: playerId,
      startedAt: this.startedAt,
      durationMs: this.endedAt ?? this.elapsed(),
      moves: this.moves,
      rejectedMoves: this.rejected,
    });
  }

  private elapsed(): number {
    return Math.round(performance.now() - this.t0);
  }
}

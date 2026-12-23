import {
  abandonGame,
  applyMove,
  createGame,
  createRecord,
  type Cell,
  type GameRecord,
  type GameState,
  type MoveError,
  type RejectedMove,
  type Variant,
} from '@magicsquare/engine';

/** Non usa crypto.randomUUID: manca quando si prova dal telefono in http sulla rete locale. */
export function randomId(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(8));
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

/** Corto, perché chi conduce la prova possa leggerlo e riscriverlo. */
export const randomSeed = (): string => randomId().slice(0, 6);

export interface SessionOptions {
  readonly variant: Variant;
  readonly side: number;
  readonly seed: string;
  readonly playerId: string;
  /** Tentativo di cui questo è una ripetizione, sullo stesso seed. */
  readonly retryOf?: string;
  /** Caselle toccate nell'ultimo tentativo finito sullo stesso seed. */
  readonly previousVisited?: number;
}

/** Una partita in corso, con i tempi e i tocchi non validi che servono per registrarla. */
export class Session {
  readonly id = randomId();
  state: GameState;
  private readonly startedAt = new Date().toISOString();
  private readonly t0 = performance.now();
  private readonly moveTimes: number[] = [];
  private readonly rejected: RejectedMove[] = [];
  private endedAt: number | null = null;

  constructor(readonly options: SessionOptions) {
    this.state = createGame({
      variant: options.variant,
      size: { width: options.side, height: options.side },
      seed: options.seed,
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
    this.moveTimes.push(t);
    this.state = result.state;
    if (this.state.result) this.endedAt = t;
    return null;
  }

  /** Stesso puzzle, nuovo tentativo. */
  retryOptions(): SessionOptions {
    const previousVisited = this.state.result?.visited ?? this.options.previousVisited;
    return { ...this.options, retryOf: this.id, ...(previousVisited !== undefined && { previousVisited }) };
  }

  /** Nuovo seed. Seed diversi possono dare la stessa partenza: in quel caso ne prova un altro. */
  newPuzzleOptions(): SessionOptions {
    const { variant, side, playerId } = this.options;
    const current = JSON.stringify(this.state.level);
    let options: SessionOptions;
    do {
      options = { variant, side, playerId, seed: randomSeed() };
    } while (JSON.stringify(new Session(options).state.level) === current);
    return options;
  }

  /** Falso finché nessuno ha toccato la griglia: una partita così non va registrata. */
  get touched(): boolean {
    return this.moveTimes.length + this.rejected.length > 0;
  }

  /** La partita com'è adesso. Se è ancora in corso risulta abbandonata. */
  toRecord(): GameRecord {
    const { retryOf, playerId } = this.options;
    return createRecord(this.state.result ? this.state : abandonGame(this.state), {
      id: this.id,
      ...(retryOf !== undefined && { retryOf }),
      sessionId: playerId,
      startedAt: this.startedAt,
      durationMs: this.endedAt ?? this.elapsed(),
      moveTimes: this.moveTimes,
      rejectedMoves: this.rejected,
    });
  }

  private elapsed(): number {
    return Math.round(performance.now() - this.t0);
  }
}

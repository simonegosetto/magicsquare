/** Casella della griglia. Coordinate da 0: x cresce verso destra, y verso il basso. */
export interface Cell {
  readonly x: number;
  readonly y: number;
}

/** Spostamento relativo fra due caselle. */
export interface Offset {
  readonly dx: number;
  readonly dy: number;
}

export interface BoardSize {
  readonly width: number;
  readonly height: number;
}

/** `longest-path`: toccare più caselle possibile. `target`: raggiungere gli obiettivi con poche mosse. */
export type Variant = 'longest-path' | 'target';

/** Regole configurabili. I valori predefiniti sono in `defaultRules`; nel README quali sono decisi e quali provvisori. */
export interface Rules {
  /** Salti consentiti. */
  readonly moves: readonly Offset[];
  /** `free`: il giocatore sceglie la prima casella. `seeded`: la decide il seed. */
  readonly start: 'free' | 'seeded';
  /** Caselle non calpestabili, posizionate dal seed. */
  readonly blockedCount: number;
  /** Solo `target`: numero di obiettivi da toccare, in qualsiasi ordine. */
  readonly targetCount: number;
  /** Solo `target`: distanza minima, in salti, fra partenza e obiettivo. */
  readonly minTargetDistance: number;
  /**
   * Solo `target` con un obiettivo: salti concessi oltre al minimo.
   * `null` = nessun limite. Con più obiettivi il limite va dato in `Level.moveLimit`.
   */
  readonly moveSlack: number | null;
}

/** Livello concreto: tutto ciò che serve per giocare, senza più casualità. */
export interface Level {
  /** `null` quando la prima casella la sceglie il giocatore. */
  readonly start: Cell | null;
  readonly blocked: readonly Cell[];
  /** Vuoto nella variante `longest-path`. */
  readonly targets: readonly Cell[];
  /** Salti massimi, esclusa la scelta della partenza. `null` = nessun limite. */
  readonly moveLimit: number | null;
}

export interface GameConfig {
  readonly variant: Variant;
  readonly size: BoardSize;
  readonly seed: string;
  /** Sovrascrive solo le regole indicate; le altre restano predefinite. */
  readonly rules?: Partial<Rules>;
  /** Livello già pronto (es. dal risolutore). Se manca, lo genera il seed. */
  readonly level?: Level;
}

export type Outcome = 'won' | 'lost' | 'scored' | 'abandoned';

export type EndReason =
  /** Toccate tutte le caselle libere (`won`). */
  | 'board_completed'
  /** Toccati tutti gli obiettivi (`won`). */
  | 'targets_reached'
  /** Nessuna mossa legale: `scored` in `longest-path`, `lost` in `target`. */
  | 'no_legal_moves'
  /** Finiti i salti concessi (`lost`). */
  | 'move_limit_reached'
  /** Il giocatore ha lasciato la partita (`abandoned`). */
  | 'player_quit';

export interface GameResult {
  readonly outcome: Outcome;
  readonly reason: EndReason;
  /** Caselle toccate, partenza compresa. */
  readonly visited: number;
  /** Salti fatti, esclusa la scelta della partenza. */
  readonly jumps: number;
}

/** Stato immutabile e serializzabile in JSON. */
export interface GameState {
  readonly variant: Variant;
  readonly size: BoardSize;
  readonly seed: string;
  readonly rules: Rules;
  readonly level: Level;
  /** Caselle toccate in ordine. L'ultima è la posizione attuale. */
  readonly path: readonly Cell[];
  /** `null` finché la partita è in corso. */
  readonly result: GameResult | null;
}

export type MoveError =
  | 'game_over'
  | 'cell_out_of_board'
  | 'cell_blocked'
  | 'cell_already_visited'
  | 'cell_not_reachable';

export type MoveResult =
  | { readonly ok: true; readonly state: GameState }
  | { readonly ok: false; readonly error: MoveError };

/** Mossa registrata: casella scelta e millisecondi dall'inizio della partita. */
export interface RecordedMove extends Cell {
  readonly t: number;
}

/** Tocco rifiutato dalle regole: serve a capire dove il giocatore non ha compreso le mosse. */
export interface RejectedMove extends RecordedMove {
  readonly error: MoveError;
}

/** Formato di una partita registrata. Descritto nel README. */
export interface GameRecord {
  readonly schemaVersion: 1;
  /** Identificativo casuale della partita, fornito da chi la registra. */
  readonly id: string;
  /** `id` della partita di cui questa è un nuovo tentativo. */
  readonly retryOf?: string;
  readonly engineVersion: string;
  readonly variant: Variant;
  readonly size: BoardSize;
  readonly seed: string;
  readonly rules: Rules;
  readonly level: Level;
  /** Data e ora di inizio, ISO 8601 UTC. */
  readonly startedAt: string;
  /** Millisecondi dall'inizio alla fine. */
  readonly durationMs: number;
  /** Codice casuale e anonimo che lega le partite della stessa prova. */
  readonly sessionId?: string;
  readonly moves: readonly RecordedMove[];
  readonly rejectedMoves: readonly RejectedMove[];
  readonly result: GameResult;
}

export type ReplayResult =
  | {
      readonly ok: true;
      /** Stato iniziale, poi uno stato per ogni mossa; l'eventuale abbandono aggiorna l'ultimo. */
      readonly states: readonly GameState[];
    }
  | {
      readonly ok: false;
      readonly error: MoveError | 'result_mismatch' | 'unsupported_schema_version' | 'invalid_move_time';
      /** Indice della mossa che non torna, `null` se il problema non è una mossa. */
      readonly moveIndex: number | null;
    };

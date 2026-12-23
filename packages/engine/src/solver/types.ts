import type { Cell } from '../types';

export interface SolveOptions {
  /** Tempo massimo in millisecondi. Predefinito 1000. `null` = nessun limite. */
  readonly timeLimitMs?: number | null;
  /**
   * Posizioni massime esaminate. Predefinito `null` = nessun limite.
   * A differenza del tempo dà lo stesso risultato su ogni macchina: va usato, con
   * `timeLimitMs: null`, quando la risposta deve essere riproducibile.
   */
  readonly nodeLimit?: number | null;
  /** Orologio in millisecondi. Predefinito `Date.now`. */
  readonly now?: () => number;
}

/**
 * - `optimal`: `path` è dimostrato ottimo.
 * - `feasible`: `path` è il migliore trovato entro i limiti, forse migliorabile.
 * - `unsolvable`: dimostrato che non c'è soluzione.
 * - `unknown`: limiti raggiunti senza trovare una soluzione né escluderla.
 */
export type SolveStatus = 'optimal' | 'feasible' | 'unsolvable' | 'unknown';

export interface SolveResult {
  readonly status: SolveStatus;
  /**
   * La partita si può ancora vincere? `null` = non dimostrato.
   * In `longest-path` vincere vuol dire toccare tutte le caselle libere: un percorso può
   * essere `optimal` e la partita non vincibile.
   */
  readonly winnable: boolean | null;
  /** Mosse da giocare dallo stato dato, compresa la partenza se è libera. `null` se non trovate. */
  readonly path: readonly Cell[] | null;
  /** Caselle toccate alla fine, comprese quelle già toccate nello stato dato. */
  readonly visited: number | null;
  /** Salti totali alla fine, compresi quelli già fatti. */
  readonly jumps: number | null;
  /**
   * Limite dimostrato: in `longest-path` il massimo di caselle toccabili, in `target` il
   * minimo di salti. Coincide con il risultato se è `optimal`, è `null` se `unsolvable`.
   */
  readonly bound: number | null;
  /** Limite che ha fermato la ricerca. `null` se è finita da sola. */
  readonly stoppedBy: 'time' | 'nodes' | null;
  /** Dipende dall'algoritmo: misura il lavoro del risolutore, non la difficoltà. */
  readonly search: {
    readonly nodes: number;
    /** Posizioni senza mosse incontrate senza aver vinto. */
    readonly deadEnds: number;
    readonly elapsedMs: number;
  };
}

export interface DifficultyOptions {
  /** Partite simulate. Predefinito 200. */
  readonly randomGames?: number;
  /** Seme delle partite simulate. Predefinito: il seed della partita. */
  readonly seed?: string;
}

/**
 * Segnali per stimare la difficoltà. Non misurano quella percepita da una persona: vanno
 * confrontati con le partite registrate prima di trarne un punteggio.
 */
export interface DifficultyEstimate {
  /** Lungo la soluzione trovata. `null` se non c'è una soluzione. La scelta della partenza è esclusa. */
  readonly solution: {
    readonly jumps: number;
    /** Passi con una sola mossa legale. */
    readonly forcedMoves: number;
    /** Mosse legali in media a ogni passo. 0 se non ci sono passi. */
    readonly averageChoices: number;
  } | null;
  /** Partite giocate scegliendo a caso fra le mosse legali. */
  readonly randomPlay: {
    readonly games: number;
    readonly wins: number;
    /** Partite finite senza mosse legali e senza vincere. */
    readonly deadEnds: number;
    /** Caselle toccate in media, comprese quelle già toccate nello stato dato. 0 senza partite. */
    readonly averageVisited: number;
  };
}

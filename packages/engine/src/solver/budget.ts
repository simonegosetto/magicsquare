import type { SolveOptions, SolveResult } from './types';

const NODES_BETWEEN_CLOCK_READS = 256;

/** Conta le posizioni esaminate e ferma la ricerca quando finisce il tempo o il numero concesso. */
export class Budget {
  nodes = 0;
  deadEnds = 0;
  stoppedBy: SolveResult['stoppedBy'] = null;
  private readonly now: () => number;
  private readonly startedAt: number;
  private readonly timeLimitMs: number;
  private readonly nodeLimit: number;

  constructor(options: SolveOptions) {
    this.now = options.now ?? Date.now;
    this.startedAt = this.now();
    this.timeLimitMs = options.timeLimitMs === undefined ? 1000 : (options.timeLimitMs ?? Infinity);
    this.nodeLimit = options.nodeLimit ?? Infinity;
  }

  /** Registra una posizione. `false` se la ricerca deve fermarsi. */
  spend(): boolean {
    if (this.stoppedBy !== null) return false;
    if (this.nodes >= this.nodeLimit) {
      this.stoppedBy = 'nodes';
      return false;
    }
    if (this.nodes % NODES_BETWEEN_CLOCK_READS === 0 && this.elapsedMs() >= this.timeLimitMs) {
      this.stoppedBy = 'time';
      return false;
    }
    this.nodes += 1;
    return true;
  }

  elapsedMs(): number {
    return this.now() - this.startedAt;
  }
}

import type { Problem } from './problem';

const SEEN_SLOTS = 1 << 18;

/** Percorso in costruzione, con le potature che valgono per entrambi gli obiettivi. */
export class Trail {
  readonly path: number[] = [];
  /** 1 se la casella è già toccata. */
  readonly used: Uint8Array;

  /** Esito dell'ultima `survey`. */
  reachable = 0;
  /** Caselle raggiungibili da cui non si potrebbe ripartire: al massimo una può stare nel percorso, in fondo. */
  onlyAsLast = 0;

  private readonly mask: Int32Array;
  private readonly stamps: Int32Array;
  private readonly queue: Int32Array;
  private stamp = 0;
  private seen: Int32Array | null = null;

  constructor(private readonly problem: Problem) {
    const count = problem.cells.length;
    this.used = new Uint8Array(count);
    this.mask = new Int32Array(Math.ceil(count / 32));
    this.stamps = new Int32Array(count);
    this.queue = new Int32Array(count);
    for (const cell of problem.played) this.push(cell);
  }

  get current(): number {
    return this.path[this.path.length - 1]!;
  }

  push(cell: number): void {
    this.path.push(cell);
    this.used[cell] = 1;
    this.mask[cell >> 5]! |= 1 << (cell & 31);
  }

  pop(): void {
    const cell = this.path.pop()!;
    this.used[cell] = 0;
    this.mask[cell >> 5]! &= ~(1 << (cell & 31));
  }

  /** Mosse legali adesso. Senza caselle toccate sono le partenze. */
  moves(): number[] {
    if (this.path.length === 0) return [...this.problem.starts];
    return this.problem.next[this.current]!.filter((cell) => this.used[cell] === 0);
  }

  /** Mosse legali che resterebbero dopo essere andati in `cell`. */
  exits(cell: number): number {
    let count = 0;
    for (const to of this.problem.next[cell]!) if (this.used[to] === 0) count += 1;
    return count;
  }

  /** Visita le caselle libere raggiungibili dalla posizione attuale e aggiorna i conteggi. */
  survey(): void {
    const { next } = this.problem;
    const { stamps, queue, used } = this;
    const stamp = ++this.stamp;
    this.reachable = 0;
    this.onlyAsLast = 0;
    let tail = 0;
    queue[tail++] = this.current;
    for (let head = 0; head < tail; head += 1) {
      for (const to of next[queue[head]!]!) {
        if (used[to] === 1 || stamps[to] === stamp) continue;
        stamps[to] = stamp;
        queue[tail++] = to;
        this.reachable += 1;
        if (this.isOnlyLast(to)) this.onlyAsLast += 1;
      }
    }
  }

  /** Dopo `survey`: `true` se tutte le caselle indicate, ancora libere, possono stare in un unico percorso. */
  canStillTouch(cells: readonly number[]): boolean {
    let last = 0;
    for (const cell of cells) {
      if (this.used[cell] === 1) continue;
      if (this.stamps[cell] !== this.stamp) return false;
      if (this.isOnlyLast(cell) && ++last > 1) return false;
    }
    return true;
  }

  /**
   * `true` se la stessa posizione, con le stesse caselle toccate, è già stata esaminata.
   * La tabella ha dimensione fissa e sovrascrive: può dimenticare, mai confondere due posizioni.
   */
  alreadySeen(): boolean {
    const stride = this.mask.length + 1;
    this.seen ??= new Int32Array(SEEN_SLOTS * stride);
    const position = this.current + 1;
    let hash = Math.imul(position, 0x9e3779b1);
    for (const word of this.mask) {
      hash = Math.imul(hash ^ word, 0x85ebca6b);
      hash ^= hash >>> 15;
    }
    const slot = (hash & (SEEN_SLOTS - 1)) * stride;
    let same = this.seen[slot] === position;
    for (let word = 0; same && word < this.mask.length; word += 1) {
      same = this.seen[slot + 1 + word] === this.mask[word];
    }
    if (same) return true;
    this.seen[slot] = position;
    this.seen.set(this.mask, slot + 1);
    return false;
  }

  forgetSeen(): void {
    this.seen?.fill(0);
  }

  /** Da `cell` non si riparte: nessuna uscita, o l'unica uscita è anche l'unica entrata. */
  private isOnlyLast(cell: number): boolean {
    let exit = -1;
    for (const to of this.problem.next[cell]!) {
      if (this.used[to] === 1) continue;
      if (exit !== -1) return false;
      exit = to;
    }
    if (exit === -1) return true;
    const current = this.current;
    for (const from of this.problem.previous[cell]!) {
      if (from !== exit && (from === current || this.used[from] === 0)) return false;
    }
    return true;
  }
}

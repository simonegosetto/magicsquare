import type { GameState, MoveError } from '@magicsquare/engine';

/** Testi per chi gioca. Dicono lo scopo, non come ci si muove: è ciò che la prova deve osservare. */

const count = (n: number, one: string, many: string): string => `${n} ${n === 1 ? one : many}`;
const freeCells = ({ size, level }: GameState): number => size.width * size.height - level.blocked.length;
const jumps = ({ path }: GameState): number => Math.max(0, path.length - 1);

export function goalText({ variant, level }: GameState): string {
  if (variant === 'longest-path') return 'Tocca più caselle che puoi, senza ripassare';
  const what = level.targets.length === 1 ? 'Raggiungi il bersaglio' : 'Raggiungi tutti i bersagli';
  return level.moveLimit === null ? `${what} con poche mosse` : `${what} in ${count(level.moveLimit, 'mossa', 'mosse')} al massimo`;
}

export function counterText(state: GameState): string {
  if (state.variant === 'longest-path') return `Caselle: ${state.path.length} su ${freeCells(state)}`;
  const { moveLimit } = state.level;
  return moveLimit === null ? `Mosse: ${jumps(state)}` : `Mosse rimaste: ${moveLimit - jumps(state)}`;
}

export function endText(state: GameState): string {
  const { result } = state;
  if (!result) return '';
  const touched = `Hai toccato ${count(result.visited, 'casella', 'caselle')} su ${freeCells(state)}.`;
  switch (result.reason) {
    case 'board_completed':
      return `Griglia completata! ${touched}`;
    case 'targets_reached':
      return `Bersaglio raggiunto in ${count(result.jumps, 'mossa', 'mosse')}!`;
    case 'move_limit_reached':
      return 'Mosse finite: il bersaglio non è stato raggiunto.';
    case 'no_legal_moves':
      return `Nessuna mossa rimasta: le caselle segnate con ✕ non si possono più usare.${state.variant === 'longest-path' ? ` ${touched}` : ''}`;
    case 'player_quit':
      return 'Partita interrotta.';
  }
}

export function rejectionText(error: MoveError): string {
  switch (error) {
    case 'cell_already_visited':
      return 'Questa casella è già stata usata.';
    case 'cell_blocked':
      return 'Questa casella è bloccata.';
    default:
      return 'Da qui non si arriva a questa casella.';
  }
}

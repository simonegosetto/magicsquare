import { jumpCount, type GameState, type MoveError } from '@magicsquare/engine';

/** Testi per chi gioca. Vengono da docs/flusso-prototipo.md; la campanella da docs/fornace/README.md. */

const cells = (n: number): string => `${n} ${n === 1 ? 'casella' : 'caselle'}`;
const jumps = (n: number): string => `${n} ${n === 1 ? 'mossa' : 'mosse'}`;

export const SETUP_ERROR = 'Non è stato possibile preparare il puzzle. Scegli un\'altra griglia o un altro seed e riprova.';

export const LOADING = 'La fornace si scalda…';
export const LOAD_ERROR = 'Non è stato possibile caricare la grafica. Controlla la connessione e ricarica la pagina.';

export const INTRO =
  'Parti dalla casella segnata. Tocca una destinazione evidenziata. Non puoi tornare su quelle già usate.';

export function goalText({ variant, level }: GameState): string {
  if (variant === 'longest-path') return 'Quante caselle riesci a toccare prima di restare senza mosse?';
  return level.moveLimit === null
    ? 'Raggiungi la campanella'
    : `Raggiungi la campanella entro ${jumps(level.moveLimit)}`;
}

export function counterText(state: GameState): string {
  if (state.variant === 'longest-path') {
    // Sulla griglia storica il traguardo delle 100 caselle fa parte del gioco.
    const total = state.size.width * state.size.height;
    return `Caselle toccate: ${state.path.length}${total === 100 ? ' / 100' : ''}`;
  }
  const { moveLimit } = state.level;
  return moveLimit === null ? `Mosse usate: ${jumpCount(state)}` : `Mosse rimaste: ${moveLimit - jumpCount(state)}`;
}

export function rejectionText(error: MoveError): string {
  return error === 'cell_already_visited' ? 'Casella già usata' : 'Scegli una casella evidenziata';
}

export interface EndTexts {
  readonly title: string;
  readonly reason: string;
  readonly summary: string;
}

export function endTexts(state: GameState, previousVisited: number | undefined): EndTexts | null {
  const { result, variant, level, seed } = state;
  if (!result) return null;
  const gained = variant === 'longest-path' && previousVisited !== undefined ? result.visited - previousVisited : 0;
  const [title, reason] = ((): [string, string] => {
    switch (result.reason) {
      case 'board_completed':
        return ['Griglia completata', 'Hai visitato tutte le caselle.'];
      case 'targets_reached':
        return ['Obiettivo raggiunto', `Hai raggiunto la campanella in ${jumps(result.jumps)}.`];
      case 'move_limit_reached':
        return ['Mosse finite', `Hai usato tutte le ${jumps(level.moveLimit ?? result.jumps)} senza raggiungere l'obiettivo.`];
      case 'no_legal_moves':
        return variant === 'longest-path'
          ? ['Percorso concluso', 'Da questa casella non restano mosse disponibili.']
          : ['Nessuna mossa disponibile', 'Non ci sono caselle raggiungibili non ancora usate.'];
      case 'player_quit':
        return ['Partita interrotta', ''];
    }
  })();
  return {
    title,
    reason: gained > 0 ? `${reason} Hai migliorato il tentativo precedente di ${cells(gained)}.` : reason,
    summary: `Mosse usate: ${result.jumps} · Seed: ${seed}`,
  };
}

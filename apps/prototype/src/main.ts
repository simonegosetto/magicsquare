import type { Cell, Variant } from '@magicsquare/engine';
import { mountBoard } from './board';
import { Session, type SessionOptions } from './session';
import { currentPlayer, downloadRecords, loadRecords, newPlayer, saveRecord } from './storage';
import { counterText, endText, goalText, rejectionText } from './texts';
import { toView } from './view';

const $ = <T extends HTMLElement>(selector: string): T => document.querySelector<T>(selector)!;
const ui = {
  variants: [...document.querySelectorAll<HTMLButtonElement>('[data-variant]')],
  goal: $('#goal'),
  counter: $('#counter'),
  message: $('#message'),
  retry: $<HTMLButtonElement>('#retry'),
  next: $<HTMLButtonElement>('#next'),
  size: $<HTMLSelectElement>('#size'),
  saved: $('#saved'),
  export: $<HTMLButtonElement>('#export'),
};

const board = await mountBoard($('#board'));
let variant: Variant = 'longest-path';
let playerId = currentPlayer();
let session: Session;
let canSave = true;

function start(retry?: SessionOptions['retry']): void {
  session = new Session({ variant, side: Number(ui.size.value), playerId, ...(retry && { retry }) });
  render(session.state.path.length === 0 ? 'Scegli da dove partire.' : '');
}

function onTap(cell: Cell): void {
  if (session.state.result) return;
  const error = session.play(cell);
  save();
  render(error ? rejectionText(error) : '');
  if (error) board.reject(cell);
}

/** A ogni tocco, non solo alla fine: così resta anche la partita di chi chiude la pagina. */
function save(): void {
  if (session.touched) canSave = saveRecord(session.toRecord());
}

/** Chiude la partita in corso, che se non è finita resta registrata come abbandonata, e ne apre un'altra. */
function leaveAnd(open: () => void): () => void {
  return () => {
    if (!session.state.result) save();
    open();
  };
}

function render(message: string): void {
  const { state } = session;
  const ended = state.result !== null;
  for (const button of ui.variants) button.setAttribute('aria-pressed', String(button.dataset['variant'] === variant));
  ui.goal.textContent = goalText(state);
  ui.counter.textContent = counterText(state);
  ui.message.textContent = ended ? endText(state) : message;
  ui.message.dataset['tone'] = ended ? 'end' : 'play';
  ui.retry.classList.toggle('primary', ended);
  // Con partenza libera e nessun ostacolo il seed non cambia nulla: una "nuova griglia" sarebbe identica.
  ui.next.hidden = state.level.start === null && state.level.blocked.length === 0;

  const records = loadRecords();
  ui.saved.textContent = canSave
    ? `Partite registrate su questo dispositivo: ${records.length}`
    : 'Il browser non permette di salvare le partite. Esci dalla navigazione privata o libera spazio, poi riprova.';
  ui.export.disabled = records.length === 0;
  board.show(toView(state));
}

board.onTap = onTap;
for (const button of ui.variants) {
  button.addEventListener('click', leaveAnd(() => {
    variant = button.dataset['variant'] as Variant;
    start();
  }));
}
ui.retry.addEventListener('click', () => {
  if (!session.touched) return;
  leaveAnd(() => start({ id: session.id, seed: session.state.seed }))();
});
ui.next.addEventListener('click', leaveAnd(() => start()));
ui.size.addEventListener('change', leaveAnd(() => start()));
$('#new-player').addEventListener('click', leaveAnd(() => {
  playerId = newPlayer();
  start();
}));
ui.export.addEventListener('click', () => {
  if (!session.state.result) save();
  downloadRecords(loadRecords());
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden && !session.state.result) save();
});

start();

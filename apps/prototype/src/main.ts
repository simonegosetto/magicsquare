import type { Cell, Variant } from '@magicsquare/engine';
import { mountBoard } from './board';
import { randomSeed, Session, type SessionOptions } from './session';
import { currentPlayer, downloadRecords, loadRecords, newPlayer, saveRecord } from './storage';
import { counterText, endTexts, goalText, INTRO, rejectionText, SETUP_ERROR } from './texts';
import { toView } from './view';

const $ = <T extends HTMLElement>(selector: string): T => document.querySelector<T>(selector)!;
const ui = {
  setup: $('#setup'),
  setupSize: $('#setup-size'),
  setupError: $('#setup-error'),
  variants: [...document.querySelectorAll<HTMLButtonElement>('[data-variant]')],
  sides: [...document.querySelectorAll<HTMLButtonElement>('[data-side]')],
  seed: $<HTMLInputElement>('#seed'),
  player: $('#player'),
  saved: $('#saved'),
  export: $<HTMLButtonElement>('#export'),
  game: $('#game'),
  goal: $('#goal'),
  counter: $('#counter'),
  title: $('#title'),
  text: $('#text'),
  summary: $('#summary'),
  retry: $<HTMLButtonElement>('#retry'),
};
const REJECTION_MS = 1500;

let variant: Variant | null = null;
let side = 5;
let playerId = currentPlayer();
let session: Session | null = null;
let canSave = true;
let rejectionTimer = 0;

// ——— Scelta e preparazione ———

function showSetup(error = ''): void {
  session = null;
  clearTimeout(rejectionTimer);
  ui.setup.hidden = false;
  ui.game.hidden = true;
  ui.setupError.textContent = error;
  renderSetup();
}

function renderSetup(): void {
  for (const b of ui.variants) b.setAttribute('aria-pressed', String(b.dataset['variant'] === variant));
  for (const b of ui.sides) b.setAttribute('aria-pressed', String(Number(b.dataset['side']) === side));
  ui.setupSize.hidden = variant === null;
  const count = loadRecords().length;
  ui.player.textContent = `Codice della persona: ${playerId.slice(0, 6)}`;
  ui.saved.textContent = canSave
    ? `Partite registrate su questo dispositivo: ${count}`
    : 'Il browser non permette di salvare le partite. Esci dalla navigazione privata o libera spazio, poi riprova.';
  ui.export.disabled = count === 0;
}

// ——— Partita ———

function open(options: () => SessionOptions): void {
  leave();
  try {
    session = new Session(options());
  } catch (error) {
    console.error(error);
    showSetup(SETUP_ERROR);
    return;
  }
  ui.setup.hidden = true;
  ui.game.hidden = false;
  renderGame(session);
}

function onTap(cell: Cell): void {
  if (!session || session.state.result) return;
  const error = session.play(cell);
  save();
  renderGame(session);
  if (!error) return;
  board.reject(cell);
  ui.text.textContent = rejectionText(error);
  rejectionTimer = window.setTimeout(() => session && renderText(session), REJECTION_MS);
}

/** A ogni tocco, non solo alla fine: così resta anche la partita di chi chiude la pagina. */
function save(): void {
  if (session?.touched) canSave = saveRecord(session.toRecord());
}

/** Una partita lasciata a metà resta registrata come abbandonata. */
function leave(): void {
  if (!session?.state.result) save();
}

function renderGame(current: Session): void {
  const { state } = current;
  ui.goal.textContent = goalText(state);
  ui.counter.textContent = counterText(state);
  if (state.variant === 'target') {
    // Stesso simbolo e stesso colore della casella sul tabellone.
    const mark = document.createElement('span');
    mark.className = 'target';
    mark.textContent = '◎';
    ui.counter.append(' · Obiettivo: ', mark);
  }
  ui.retry.classList.toggle('primary', state.result !== null);
  renderText(current);
  board.show(toView(state));
}

function renderText({ state, options }: Session): void {
  clearTimeout(rejectionTimer);
  const end = endTexts(state, options.previousVisited);
  ui.title.textContent = end?.title ?? '';
  ui.text.textContent = end?.reason ?? (state.path.length <= 1 ? INTRO : '');
  ui.summary.textContent = end?.summary ?? '';
}

// ——— Collegamenti ———

const board = await mountBoard($('#board'));
board.onTap = onTap;

for (const button of ui.variants) {
  button.addEventListener('click', () => {
    variant = button.dataset['variant'] as Variant;
    renderSetup();
  });
}
for (const button of ui.sides) {
  button.addEventListener('click', () => {
    side = Number(button.dataset['side']);
    renderSetup();
  });
}
$('#start').addEventListener('click', () => {
  const chosen = variant;
  if (chosen) open(() => ({ variant: chosen, side, playerId, seed: ui.seed.value.trim() || randomSeed() }));
});
ui.retry.addEventListener('click', () => {
  // Senza tocchi il puzzle è già com'era all'inizio.
  const current = session;
  if (current?.touched) open(() => current.retryOptions());
});
$('#next').addEventListener('click', () => {
  const current = session;
  if (current) open(() => current.newPuzzleOptions());
});
$('#back').addEventListener('click', () => {
  leave();
  showSetup();
});
$('#new-player').addEventListener('click', () => {
  playerId = newPlayer();
  variant = null;
  renderSetup();
});
ui.export.addEventListener('click', () => downloadRecords(loadRecords()));
document.addEventListener('visibilitychange', () => {
  if (document.hidden) leave();
});

showSetup();

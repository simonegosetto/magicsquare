import type { Cell, Variant } from '@magicsquare/engine';
import { mountBoard } from './board';
import type { BoardScene } from './BoardScene';
import { randomSeed, Session, type SessionOptions } from './session';
import { sounds, toggleSound } from './sound';
import { currentPlayer, downloadRecords, loadRecords, newPlayer, saveRecord } from './storage';
import { counterText, endTexts, goalText, INTRO, LOAD_ERROR, LOADING, rejectionText, SETUP_ERROR } from './texts';
import { TileButtons } from './tiles';
import { toView } from './view';

const $ = <T extends HTMLElement>(selector: string): T => document.querySelector<T>(selector)!;
const ui = {
  setup: $('#setup'),
  setupSize: $('#setup-size'),
  setupError: $('#setup-error'),
  variants: [...document.querySelectorAll<HTMLButtonElement>('[data-variant]')],
  sides: [...document.querySelectorAll<HTMLButtonElement>('[data-side]')],
  start: $<HTMLButtonElement>('#start'),
  seed: $<HTMLInputElement>('#seed'),
  player: $('#player'),
  saved: $('#saved'),
  export: $<HTMLButtonElement>('#export'),
  game: $('#game'),
  goal: $('#goal'),
  counter: $('#counter'),
  sound: $<HTMLButtonElement>('#sound'),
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
/** Vuoto finché la grafica non è caricata: «Inizia» resta spento. */
let board: BoardScene | null = null;
const tiles = new TileButtons($('#tiles'));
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
  ui.start.disabled = board === null;
  ui.start.textContent = board ? 'Inizia' : LOADING;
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
  board?.show(toView(session.state));
}

function onTap(cell: Cell): void {
  // In volo i tocchi non contano, nemmeno come errori: le nuove mosse non si vedono ancora.
  if (!session || !board || session.state.result || board.inFlight) return;
  const current = session;
  const error = current.play(cell);
  save();
  if (!error) {
    const view = toView(current.state);
    clearTimeout(rejectionTimer);
    tiles.show(view, []);
    board.jump(view, () => onLand(current));
    sounds.jump();
    return;
  }
  board.reject(cell);
  sounds.reject();
  renderText(current);
  ui.text.textContent = rejectionText(error);
  rejectionTimer = window.setTimeout(() => session && renderText(session), REJECTION_MS);
}

/** Contatore, mosse ed esito cambiano quando Briscola tocca terra. */
function onLand(current: Session): void {
  renderGame(current);
  sounds.land();
  const outcome = current.state.result?.outcome;
  if (outcome === 'won') sounds.win();
  else if (outcome) sounds.stuck();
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
  ui.retry.classList.toggle('primary', state.result !== null);
  renderText(current);
  tiles.show(toView(state));
}

function renderText({ state, options }: Session): void {
  clearTimeout(rejectionTimer);
  const end = endTexts(state, options.previousVisited);
  ui.title.textContent = end?.title ?? '';
  ui.text.textContent = end?.reason ?? (state.path.length <= 1 ? INTRO : '');
  ui.summary.textContent = end?.summary ?? '';
}

// ——— Collegamenti ———

tiles.onTap = onTap;
tiles.onHover = (cell) => board?.hover(cell);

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
ui.start.addEventListener('click', () => {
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
ui.sound.addEventListener('click', () => {
  const on = toggleSound();
  ui.sound.setAttribute('aria-pressed', String(on));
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
mountBoard($('#board')).then(
  (scene) => {
    board = scene;
    renderSetup();
  },
  (error: unknown) => {
    console.error(error);
    ui.start.hidden = true;
    ui.setupError.textContent = LOAD_ERROR;
  },
);

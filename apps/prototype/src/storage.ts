import type { GameRecord } from '@magicsquare/engine';
import { randomId } from './session';

const GAME_PREFIX = 'magicsquare:game:';
const PLAYER_KEY = 'magicsquare:player';

/**
 * Una chiave per partita: salvare di nuovo la stessa partita la aggiorna, e due
 * schede aperte insieme non si sovrascrivono. Falso se il browser non salva.
 */
export function saveRecord(record: GameRecord): boolean {
  try {
    localStorage.setItem(GAME_PREFIX + record.id, JSON.stringify(record));
    return true;
  } catch {
    return false;
  }
}

export function loadRecords(): GameRecord[] {
  try {
    return Object.keys(localStorage)
      .filter((key) => key.startsWith(GAME_PREFIX))
      .map((key) => JSON.parse(localStorage.getItem(key)!) as GameRecord)
      .sort((a, b) => a.startedAt.localeCompare(b.startedAt));
  } catch {
    return [];
  }
}

/** Codice casuale della persona che sta provando: resta lo stesso se la pagina si ricarica. */
export function currentPlayer(): string {
  try {
    return localStorage.getItem(PLAYER_KEY) ?? newPlayer();
  } catch {
    return randomId();
  }
}

export function newPlayer(): string {
  const id = randomId();
  try {
    localStorage.setItem(PLAYER_KEY, id);
  } catch {
    // Senza salvataggio il codice vale fino alla chiusura della pagina.
  }
  return id;
}

export function downloadRecords(records: readonly GameRecord[]): void {
  const url = URL.createObjectURL(new Blob([JSON.stringify(records, null, 2)], { type: 'application/json' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = `magicsquare-partite-${new Date().toISOString().slice(0, 19).replaceAll(':', '-')}.json`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

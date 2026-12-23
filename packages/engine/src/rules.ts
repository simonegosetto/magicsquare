import type { Offset, Rules, Variant } from './types';

/** Mosse del gioco originale: 3 in orizzontale o verticale, 2 in diagonale. */
export const CLASSIC_MOVES: readonly Offset[] = [
  { dx: 3, dy: 0 },
  { dx: -3, dy: 0 },
  { dx: 0, dy: 3 },
  { dx: 0, dy: -3 },
  { dx: 2, dy: 2 },
  { dx: 2, dy: -2 },
  { dx: -2, dy: 2 },
  { dx: -2, dy: -2 },
];

/** Sotto questo lato le mosse classiche non collegano tutte le caselle. */
export const MIN_BOARD_SIDE = 5;

/** Valori provvisori, in attesa delle regole definitive in docs/. */
export function defaultRules(variant: Variant): Rules {
  return {
    moves: CLASSIC_MOVES,
    start: variant === 'target' ? 'seeded' : 'free',
    blockedCount: 0,
    targetCount: 1,
    minTargetDistance: 3,
    moveSlack: 2,
  };
}

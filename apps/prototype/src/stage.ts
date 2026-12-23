import type { Cell } from '@magicsquare/engine';

/**
 * Misure della scena, dallo studio in docs/fornace: griglia in lieve prospettiva dentro
 * un quadrato di 1000 unità, ritagli delle tavole (docs/fornace/assets/atlante.json) e tempi del salto.
 */
export const STAGE = 1000;
export const FRAME = 512;
const COLUMNS = 3;

export interface Slot {
  /** Centro della pedana. */
  readonly x: number;
  readonly y: number;
  /** Ingombro della casella, senza spazi vuoti fra una e l'altra. */
  readonly width: number;
  readonly height: number;
}

export function slotOf(cell: Cell, side: number): Slot {
  const t = (cell.y + 0.5) / side;
  const width = side >= 10 ? (978 / side) * (0.94 + 0.06 * t) : (940 / side) * (0.87 + 0.13 * t);
  return {
    x: STAGE / 2 + (cell.x - (side - 1) / 2) * width,
    y: 180 + 770 * t * (0.935 + 0.065 * t),
    width,
    height: (770 / side) * (0.935 + 0.13 * t),
  };
}

/** Angolo superiore sinistro di un riquadro dentro la sua tavola. */
export const frameOrigin = (index: number) => ({
  x: (index % COLUMNS) * FRAME,
  y: Math.floor(index / COLUMNS) * FRAME,
});

/** Ritagli di pedane.webp, relativi al riquadro. L'ordine è quello della tavola. */
export const PROPS = [
  { name: 'idle', x: 69, y: 91, width: 371, height: 341 },
  { name: 'available', x: 69, y: 92, width: 374, height: 339 },
  { name: 'visited', x: 70, y: 92, width: 374, height: 339 },
  { name: 'bell', x: 112, y: 69, width: 301, height: 378 },
  { name: 'alternate', x: 65, y: 85, width: 382, height: 347 },
  { name: 'spring', x: 137, y: 70, width: 244, height: 364 },
] as const;

export type Pose = 'idle' | 'lean' | 'crouch' | 'jump' | 'land' | 'recover';

/** Pose di briscola.webp: perno sui piedi e punta della miccia, relativi al riquadro. */
export const POSES: Readonly<Record<Pose, { index: number; pivot: Cell; spark: Cell }>> = {
  idle: { index: 0, pivot: { x: 273, y: 456 }, spark: { x: 165, y: 101 } },
  lean: { index: 1, pivot: { x: 250, y: 456 }, spark: { x: 173, y: 118 } },
  crouch: { index: 2, pivot: { x: 266, y: 455 }, spark: { x: 216, y: 185 } },
  jump: { index: 3, pivot: { x: 274, y: 384 }, spark: { x: 171, y: 62 } },
  land: { index: 4, pivot: { x: 248, y: 449 }, spark: { x: 127, y: 132 } },
  recover: { index: 5, pivot: { x: 257, y: 451 }, spark: { x: 129, y: 89 } },
};

/** Istanti del salto, in millisecondi dal tocco. */
export const JUMP = { crouch: 78, takeOff: 175, contact: 605, recover: 723, end: 880 } as const;

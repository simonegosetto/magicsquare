import { allCells, destinations, hasCell, isInside, sameCell } from './board';
import { EngineError } from './errors';
import { createRandom } from './random';
import type { BoardSize, Cell, Level, Rules, Variant } from './types';

const MAX_ATTEMPTS = 200;

/** Genera il livello dal seed. Stessi argomenti, stesso livello. */
export function generateLevel(variant: Variant, size: BoardSize, seed: string, rules: Rules): Level {
  const random = createRandom(seed);
  const needsStart = rules.start === 'seeded';

  // Le caselle bloccate possono isolare la partenza o allontanare gli obiettivi: si ritenta con lo stesso flusso casuale.
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    const free = allCells(size);
    const take = (from: Cell[]): Cell => from.splice(random(from.length), 1)[0]!;
    const blocked = Array.from({ length: rules.blockedCount }, () => take(free));

    if (!needsStart) return { start: null, blocked, targets: [], moveLimit: null };

    const start = take(free);
    const distances = jumpDistances(size, rules, blocked, start);
    if (distances.length < 2) continue;
    if (variant === 'longest-path') return { start, blocked, targets: [], moveLimit: null };

    const candidates = distances.filter(({ jumps }) => jumps >= rules.minTargetDistance);
    if (candidates.length < rules.targetCount) continue;
    const targets = Array.from(
      { length: rules.targetCount },
      () => candidates.splice(random(candidates.length), 1)[0]!,
    );
    const moveLimit = rules.moveSlack === null ? null : targets[0]!.jumps + rules.moveSlack;
    return { start, blocked, targets: targets.map(({ cell }) => cell), moveLimit };
  }

  throw new EngineError('level_not_generable', 'Nessun livello valido con questa griglia e queste regole');
}

/** Caselle raggiungibili con il numero minimo di salti, in ordine di distanza. La prima è la partenza. */
function jumpDistances(
  size: BoardSize,
  rules: Rules,
  blocked: readonly Cell[],
  start: Cell,
): { cell: Cell; jumps: number }[] {
  const found = [{ cell: start, jumps: 0 }];
  for (const { cell, jumps } of found) {
    for (const next of destinations(size, rules.moves, cell)) {
      if (!hasCell(blocked, next) && !found.some((f) => sameCell(f.cell, next))) {
        found.push({ cell: next, jumps: jumps + 1 });
      }
    }
  }
  return found;
}

export function validateLevel(variant: Variant, size: BoardSize, level: Level): void {
  const { start, blocked, targets, moveLimit } = level;
  const cells = [...(start ? [start] : []), ...blocked, ...targets];
  const fail = (message: string): never => {
    throw new EngineError('invalid_level', message);
  };

  if (cells.some((cell) => !isInside(size, cell))) fail('Il livello ha caselle fuori dalla griglia');
  if (cells.some((cell, i) => hasCell(cells.slice(0, i), cell))) {
    fail('Partenza, caselle bloccate e obiettivi devono essere tutti diversi');
  }
  if (blocked.length >= size.width * size.height) fail('Nessuna casella libera');
  if (variant === 'target' && targets.length === 0) fail('La variante target richiede almeno un obiettivo');
  if (variant === 'longest-path' && targets.length > 0) fail('La variante longest-path non ha obiettivi');
  if (moveLimit !== null && (!Number.isInteger(moveLimit) || moveLimit < 1)) {
    fail('Il limite di salti deve essere un intero positivo');
  }
}

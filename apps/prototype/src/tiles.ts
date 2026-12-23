import type { Cell } from '@magicsquare/engine';
import { slotOf, STAGE } from './stage';
import { cellKey, type BoardView } from './view';

/** Lettera della colonna e numero della riga, come nei documenti: (0, 1) è A2. */
const cellName = ({ x, y }: Cell): string => `${String.fromCharCode(65 + x)}${y + 1}`;
const percent = (units: number): string => `${(units / STAGE) * 100}%`;

/** Un pulsante trasparente sopra ogni pedana: tocchi, tastiera e lettori di schermo. */
export class TileButtons {
  onTap: (cell: Cell) => void = () => {};
  onHover: (cell: Cell | null) => void = () => {};

  private buttons: { readonly cell: Cell; readonly button: HTMLButtonElement }[] = [];
  private size = '';

  constructor(private readonly parent: HTMLElement) {}

  /** `available` a parte: durante il volo nessuna pedana si può toccare. */
  show(view: BoardView, available: readonly Cell[] = view.available): void {
    const size = `${view.width}x${view.height}`;
    if (size !== this.size) this.build(view);
    this.size = size;
    const legal = new Set(available.map(cellKey));
    const visited = new Set(view.path.map(cellKey));
    const targets = new Set(view.targets.map(cellKey));
    const last = view.path.at(-1);
    const current = last && cellKey(last);
    for (const { cell, button } of this.buttons) {
      const key = cellKey(cell);
      const valid = legal.has(key);
      const what = key === current ? 'Briscola' : targets.has(key) ? 'campanella' : visited.has(key) ? 'già usata' : '';
      button.classList.toggle('valid', valid);
      button.tabIndex = valid ? 0 : -1;
      button.setAttribute('aria-disabled', String(!valid));
      button.setAttribute('aria-label', [cellName(cell), what, valid ? 'salta qui' : ''].filter(Boolean).join(', '));
    }
  }

  private build(view: BoardView): void {
    this.buttons = [];
    for (let y = 0; y < view.height; y++) {
      for (let x = 0; x < view.width; x++) {
        const cell = { x, y };
        const slot = slotOf(cell, view.width);
        const button = document.createElement('button');
        button.type = 'button';
        Object.assign(button.style, {
          left: percent(slot.x - slot.width / 2),
          top: percent(slot.y - slot.height / 2),
          width: percent(slot.width),
          height: percent(slot.height),
        });
        button.addEventListener('click', () => this.onTap(cell));
        for (const type of ['pointerenter', 'focus']) button.addEventListener(type, () => this.onHover(cell));
        for (const type of ['pointerleave', 'blur']) button.addEventListener(type, () => this.onHover(null));
        this.buttons.push({ cell, button });
      }
    }
    this.parent.replaceChildren(...this.buttons.map(({ button }) => button));
  }
}

import Phaser from 'phaser';
import type { Cell } from '@magicsquare/engine';
import { cellKey, type BoardView } from './view';

const COLOR = {
  empty: 0x263449,
  obstacle: 0x0e1521,
  emptyStroke: 0x3a4c68,
  visited: 0x3f6fb5,
  current: 0xffc857,
  available: 0x5fe0b0,
  target: 0xff7ab6,
  deadEnd: 0xff6b5e,
} as const;

const FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';

interface CellSprite {
  readonly pos: Cell;
  readonly box: Phaser.GameObjects.Container;
  readonly tile: Phaser.GameObjects.Graphics;
  readonly label: Phaser.GameObjects.Text;
}

/** Disegna la griglia e segnala i tocchi. Non decide se una mossa è valida. */
export class BoardScene extends Phaser.Scene {
  /** Chiamata a ogni tocco su una casella, valida o no. */
  onTap: (cell: Cell) => void = () => {};
  onReady: () => void = () => {};

  private view: BoardView | null = null;
  private cells = new Map<string, CellSprite>();
  private links!: Phaser.GameObjects.Graphics;
  private hovered: string | null = null;
  private cellSize = 0;
  private origin = { x: 0, y: 0 };
  private pulse: Phaser.Tweens.Tween | null = null;

  constructor() {
    super('board');
  }

  create(): void {
    this.links = this.add.graphics().setDepth(5);
    this.scale.on(Phaser.Scale.Events.RESIZE, this.rebuild, this);
    this.input.on(Phaser.Input.Events.POINTER_DOWN, (p: Phaser.Input.Pointer) => {
      const cell = this.cellAt(p.x, p.y);
      if (cell) this.onTap(cell);
    });
    this.input.on(Phaser.Input.Events.POINTER_MOVE, (p: Phaser.Input.Pointer) => {
      const cell = this.cellAt(p.x, p.y);
      this.setHover(cell ? cellKey(cell) : null);
    });
    this.input.on(Phaser.Input.Events.GAME_OUT, () => this.setHover(null));
    this.onReady();
  }

  show(view: BoardView): void {
    const previous = this.view;
    this.view = view;
    if (!previous || previous.width !== view.width || previous.height !== view.height) {
      this.rebuild();
      return;
    }
    this.draw();
    if (view.path.length === previous.path.length + 1) this.popCurrent();
  }

  /** Tocco non valido: la casella trema e le mosse possibili si fanno notare. */
  reject(cell: Cell): void {
    const sprite = this.cells.get(cellKey(cell));
    if (sprite) {
      const { x } = this.centerOf(cell);
      this.tweens.killTweensOf(sprite.box);
      sprite.box.setPosition(x, sprite.box.y).setScale(1);
      this.tweens.add({
        targets: sprite.box,
        x: x + this.cellSize * 0.06,
        duration: 45,
        yoyo: true,
        repeat: 2,
        onComplete: () => sprite.box.setX(x),
      });
    }
    for (const pos of this.view?.available ?? []) {
      const s = this.cells.get(cellKey(pos));
      if (s) this.tweens.add({ targets: s.box, scale: 1.1, duration: 130, yoyo: true });
    }
  }

  private cellAt(x: number, y: number): Cell | null {
    if (!this.view || this.cellSize === 0) return null;
    const cell = {
      x: Math.floor((x - this.origin.x) / this.cellSize),
      y: Math.floor((y - this.origin.y) / this.cellSize),
    };
    return this.cells.has(cellKey(cell)) ? cell : null;
  }

  private centerOf(cell: Cell): { x: number; y: number } {
    return {
      x: this.origin.x + (cell.x + 0.5) * this.cellSize,
      y: this.origin.y + (cell.y + 0.5) * this.cellSize,
    };
  }

  private setHover(key: string | null): void {
    if (key === this.hovered) return;
    this.hovered = key;
    const canMove = !!key && !!this.view?.available.some((c) => cellKey(c) === key);
    this.input.setDefaultCursor(canMove ? 'pointer' : 'default');
    this.draw();
  }

  private rebuild(): void {
    if (!this.view) return;
    for (const s of this.cells.values()) {
      this.tweens.killTweensOf(s.box);
      s.box.destroy();
      s.label.destroy();
    }
    this.cells.clear();

    const { width, height } = this.view;
    this.cellSize = Math.floor(Math.min(this.scale.width / width, this.scale.height / height));
    this.origin = {
      x: Math.round((this.scale.width - this.cellSize * width) / 2),
      y: Math.round((this.scale.height - this.cellSize * height) / 2),
    };
    for (let row = 0; row < height; row++) {
      for (let col = 0; col < width; col++) {
        const pos = { x: col, y: row };
        const { x, y } = this.centerOf(pos);
        const tile = this.add.graphics();
        const label = this.add
          .text(x, y, '', { fontFamily: FONT, fontStyle: '600', fontSize: Math.round(this.cellSize * 0.32) })
          .setOrigin(0.5)
          .setDepth(10);
        const box = this.add.container(x, y, [tile]);
        this.cells.set(cellKey(pos), { pos, box, tile, label });
      }
    }
    this.draw();
  }

  private draw(): void {
    const view = this.view;
    if (!view || this.cells.size === 0) return;
    const order = new Map(view.path.map((c, i) => [cellKey(c), i + view.firstNumber]));
    const available = new Set(view.available.map(cellKey));
    const targets = new Set(view.targets.map(cellKey));
    const obstacles = new Set(view.obstacles.map(cellKey));
    const deadEnds = new Set(view.deadEnds.map(cellKey));
    const current = view.path.at(-1);
    const currentKey = current ? cellKey(current) : null;

    for (const [key, s] of this.cells) {
      const step = order.get(key);
      const isTarget = targets.has(key);
      const isCurrent = key === currentKey;
      const g = s.tile.clear();
      const half = this.cellSize * 0.45;
      const radius = this.cellSize * 0.14;
      const stroke = Math.max(2, this.cellSize * 0.045);
      const fill = isCurrent ? COLOR.current : step !== undefined ? COLOR.visited : obstacles.has(key) ? COLOR.obstacle : COLOR.empty;

      g.fillStyle(fill, 1).fillRoundedRect(-half, -half, half * 2, half * 2, radius);
      if (available.has(key)) {
        // Anello più punto: la mossa si riconosce anche senza distinguere i colori.
        const hot = this.hovered === key;
        g.fillStyle(COLOR.available, hot ? 0.45 : 0.16).fillRoundedRect(-half, -half, half * 2, half * 2, radius);
        g.lineStyle(stroke, COLOR.available, 1).strokeRoundedRect(-half, -half, half * 2, half * 2, radius);
        if (!isTarget) g.fillStyle(COLOR.available, 1).fillCircle(0, 0, this.cellSize * (hot ? 0.14 : 0.09));
      } else if (step === undefined && !obstacles.has(key)) {
        g.lineStyle(Math.max(1, stroke / 2), COLOR.emptyStroke, 1).strokeRoundedRect(-half, -half, half * 2, half * 2, radius);
      }
      if (isTarget) {
        const r = this.cellSize * 0.3;
        const ink = isCurrent ? 0x1a2233 : COLOR.target;
        g.lineStyle(stroke, ink, 1).strokeCircle(0, 0, r);
        if (step === undefined) g.fillStyle(ink, 1).fillCircle(0, 0, r * 0.45);
      }
      if (deadEnds.has(key)) {
        g.lineStyle(stroke, COLOR.deadEnd, 1).strokeRoundedRect(-half, -half, half * 2, half * 2, radius);
        const d = half * 0.34;
        const at = half * 0.6;
        g.lineBetween(at - d / 2, -at - d / 2, at + d / 2, -at + d / 2);
        g.lineBetween(at - d / 2, -at + d / 2, at + d / 2, -at - d / 2);
      }
      s.label.setText(step ? String(step) : '').setColor(isCurrent ? '#1a2233' : '#eaf1ff');
    }
    this.drawLastJump(view.path);
    this.updatePulse(available);
  }

  /** Solo l'ultimo salto: per il resto del percorso bastano i numeri. */
  private drawLastJump(path: readonly Cell[]): void {
    const g = this.links.clear();
    const [from, to] = path.slice(-2);
    if (!from || !to) return;
    const a = this.centerOf(from);
    const b = this.centerOf(to);
    const gap = new Phaser.Math.Vector2(b.x - a.x, b.y - a.y).normalize().scale(this.cellSize * 0.27);
    g.lineStyle(Math.max(2, this.cellSize * 0.04), 0xffffff, 0.7);
    g.lineBetween(a.x + gap.x, a.y + gap.y, b.x - gap.x, b.y - gap.y);
  }

  private updatePulse(available: ReadonlySet<string>): void {
    this.pulse?.remove();
    this.pulse = null;
    const boxes: Phaser.GameObjects.Graphics[] = [];
    for (const [key, s] of this.cells) {
      s.tile.setAlpha(1);
      if (available.has(key)) boxes.push(s.tile);
    }
    // All'inizio sono libere tutte: farle pulsare insieme sarebbe solo rumore.
    if (boxes.length === 0 || boxes.length === this.cells.size) return;
    this.pulse = this.tweens.add({
      targets: boxes, alpha: 0.65, duration: 650, yoyo: true, repeat: -1, ease: 'Sine.easeInOut',
    });
  }

  private popCurrent(): void {
    const current = this.view?.path.at(-1);
    const s = current && this.cells.get(cellKey(current));
    if (!s) return;
    this.tweens.killTweensOf(s.box);
    s.box.setScale(0.7);
    this.tweens.add({ targets: s.box, scale: 1, duration: 180, ease: 'Back.easeOut' });
  }
}

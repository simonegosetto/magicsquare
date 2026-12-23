import Phaser from 'phaser';
import type { Cell } from '@magicsquare/engine';
import { FRAME, frameOrigin, JUMP, POSES, PROPS, slotOf, STAGE, type Pose, type Slot } from './stage';
import { cellKey, type BoardView } from './view';

const TAU = Math.PI * 2;
/** Tempo dal tocco quando non c'è stato nessun salto. Finito, perché entra nei calcoli delle oscillazioni. */
const AT_REST = 10_000;
const clamp = (x: number): number => Math.min(1, Math.max(0, x));
const same = (a: Cell | null | undefined, b: Cell | null | undefined): boolean =>
  !!a && !!b && a.x === b.x && a.y === b.y;

type Image = Phaser.GameObjects.Image;
type Graphics = Phaser.GameObjects.Graphics;

interface TileSprites {
  readonly cell: Cell;
  readonly slot: Slot;
  readonly shadow: Image;
  readonly glow: Image;
  readonly spring: Image;
  readonly tile: Image;
}

interface Jump {
  readonly from: Cell;
  readonly at: number;
  readonly onLand: () => void;
  landed: boolean;
}

/** Stato di un fotogramma, calcolato una volta e usato da tutte le parti del disegno. */
interface Moment {
  readonly now: number;
  /** Secondi, fermi a zero con il movimento ridotto. */
  readonly phase: number;
  /** Millisecondi dal tocco che ha avviato l'ultimo salto. */
  readonly time: number;
  /** Millisecondi dal contatto con la pedana, negativi in volo. */
  readonly landing: number;
  readonly available: ReadonlySet<string>;
}

/** Disegna la fornace, le pedane e Briscola. Non decide se una mossa è valida. */
export class BoardScene extends Phaser.Scene {
  onReady: () => void = () => {};
  onLoadError: () => void = () => {};

  private view: BoardView | null = null;
  private jumping: Jump | null = null;
  private wrong: { cell: Cell; at: number } | null = null;
  private hovered: Cell | null = null;
  private facing = 1;
  private loadFailed = false;
  private readonly calm = matchMedia('(prefers-reduced-motion: reduce)');

  private root!: Phaser.GameObjects.Container;
  private board!: Phaser.GameObjects.Container;
  private kiln!: Image;
  private shade!: Image;
  private hearths!: readonly Image[];
  private embers!: Graphics;
  private marks!: Graphics;
  private bellGlow!: Image;
  private bell!: Image;
  private ground!: Graphics;
  private puppet!: Image;
  private spark!: Image;
  private effects!: Graphics;
  private tiles: TileSprites[] = [];

  constructor() {
    super('board');
  }

  preload(): void {
    this.load.on(Phaser.Loader.Events.FILE_LOAD_ERROR, () => (this.loadFailed = true));
    this.load.image('kiln', new URL('./assets/fornace.webp', import.meta.url).href);
    this.load.image('props', new URL('./assets/pedane.webp', import.meta.url).href);
    this.load.image('puppet', new URL('./assets/briscola.webp', import.meta.url).href);
  }

  create(): void {
    if (this.loadFailed) {
      this.onLoadError();
      return;
    }
    this.createTextures();
    this.root = this.add.container();
    this.board = this.add.container();
    this.kiln = this.add.image(STAGE / 2, STAGE / 2, 'kiln');
    this.shade = this.add.image(STAGE / 2, STAGE / 2, 'shade');
    this.hearths = [-1, 1].map(() => this.addGlow(0xff760b, 145));
    this.embers = this.add.graphics();
    this.marks = this.add.graphics();
    this.bellGlow = this.addGlow(0xffcc42, 1);
    this.bell = this.add.image(0, 0, 'props', 'bell');
    this.ground = this.add.graphics();
    this.puppet = this.add.image(0, 0, 'puppet', 'idle');
    this.spark = this.addGlow(0xffb22a, 1);
    this.effects = this.add.graphics();
    this.root.add([
      this.kiln, this.shade, ...this.hearths,
      this.addGlow(0xff7925, 578).setPosition(STAGE / 2, 633).setAlpha(0.62),
      this.embers, this.board, this.marks, this.bellGlow, this.bell,
      this.ground, this.puppet, this.spark, this.effects,
    ]);
    this.scale.on(Phaser.Scale.Events.RESIZE, this.layout, this);
    this.layout();
    this.root.setVisible(false);
    this.onReady();
  }

  /** Mostra una partita ferma, senza animare. Un salto in corso si interrompe. */
  show(view: BoardView): void {
    const previous = this.view;
    this.view = view;
    this.jumping = null;
    this.wrong = null;
    this.hovered = null;
    this.facing = (view.path.at(-1)?.x ?? 0) >= view.width / 2 ? -1 : 1;
    if (previous?.width !== view.width || previous.height !== view.height) this.buildTiles(view);
    this.root.setVisible(true);
  }

  /** Anima l'ultimo salto di `view`. `onLand` arriva al contatto con la pedana. */
  jump(view: BoardView, onLand: () => void): void {
    const [from, to] = view.path.slice(-2);
    if (!from || !to) throw new Error('Nessun salto da animare');
    this.view = view;
    this.wrong = null;
    this.hovered = null;
    if (to.x !== from.x) this.facing = to.x > from.x ? 1 : -1;
    // Con il movimento ridotto Briscola è già arrivata.
    const at = performance.now() - (this.calm.matches ? JUMP.end : 0);
    this.jumping = { from, at, onLand, landed: false };
  }

  get inFlight(): boolean {
    return this.jumping !== null && !this.jumping.landed;
  }

  /** Tocco non valido: la pedana trema e Briscola scuote la testa. */
  reject(cell: Cell): void {
    this.wrong = { cell, at: performance.now() - (this.calm.matches ? 450 : 0) };
  }

  /** Casella sotto il puntatore o con il fuoco della tastiera. */
  hover(cell: Cell | null): void {
    this.hovered = cell;
  }

  override update(): void {
    const { view } = this;
    if (!view) return;
    const now = performance.now();
    const time = this.jumping ? now - this.jumping.at : AT_REST;
    if (this.jumping && !this.jumping.landed && time >= JUMP.contact) {
      this.jumping.landed = true;
      this.jumping.onLand();
    }
    const moment: Moment = {
      now,
      phase: this.calm.matches ? 0 : now / 1000,
      time,
      landing: time - JUMP.contact,
      available: new Set(time < JUMP.contact ? [] : view.available.map(cellKey)),
    };
    this.drawKiln(moment);
    this.drawTiles(view, moment);
    this.drawPuppet(view, moment);
  }

  // ——— Preparazione ———

  private createTextures(): void {
    const props = this.textures.get('props');
    PROPS.forEach(({ name, x, y, width, height }, i) => {
      const o = frameOrigin(i);
      props.add(name, 0, o.x + x, o.y + y, width, height);
    });
    const puppet = this.textures.get('puppet');
    for (const [name, { index }] of Object.entries(POSES)) {
      const { x, y } = frameOrigin(index);
      puppet.add(name, 0, x, y, FRAME, FRAME);
    }
    this.paint('glow', 256, 256, (ctx) => {
      const g = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
      g.addColorStop(0, '#ffffffff');
      g.addColorStop(1, '#ffffff00');
      return g;
    });
    this.paint('shade', 4, 512, (ctx) => {
      const g = ctx.createLinearGradient(0, 0, 0, 512);
      g.addColorStop(0, '#1c090cca');
      g.addColorStop(0.21, '#200b1000');
      g.addColorStop(0.83, '#17060a00');
      g.addColorStop(1, '#180b10a6');
      return g;
    });
    const disc = this.textures.createCanvas('disc', 128, 128)!;
    disc.context.fillStyle = '#fff';
    disc.context.arc(64, 64, 62, 0, TAU);
    disc.context.fill();
    disc.refresh();
  }

  private paint(key: string, width: number, height: number, fill: (ctx: CanvasRenderingContext2D) => CanvasGradient): void {
    const texture = this.textures.createCanvas(key, width, height)!;
    texture.context.fillStyle = fill(texture.context);
    texture.context.fillRect(0, 0, width, height);
    texture.refresh();
  }

  private addGlow(color: number, radius: number): Image {
    return this.add.image(0, 0, 'glow').setTint(color).setDisplaySize(radius * 2, radius * 2);
  }

  private layout(): void {
    const { width, height } = this.scale;
    const scale = Math.min(width, height) / STAGE;
    this.root.setScale(scale).setPosition((width - STAGE * scale) / 2, (height - STAGE * scale) / 2);
    const kilnWidth = Math.max(1210, width / scale);
    const kilnHeight = Math.max(STAGE, height / scale);
    this.kiln.setDisplaySize(kilnWidth, kilnHeight);
    this.shade.setDisplaySize(kilnWidth, kilnHeight);
    this.hearths.forEach((glow, i) =>
      glow.setPosition(STAGE / 2 + (i ? 1 : -1) * kilnWidth * 0.33, STAGE / 2 - kilnHeight * 0.298));
  }

  private buildTiles(view: BoardView): void {
    this.board.removeAll(true);
    this.tiles = [];
    for (let y = 0; y < view.height; y++) {
      for (let x = 0; x < view.width; x++) {
        const cell = { x, y };
        const slot = slotOf(cell, view.width);
        const { width: w, height: h } = tileSize(slot);
        const tile = {
          cell,
          slot,
          shadow: this.add.image(slot.x, slot.y + h * 0.28, 'disc').setTint(0x1b0809).setAlpha(0.74).setDisplaySize(w, h * 0.76),
          glow: this.addGlow(0x56ffee, w * 0.77),
          spring: this.add.image(slot.x, slot.y + h * 0.39, 'props', 'spring').setDisplaySize(w * 0.29, h * 0.31),
          tile: this.add.image(slot.x, slot.y, 'props', 'idle')
            .setRotation(Math.sin(y * 23 + x * 7) * 0.016)
            .setFlipX((x + 3 * y) % 4 === 0),
        };
        this.tiles.push(tile);
        this.board.add([tile.shadow, tile.glow, tile.spring, tile.tile]);
      }
    }
  }

  // ——— Disegno di un fotogramma ———

  private drawKiln({ phase }: Moment): void {
    this.hearths.forEach((glow, i) => glow.setAlpha(0.13 + 0.045 * Math.cos(phase * 4 + (i ? 1 : -1))));
    const g = this.embers.clear();
    const kilnWidth = this.kiln.displayWidth;
    for (let i = 0; i < 42; i++) {
      const f = (i * 0.213 + phase * (0.06 + (i % 3) * 0.02)) % 1;
      const x = STAGE / 2 + (i % 2 ? 1 : -1) * kilnWidth * (0.245 + ((i * 0.173) % 0.23)) + 13 * Math.sin(phase * 2 + i);
      g.fillStyle(0xffb04d, 0.78 * Math.sin(f * Math.PI));
      g.fillEllipse(x, 943 - 823 * f, 2 * (1.3 + (i % 2)), 2 * (2 + (i % 3)), 8);
    }
  }

  private drawTiles(view: BoardView, { now, phase, time, landing, available }: Moment): void {
    const visited = new Set(view.path.map(cellKey));
    const obstacles = new Set(view.obstacles.map(cellKey));
    const deadEnds = new Set(landing < 0 ? [] : view.deadEnds.map(cellKey));
    const last = view.path.at(-1);
    const target = view.targets[0];
    const marks = this.marks.clear();
    this.bell.setVisible(false);
    this.bellGlow.setVisible(false);

    for (const { cell, slot, shadow, glow, spring, tile } of this.tiles) {
      const key = cellKey(cell);
      const { width: w, height: h } = tileSize(slot);
      const legal = available.has(key);
      const selected = legal && same(this.hovered, cell);
      const current = same(last, cell);
      const isTarget = same(target, cell);
      // Le impronte compaiono quando Briscola stacca i piedi, non al tocco.
      const leaving = time < JUMP.takeOff && same(this.jumping?.from, cell);
      const used = visited.has(key) && !current && !leaving;
      const shake = this.wrong && same(this.wrong.cell, cell) ? clamp((now - this.wrong.at) / 350) : 1;
      const x = slot.x + Math.sin(shake * 7 * Math.PI) * (1 - shake) * w * 0.065;
      const push = landing >= 0 && current && !this.calm.matches ? Math.sin(landing / 48) * Math.exp(-landing / 130) * 0.14 : 0;
      const bob = legal ? 0.025 * (1 + Math.sin(phase * 3.1 + cell.x * 0.7 + cell.y)) : 0;
      const y = slot.y + h * (push - bob - (selected ? 0.06 : 0));

      const present = !obstacles.has(key);
      shadow.setVisible(present);
      tile.setVisible(present);
      glow.setVisible(legal).setPosition(x, y).setAlpha(0.39 + bob * 3);
      spring.setVisible(legal).setX(x);
      tile
        .setFrame(used ? 'visited' : legal ? 'available' : (cell.x + 2 * cell.y) % 3 === 1 ? 'alternate' : 'idle')
        .setPosition(x, y)
        .setDisplaySize(w, h * 0.966);

      if (legal) {
        // Bordo e punto chiari: la mossa si riconosce anche senza distinguere i colori.
        marks.lineStyle(selected ? 5 : 3, selected ? 0xfffbd5 : 0x88fff1, 1);
        marks.strokeRoundedRect(x - w * 0.444, y - h * 0.428, w * 0.888, h * 0.784, w * 0.135);
        if (!isTarget) {
          const r = w * (0.075 + bob * 0.4);
          marks.fillStyle(0x123c39, 0.61).fillEllipse(x, y - h * 0.06, r * 2, r * 1.58);
          marks.fillStyle(0xdbfff9, 1).fillEllipse(x, y - h * 0.075, r * 1.4, r * 1.06);
        }
      }
      if (deadEnds.has(key)) {
        const d = w * 0.2;
        for (const [color, width] of [[0x2b0d0b, 0.13], [0xff7a62, 0.07]] as const) {
          marks.lineStyle(w * width, color, 1);
          marks.lineBetween(x - d, y - h * 0.04 - d, x + d, y - h * 0.04 + d);
          marks.lineBetween(x - d, y - h * 0.04 + d, x + d, y - h * 0.04 - d);
        }
      }
      if (isTarget && !(current && landing >= 0)) {
        const size = w * 0.62;
        marks.fillStyle(0x75361a, 0.54).fillEllipse(x, y + h * 0.16, w * 0.48, h * 0.184);
        this.bellGlow.setVisible(true).setPosition(x, y - h * 0.12).setDisplaySize(w * 1.1, w * 1.1).setAlpha(0.58);
        this.bell.setVisible(true)
          .setPosition(x, y - h * (0.18 + 0.024 * Math.sin(phase * 3)))
          .setDisplaySize(size, size * 1.21)
          .setRotation(0.085 * Math.sin(phase * 3.3));
      }
    }
  }

  private drawPuppet(view: BoardView, moment: Moment): void {
    const ground = this.ground.clear();
    const effects = this.effects.clear();
    const last = view.path.at(-1);
    this.puppet.setVisible(!!last);
    this.spark.setVisible(!!last);
    if (!last) return;
    const { now, phase, time, landing, available } = moment;
    const calm = this.calm.matches;
    const end = slotOf(last, view.width);
    const start = this.jumping ? slotOf(this.jumping.from, view.width) : end;
    const u = clamp((time - JUMP.takeOff) / (JUMP.contact - JUMP.takeOff));
    const air = 4 * u * (1 - u);
    const settled = time >= JUMP.end;
    const victory = view.outcome === 'won' && settled;
    const stuck = view.outcome !== null && !victory && settled;
    const shake = this.wrong ? clamp((now - this.wrong.at) / 440) : 1;
    const dance = victory && !calm ? Math.max(0, Math.sin(phase * 6)) * end.width * 0.2 : 0;
    const aiming = settled && this.hovered && available.has(cellKey(this.hovered)) ? this.hovered : null;

    const pose = ((): Pose => {
      if (time < JUMP.crouch) return 'lean';
      if (time < JUMP.takeOff) return 'crouch';
      if (time < JUMP.contact) return 'jump';
      if (time < JUMP.recover) return 'land';
      if (time < JUMP.end) return 'recover';
      if (shake < 0.45) return 'crouch';
      if (stuck) return 'land';
      if (victory) return dance > 1 ? 'jump' : 'recover';
      if (aiming) return 'lean';
      if (calm) return 'idle';
      return phase % 4.6 > 4.45 ? 'crouch' : phase % 5.8 > 4.8 ? 'recover' : 'idle';
    })();

    const w = start.width * (1 - u) + end.width * u;
    const x = start.x + (end.x - start.x) * u;
    const floor = start.y + (end.y - start.y) * u + w * 0.205;
    const height = Math.min(1.48 * w, Math.min(start.y, end.y) * 0.65);
    const bounce = landing >= 0 && !calm ? w * 0.098 * Math.sin(landing / 48) * Math.exp(-landing / 130) : 0;
    const y = floor - air * height - dance + bounce;
    ground.fillStyle(0x200807, 0.52 - 0.29 * air).fillEllipse(x, floor - 1, w * (0.7 - 0.32 * air), w * 0.2);

    const facing = aiming && aiming.x !== last.x ? (aiming.x < last.x ? -1 : 1) : this.facing;
    const tilt = (u > 0 && u < 1 ? 0.26 * (u - 0.5) : 0.035 * Math.sin(phase * 3.6)) + Math.sin(shake * 22) * (1 - shake) * 0.23;
    const scale = (w * (1.29 + 0.17 * air)) / FRAME;
    const { pivot, spark } = POSES[pose];
    // Scala negativa e non flipX: lo specchio deve girare attorno ai piedi.
    this.puppet
      .setFrame(pose)
      .setOrigin(pivot.x / FRAME, pivot.y / FRAME)
      .setPosition(x, y)
      .setScale(facing * scale, scale)
      .setRotation(facing * tilt);

    const fuse = (dx: number, dy: number): Cell => {
      const px = spark.x - pivot.x + dx;
      const py = spark.y - pivot.y + dy;
      return {
        x: x + facing * scale * (Math.cos(tilt) * px - Math.sin(tilt) * py),
        y: y + scale * (Math.sin(tilt) * px + Math.cos(tilt) * py),
      };
    };
    const tip = fuse(0, 0);
    const radius = (54 + 9 * Math.sin(phase * 18)) * scale;
    this.spark.setPosition(tip.x, tip.y).setDisplaySize(radius * 2, radius * 2).setAlpha(0.66);
    effects.fillStyle(0xffce67, 1);
    for (let i = 0; i < 6; i++) {
      const f = (phase * 1.7 + i * 0.17) % 1;
      const p = fuse(f * 35 * Math.sin(i * 9 + phase * 2), -f * 61);
      effects.fillEllipse(p.x, p.y, 6 * (1 - f) * scale, 8 * (1 - f) * scale, 8);
    }
    if (calm) return;
    if (landing >= 0 && landing < 560) {
      const f = landing / 560;
      for (let k = 0; k < 14; k++) {
        const a = (TAU * k) / 14;
        effects.fillStyle(k % 2 ? 0xffe9a7 : 0xffc45c, 1);
        effects.fillEllipse(
          end.x + Math.cos(a) * w * (0.18 + 0.46 * f),
          floor + w * (0.19 * Math.sin(a) * f - 0.23 * Math.sin(Math.PI * f)),
          w * 0.06 * (1 - f), w * 0.056 * (1 - f), 8,
        );
      }
    }
    if (victory) {
      for (let k = 0; k < 48; k++) {
        const f = (phase * 0.46 + k * 0.817) % 1;
        effects.fillStyle([0xf8c460, 0x80eaca, 0xef7441][k % 3]!, 1);
        effects.fillEllipse(25 + 950 * ((k * 0.618) % 1) + 17 * Math.sin(f * TAU), f * 990, 7.6, 10, 8);
      }
    }
  }
}

/** La ceramica lascia un filo di spazio attorno a sé. */
function tileSize({ width, height }: Slot): { width: number; height: number } {
  return { width: width * 0.974, height: height * 0.995 };
}

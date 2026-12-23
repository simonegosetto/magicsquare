import Phaser from 'phaser';
import { BoardScene } from './BoardScene';

/**
 * Avvia Phaser dentro `parent`. Il canvas è grande quanto i pixel reali dello
 * schermo (la modalità RESIZE userebbe i pixel CSS e risulterebbe sfocata).
 */
export function mountBoard(parent: HTMLElement): Promise<BoardScene> {
  const dpr = Math.min(window.devicePixelRatio || 1, 3);
  const size = () => ({
    width: Math.max(1, Math.round(parent.clientWidth * dpr)),
    height: Math.max(1, Math.round(parent.clientHeight * dpr)),
  });
  const scene = new BoardScene();
  return new Promise((resolve, reject) => {
    scene.onReady = () => resolve(scene);
    scene.onLoadError = () => reject(new Error('Grafica non caricata'));
    const game = new Phaser.Game({
      type: Phaser.AUTO,
      parent,
      transparent: true,
      banner: false,
      audio: { noAudio: true },
      // Le tavole sono molto più grandi delle pedane: senza mipmap i bordi sfarfallano.
      render: { mipmapFilter: 'LINEAR_MIPMAP_LINEAR' },
      scale: { mode: Phaser.Scale.NONE, zoom: 1 / dpr, ...size() },
      scene,
    });
    new ResizeObserver(() => {
      if (parent.clientWidth === 0) return; // schermata nascosta
      const { width, height } = size();
      if (game.isBooted && (width !== game.scale.width || height !== game.scale.height)) {
        game.scale.resize(width, height);
      }
    }).observe(parent);
  });
}

import { ENGINE_VERSION } from '@magicsquare/engine';

// Segnaposto dello scheletro: il prototipo Phaser parte da qui.
document.querySelector('#game')!.textContent = `Magic Square, motore ${ENGINE_VERSION}`;

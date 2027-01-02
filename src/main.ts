import { installPit } from './platform/pit.js';
import {useCanvas} from './platform/graphicsRecovery.js';
import { createGameConfig } from './game/config.js';
import { installLandscapeShell } from './platform/mobileShell.js';

installLandscapeShell();
installPit();
const config = createGameConfig();
if (typeof Phaser !== 'undefined') {
  new Phaser.Game({
    ...config,
    type: useCanvas()?Phaser.CANVAS:Phaser.AUTO,
    render:{batchSize:512,antialias:false,antialiasGL:false,preserveDrawingBuffer:false},
    loader:{maxParallelDownloads:navigator.maxTouchPoints>0?2:4},
    parent: 'game-root',
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH, width: 960, height: 540 },
  });
  (globalThis as { __pollyGameCreated?: boolean }).__pollyGameCreated = true;
}

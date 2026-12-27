import './style.css';
import Phaser from 'phaser';
import { crazyGames } from './game/crazygames';
import { PersistenceManager } from './game/persistenceManager';
import { HudSnapshot } from './game/types';
import { VaultScene } from './game/VaultScene';
import { HudController } from './ui/hudController';

async function bootstrap(): Promise<void> {
  // 1. Initialize CrazyGames SDK v3 safely before game systems touch data/ads
  await crazyGames.init();
  crazyGames.loadingStart();

  const persistence = new PersistenceManager();
  persistence.reloadFromCloud();

  const uiRoot = document.getElementById('ui-root')!;
  let hud: HudController | null = null;

  const scene = new VaultScene(persistence, (snapshot: HudSnapshot) => {
    hud?.render(snapshot);
  });
  hud = new HudController(uiRoot, scene);

  const config: Phaser.Types.Core.GameConfig = {
    type: Phaser.AUTO,
    parent: 'game-container',
    backgroundColor: '#0f131c',
    scale: {
      mode: Phaser.Scale.RESIZE,
      width: window.innerWidth,
      height: window.innerHeight,
      autoCenter: Phaser.Scale.CENTER_BOTH,
    },
    render: {
      antialias: true,
      powerPreference: 'high-performance',
    },
    scene: [scene],
  };

  new Phaser.Game(config);
}

bootstrap();

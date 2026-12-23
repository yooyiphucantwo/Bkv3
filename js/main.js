import * as THREE from 'three';
import { ErrorReporter } from './core/ErrorReporter.js';
import { SettingsStore } from './core/SettingsStore.js';
import { GameClock } from './core/GameClock.js';
import { GameRenderer } from './core/GameRenderer.js';
import { PhysicsWorld } from './core/PhysicsWorld.js';
import { InteractionRegistry } from './core/InteractionRegistry.js';
import { InputController } from './core/InputController.js';
import { PlayerController } from './core/PlayerController.js';
import { ModuleLoader } from './core/ModuleLoader.js';
import { GameLoop } from './core/GameLoop.js';
import { UIController } from './ui/UIController.js';
import { moduleList } from './modules/moduleList.js';

const FALLBACK_CONFIG = {
  clock: { startYear: 2027, startMonth: 1, startDay: 24, startHour: 23, startMinute: 0, gameSecondsPerRealSecond: 2.5, skipMinutes: 10 },
  physics: { gravity: -18, jumpSpeed: 7.2, walkSpeed: 3.8, runSpeed: 6.2, playerRadius: 0.32, playerHeight: 1.7, eyeHeight: 1.62, spawn: [0, 0, 3.5] },
  room: { size: 14, wallHeight: 3.2, targetDistance: 4.5 },
  settingsDefaults: { graphics: 'medium', sensitivity: 1, volume: 0.8, chatEnabled: true, showFps: false }
};

async function boot() {
  const errors = new ErrorReporter();
  errors.install();

  let config = FALLBACK_CONFIG;
  try {
    const response = await fetch(new URL('../data/game-config.json', import.meta.url));
    if (!response.ok) throw new Error(`Không tải được game-config.json (HTTP ${response.status}).`);
    config = await response.json();
  } catch (error) {
    errors.show('Không đọc được cấu hình. Trò chơi đang dùng cấu hình dự phòng.', error.stack || error.message);
  }

  try {
    const settings = new SettingsStore(config.settingsDefaults || FALLBACK_CONFIG.settingsDefaults);
    const gameRenderer = new GameRenderer(document.getElementById('render-layer'), settings.value.graphics);
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(72, window.innerWidth / window.innerHeight, 0.1, 90);
    camera.rotation.order = 'YXZ';
    const physics = new PhysicsWorld({
      gravity: config.physics.gravity,
      radius: config.physics.playerRadius,
      height: config.physics.playerHeight,
      floorY: 0
    });
    const interactions = new InteractionRegistry();
    const clock = new GameClock(config.clock);
    let active = false;
    const updateSystems = [];

    const player = new PlayerController(camera, physics, config.physics, settings);
    window.addEventListener('resize', () => {
      camera.aspect = Math.max(1, window.innerWidth) / Math.max(1, window.innerHeight);
      camera.updateProjectionMatrix();
    }, { passive: true });
    const input = new InputController({
      joystick: document.getElementById('joystick-base'),
      knob: document.getElementById('joystick-knob'),
      lookSurface: document.getElementById('look-surface'),
      runButton: document.getElementById('run-button'),
      jumpButton: document.getElementById('jump-button'),
      punchButton: document.getElementById('punch-button')
    });

    const ui = new UIController({
      settings,
      clock,
      interactions,
      onStart: () => {
        active = true;
        input.setEnabled(true);
        requestLandscapeLock();
      },
      onPause: () => {
        active = false;
        input.setEnabled(false);
      }
    });

    const context = { THREE, scene, camera, renderer: gameRenderer.renderer, physics, interactions, input, player, ui, settings, config, updateSystems };
    const loader = new ModuleLoader(moduleList);
    await loader.loadAll(context);

    settings.subscribe((value) => gameRenderer.applyQuality(value.graphics));
    const loop = new GameLoop({
      renderer: gameRenderer,
      scene,
      camera,
      player,
      input,
      clock,
      interactions,
      ui,
      isActive: () => active,
      settings,
      updateSystems,
      targetFps: config.targetFps || 30
    });
    loop.start();
    window.addEventListener('pagehide', () => {
      loop.stop();
      loader.disposeAll();
    }, { once: true });
  } catch (error) {
    errors.show('Không thể khởi tạo nền tảng trò chơi.', error.stack || error.message);
    throw error;
  }
}

function requestLandscapeLock() {
  try {
    const lock = screen.orientation?.lock?.('landscape');
    if (lock && typeof lock.catch === 'function') lock.catch(() => {});
  } catch {
    // The rotate overlay remains the fallback when orientation locking is unavailable.
  }
}

boot();

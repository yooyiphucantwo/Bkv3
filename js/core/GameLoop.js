const FIXED_STEP = 1 / 60;
const MAX_STEPS = 5;
export class GameLoop {
  constructor({ renderer, scene, camera, player, input, clock, interactions, ui, isActive, settings, updateSystems = [], targetFps = 30 }) {
    this.renderer = renderer;
    this.scene = scene;
    this.camera = camera;
    this.player = player;
    this.input = input;
    this.clock = clock;
    this.interactions = interactions;
    this.ui = ui;
    this.isActive = isActive;
    this.settings = settings;
    this.updateSystems = updateSystems;
    this.frameInterval = 1000 / Math.max(15, Math.min(60, targetFps));
    this.lastTime = 0;
    this.accumulator = 0;
    this.fpsFrames = 0;
    this.fpsElapsed = 0;
    this.frameHandle = 0;
    this.frame = this.frame.bind(this);
  }

  start() {
    this.frameHandle = requestAnimationFrame(this.frame);
  }

  frame(timestamp) {
    if (this.lastTime && timestamp - this.lastTime < this.frameInterval) {
      this.frameHandle = requestAnimationFrame(this.frame);
      return;
    }
    if (!this.lastTime) this.lastTime = timestamp;
    const delta = Math.min((timestamp - this.lastTime) / 1000, 0.1);
    this.lastTime = timestamp;

    if (this.isActive()) {
      this.clock.advanceReal(delta);
      this.accumulator += delta;
      let steps = 0;
      while (this.accumulator >= FIXED_STEP && steps < MAX_STEPS) {
        this.player.update(FIXED_STEP, this.input, true);
        this.accumulator -= FIXED_STEP;
        steps += 1;
      }
      if (steps === MAX_STEPS) this.accumulator = 0;
      this.interactions.update(this.camera);
    } else {
      this.accumulator = 0;
    }

    for (const updateSystem of this.updateSystems) updateSystem(delta, this.isActive());

    this.ui.setClock(this.clock.format());
    this.ui.setTarget(this.isActive() ? this.interactions.current : null);
    this.updateFps(delta);
    this.renderer.render(this.scene, this.camera);
    this.frameHandle = requestAnimationFrame(this.frame);
  }

  updateFps(delta) {
    if (!this.settings.value.showFps) return;
    this.fpsFrames += 1;
    this.fpsElapsed += delta;
    if (this.fpsElapsed >= 0.5) {
      this.ui.setFps(Math.round(this.fpsFrames / this.fpsElapsed));
      this.fpsFrames = 0;
      this.fpsElapsed = 0;
    }
  }

  stop() {
    cancelAnimationFrame(this.frameHandle);
  }
}

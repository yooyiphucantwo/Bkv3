export class UIController {
  constructor({ settings, clock, interactions, onStart, onPause }) {
    this.settings = settings;
    this.clock = clock;
    this.interactions = interactions;
    this.onStart = onStart;
    this.onPause = onPause;
    this.mainMenu = byId('main-menu');
    this.settingsPanel = byId('settings-panel');
    this.hud = byId('hud');
    this.toastTimer = 0;
    this.bind();
    this.settings.subscribe((value) => this.renderSettings(value));
    this.setClock(this.clock.format());
  }

  bind() {
    byId('start-button').addEventListener('click', () => {
      this.settingsPanel.hidden = true;
      this.mainMenu.hidden = true;
      this.hud.hidden = false;
      this.onStart();
    });
    byId('menu-button').addEventListener('click', () => this.openMenu());
    byId('open-settings-button').addEventListener('click', () => { this.settingsPanel.hidden = false; });
    byId('close-settings-button').addEventListener('click', () => { this.settingsPanel.hidden = true; });
    byId('skip-time-button').addEventListener('click', () => {
      this.clock.skip();
      this.setClock(this.clock.format());
      this.showToast(`Đã bỏ qua ${this.clock.skipMinutes} phút trong game.`);
    });
    byId('interaction-button').addEventListener('click', () => {
      this.interactions.interactCurrent();
    });

    byId('graphics-select').addEventListener('change', (event) => this.settings.update({ graphics: event.target.value }));
    byId('sensitivity-slider').addEventListener('input', (event) => this.settings.update({ sensitivity: Number(event.target.value) }));
    byId('volume-slider').addEventListener('input', (event) => this.settings.update({ volume: Number(event.target.value) }));
    byId('chat-toggle').addEventListener('change', (event) => this.settings.update({ chatEnabled: event.target.checked }));
    byId('fps-toggle').addEventListener('change', (event) => this.settings.update({ showFps: event.target.checked }));
  }

  openMenu() {
    this.hud.hidden = true;
    this.settingsPanel.hidden = true;
    this.mainMenu.hidden = false;
    this.onPause();
  }

  renderSettings(value) {
    byId('graphics-select').value = value.graphics;
    byId('sensitivity-slider').value = String(value.sensitivity);
    byId('sensitivity-value').textContent = `${value.sensitivity.toFixed(1)}×`;
    byId('volume-slider').value = String(value.volume);
    byId('volume-value').textContent = `${Math.round(value.volume * 100)}%`;
    byId('chat-toggle').checked = value.chatEnabled;
    byId('fps-toggle').checked = value.showFps;
    byId('fps-counter').hidden = !value.showFps;
    byId('chat-indicator').hidden = !value.chatEnabled;
  }

  setClock(value) { byId('game-clock').textContent = value; }
  setTarget(entry) {
    const button = byId('interaction-button');
    button.hidden = !entry;
    if (entry) button.textContent = entry.label;
    byId('target-label').textContent = entry ? entry.label : '';
  }
  setFps(value) { byId('fps-counter').textContent = `FPS: ${value}`; }

  showToast(message) {
    const toast = byId('toast');
    toast.textContent = message;
    toast.hidden = false;
    window.clearTimeout(this.toastTimer);
    this.toastTimer = window.setTimeout(() => { toast.hidden = true; }, 2200);
  }
}

function byId(id) {
  const element = document.getElementById(id);
  if (!element) throw new Error(`Missing required UI element: #${id}`);
  return element;
}

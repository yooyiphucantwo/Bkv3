const STORAGE_KEY = 'sinhnhatvy.settings.v1';
const GRAPHICS_LEVELS = new Set(['low', 'medium', 'high']);

export class SettingsStore {
  constructor(defaults) {
    this.defaults = { ...defaults };
    this.listeners = new Set();
    this.value = this.load();
  }

  load() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
      return this.validate({ ...this.defaults, ...saved });
    } catch {
      return this.validate({ ...this.defaults });
    }
  }

  validate(value) {
    return {
      graphics: GRAPHICS_LEVELS.has(value.graphics) ? value.graphics : this.defaults.graphics,
      sensitivity: clamp(Number(value.sensitivity), 0.4, 2.5, this.defaults.sensitivity),
      volume: clamp(Number(value.volume), 0, 1, this.defaults.volume),
      chatEnabled: Boolean(value.chatEnabled),
      showFps: Boolean(value.showFps)
    };
  }

  update(patch) {
    this.value = this.validate({ ...this.value, ...patch });
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.value));
    } catch (error) {
      console.warn('Settings could not be saved:', error);
    }
    for (const listener of this.listeners) listener(this.value);
    return this.value;
  }

  subscribe(listener) {
    this.listeners.add(listener);
    listener(this.value);
    return () => this.listeners.delete(listener);
  }
}

function clamp(value, min, max, fallback) {
  if (!Number.isFinite(value)) return fallback;
  return Math.min(max, Math.max(min, value));
}

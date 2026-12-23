export class ModuleLoader {
  constructor(moduleList) {
    this.moduleList = moduleList;
    this.disposers = [];
  }

  async loadAll(context) {
    for (const loadModule of this.moduleList) {
      const module = await loadModule();
      if (typeof module.install !== 'function') {
        throw new TypeError('A game module must export an install(context) function.');
      }
      const dispose = await module.install(context);
      if (typeof dispose === 'function') this.disposers.push(dispose);
    }
  }

  disposeAll() {
    for (const dispose of this.disposers.reverse()) dispose();
    this.disposers.length = 0;
  }
}

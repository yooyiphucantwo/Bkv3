import * as THREE from 'three';

export class InteractionRegistry {
  constructor() {
    this.raycaster = new THREE.Raycaster();
    this.center = new THREE.Vector2(0, 0);
    this.entries = new Map();
    this.current = null;
  }

  register({ object, label = 'Tương tác', maxDistance = 3.5, onInteract = () => {} }) {
    if (!object?.isObject3D) throw new TypeError('Interactable object must be a Three.js Object3D.');
    const entry = { object, label, maxDistance, onInteract };
    this.entries.set(object, entry);
    return () => {
      this.entries.delete(object);
      if (this.current === entry) this.current = null;
    };
  }

  update(camera) {
    this.current = null;
    if (this.entries.size === 0) return null;
    this.raycaster.setFromCamera(this.center, camera);
    const roots = [...this.entries.keys()];
    const hits = this.raycaster.intersectObjects(roots, true);
    for (const hit of hits) {
      let object = hit.object;
      while (object && !this.entries.has(object)) object = object.parent;
      if (!object) continue;
      const entry = this.entries.get(object);
      if (hit.distance <= entry.maxDistance) this.current = entry;
      break;
    }
    return this.current;
  }

  interactCurrent() {
    if (!this.current) return false;
    this.current.onInteract();
    return true;
  }
}

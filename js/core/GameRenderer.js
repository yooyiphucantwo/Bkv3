import * as THREE from 'three';

export class GameRenderer {
  constructor(container, initialQuality = 'medium') {
    this.renderer = new THREE.WebGLRenderer({
      antialias: initialQuality !== 'low',
      alpha: false,
      powerPreference: 'high-performance'
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.setClearColor(0x91a9c1, 1);
    this.renderer.domElement.setAttribute('aria-label', 'Khung hình 3D');
    container.appendChild(this.renderer.domElement);
    this.applyQuality(initialQuality);
    this.resize();
    window.addEventListener('resize', () => this.resize(), { passive: true });
  }

  applyQuality(quality) {
    const ratio = window.devicePixelRatio || 1;
    const limits = {
      low: { pixelRatio: 0.85, shadows: false },
      medium: { pixelRatio: 1.15, shadows: true },
      high: { pixelRatio: 1.5, shadows: true }
    };
    const profile = limits[quality] || limits.medium;
    this.renderer.setPixelRatio(Math.min(ratio, profile.pixelRatio));
    this.renderer.shadowMap.enabled = profile.shadows;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.resize();
  }

  resize() {
    const width = Math.max(1, window.innerWidth);
    const height = Math.max(1, window.innerHeight);
    this.renderer.setSize(width, height, false);
  }

  render(scene, camera) {
    this.renderer.render(scene, camera);
  }
}

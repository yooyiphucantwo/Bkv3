export function createHouseMaterials(THREE) {
  const gradient = new THREE.DataTexture(new Uint8Array([
    70, 76, 92, 255, 148, 158, 176, 255, 232, 235, 240, 255
  ]), 3, 1, THREE.RGBAFormat);
  gradient.magFilter = THREE.NearestFilter;
  gradient.minFilter = THREE.NearestFilter;
  gradient.needsUpdate = true;
  const toon = (color, extra = {}) => new THREE.MeshToonMaterial({ color, gradientMap: gradient, ...extra });
  const fabricCanvas = document.createElement('canvas');
  fabricCanvas.width = 64;
  fabricCanvas.height = 64;
  const ctx = fabricCanvas.getContext('2d');
  ctx.fillStyle = '#b7a8a0';
  ctx.fillRect(0, 0, 64, 64);
  ctx.strokeStyle = 'rgba(255,255,255,.16)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 64; i += 4) {
    ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, 64); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(64, i); ctx.stroke();
  }
  const fabric = new THREE.CanvasTexture(fabricCanvas);
  fabric.wrapS = fabric.wrapT = THREE.RepeatWrapping;
  fabric.repeat.set(2, 2);
  fabric.colorSpace = THREE.SRGBColorSpace;
  const materials = {
    wall: toon(0xe4dfd7), wallBlue: toon(0xc8d5df), trim: toon(0x8a6246), wood: toon(0x936b4c), darkWood: toon(0x503b31),
    cream: toon(0xf0e8d9), tile: toon(0x9aabb0), tileLight: toon(0xcbd5d2), sofa: toon(0x68859a), cushion: toon(0xd9c8b3),
    fabric: toon(0xb9a99b, { map: fabric }), blanket: toon(0x9eacbf), metal: toon(0x9aa7ad), black: toon(0x30383e),
    ceramic: toon(0xe8eee9), cabinet: toon(0xd5c5ad), green: toon(0x567c5c), leaf: toon(0x3e704a), red: toon(0xb76555),
    glass: new THREE.MeshToonMaterial({ color: 0x9edce8, transparent: true, opacity: 0.34, side: THREE.DoubleSide }),
    warm: new THREE.MeshBasicMaterial({ color: 0xffdca1 }),
    white: toon(0xf6f1e8)
  };
  return { materials, gradient, fabric };
}

export function addBox({ THREE, scene, physics, material, center, size, collide = false, castShadow = false }) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(size.x, size.y, size.z), material);
  mesh.position.set(center.x, center.y, center.z);
  mesh.castShadow = castShadow;
  mesh.receiveShadow = true;
  scene.add(mesh);
  let removeCollider = null;
  if (collide) removeCollider = physics.addBox(center, size);
  return { mesh, dispose: () => { scene.remove(mesh); mesh.geometry.dispose(); removeCollider?.(); } };
}

export function addCylinder({ THREE, scene, material, center, radiusTop, radiusBottom, height, segments = 12, rotation = null }) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radiusTop, radiusBottom, height, segments), material);
  mesh.position.set(center.x, center.y, center.z);
  if (rotation) mesh.rotation.set(rotation.x || 0, rotation.y || 0, rotation.z || 0);
  scene.add(mesh);
  return mesh;
}

export function buildLivingRoom(api) {
  const { box, cyl, m } = api;
  box(m.sofa, { x: -4.4, y: 0.62, z: 3.4 }, { x: 3.5, y: 0.55, z: 1.05 }, true);
  box(m.sofa, { x: -4.4, y: 1.02, z: 3.92 }, { x: 3.5, y: 0.9, z: 0.22 });
  for (const x of [-5.65, -4.4, -3.15]) box(m.fabric, { x, y: 0.95, z: 3.24 }, { x: 0.92, y: 0.22, z: 0.76 });
  for (const x of [-5.8, -3.0]) box(m.cushion, { x, y: 1.0, z: 3.0 }, { x: 0.35, y: 0.35, z: 0.42 });
  box(m.wood, { x: -4.2, y: 0.28, z: 1.3 }, { x: 2.4, y: 0.12, z: 1.1 }, true);
  box(m.cream, { x: -4.2, y: 0.47, z: 1.3 }, { x: 2.25, y: 0.25, z: 0.96 });
  box(m.black, { x: -4.2, y: 1.45, z: -0.55 }, { x: 2.25, y: 1.25, z: 0.12 });
  box(m.metal, { x: -4.2, y: 1.45, z: -0.46 }, { x: 2.06, y: 1.06, z: 0.025 });
  box(m.wood, { x: -6.15, y: 0.42, z: 4.45 }, { x: 0.75, y: 0.82, z: 0.75 }, true);
  cyl(m.warm, { x: -6.15, y: 0.98, z: 4.45 }, 0.12, 0.12, 0.22);
}

export function buildKitchen(api) {
  const { box, cyl, m } = api;
  for (let z = 1; z <= 5.5; z += 1.45) {
    box(m.cabinet, { x: 5.85, y: 0.48, z }, { x: 1.6, y: 0.92, z: 1.2 }, true);
    box(m.cream, { x: 5.85, y: 0.98, z }, { x: 1.72, y: 0.12, z: 1.28 });
    box(m.trim, { x: 5.05, y: 0.48, z }, { x: 0.035, y: 0.68, z: 0.035 });
    cyl(m.metal, { x: 5.85, y: 1.07, z }, 0.035, 0.035, 0.06);
  }
  box(m.black, { x: 5.55, y: 1.08, z: 1.1 }, { x: 0.75, y: 0.07, z: 0.72 });
  for (const x of [5.32, 5.76]) for (const z of [0.9, 1.3]) cyl(m.metal, { x, y: 1.14, z }, 0.1, 0.1, 0.025, 16);
  box(m.ceramic, { x: 2.0, y: 1.05, z: 5.75 }, { x: 1.25, y: 2.0, z: 1.0 }, true);
  box(m.metal, { x: 1.98, y: 1.45, z: 5.22 }, { x: 1.05, y: 0.035, z: 0.035 });
  box(m.wood, { x: 3.75, y: 0.42, z: 4.15 }, { x: 2.0, y: 0.18, z: 1.15 }, true);
  for (const x of [3.0, 4.5]) for (const z of [3.35, 4.95]) {
    box(m.wood, { x, y: 0.42, z }, { x: 0.12, y: 0.82, z: 0.12 }, true);
    box(m.sofa, { x, y: 0.88, z }, { x: 0.62, y: 0.16, z: 0.62 });
  }
  box(m.cabinet, { x: 6.1, y: 1.8, z: 2.1 }, { x: 1.2, y: 0.42, z: 0.55 });
  box(m.metal, { x: 6.1, y: 1.8, z: 1.8 }, { x: 0.08, y: 0.08, z: 0.05 });
}

export function buildBedroom(api, side = -1) {
  const { box, cyl, m } = api;
  const x = side < 0 ? -4.55 : 4.55;
  box(m.wood, { x, y: 0.34, z: -4.5 }, { x: 3.2, y: 0.55, z: 2.8 }, true);
  box(m.ceramic, { x, y: 0.72, z: -4.5 }, { x: 3.05, y: 0.22, z: 2.65 });
  box(m.blanket, { x, y: 0.86, z: -3.95 }, { x: 2.95, y: 0.12, z: 1.55 });
  for (const px of [x - 0.9, x + 0.9]) {
    box(m.white, { x: px, y: 0.92, z: -5.38 }, { x: 0.82, y: 0.19, z: 0.62 });
  }
  box(m.wood, { x: side < 0 ? -6.2 : 6.2, y: 0.45, z: -2.0 }, { x: 1.0, y: 0.9, z: 0.72 }, true);
  box(m.metal, { x: side < 0 ? -6.2 : 6.2, y: 1.07, z: -2.0 }, { x: 0.92, y: 0.04, z: 0.62 });
  box(m.wood, { x: x, y: 0.42, z: -6.0 }, { x: 1.8, y: 0.84, z: 0.52 }, true);
  box(m.cream, { x, y: 0.9, z: -5.72 }, { x: 1.8, y: 0.1, z: 0.5 });
  cyl(m.metal, { x: x + side * 0.52, y: 1.0, z: -5.72 }, 0.035, 0.035, 0.06);
}

export function buildBathroom(api, isToilet = false) {
  const { box, cyl, m } = api;
  if (isToilet) {
    box(m.ceramic, { x: 0.95, y: 0.36, z: -1.35 }, { x: 0.62, y: 0.72, z: 0.78 }, true);
    cyl(m.white, { x: 0.95, y: 0.78, z: -1.35 }, 0.33, 0.33, 0.16, 20);
    box(m.ceramic, { x: -1.05, y: 0.82, z: -0.85 }, { x: 0.82, y: 0.13, z: 0.62 }, true);
    box(m.metal, { x: -1.05, y: 1.05, z: -0.85 }, { x: 0.55, y: 0.25, z: 0.06 });
  } else {
    box(m.ceramic, { x: -1.0, y: 0.18, z: -5.1 }, { x: 1.55, y: 0.36, z: 2.4 }, true);
    box(m.glass, { x: -1.0, y: 1.18, z: -5.1 }, { x: 1.55, y: 1.7, z: 0.045 });
    box(m.ceramic, { x: 1.0, y: 0.78, z: -5.95 }, { x: 0.72, y: 0.13, z: 0.55 }, true);
    cyl(m.metal, { x: 1.0, y: 1.02, z: -5.95 }, 0.045, 0.045, 0.22);
    box(m.tile, { x: 0, y: 1.85, z: -6.75 }, { x: 3.8, y: 0.12, z: 0.08 });
  }
}

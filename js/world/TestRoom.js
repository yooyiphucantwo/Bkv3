export function install(context) {
  const { THREE, scene, physics, interactions, ui, config } = context;
  const worldObjects = [];
  const removeColliders = [];
  const addObject = (object) => {
    scene.add(object);
    worldObjects.push(object);
    return object;
  };
  const addCollider = (center, size) => removeColliders.push(physics.addBox(center, size));

  scene.background = new THREE.Color(0x9eb5c9);
  scene.fog = new THREE.Fog(0x9eb5c9, 12, 32);

  const roomSize = config.room.size;
  const wallHeight = config.room.wallHeight;
  const half = roomSize / 2;
  const floorMaterial = new THREE.MeshStandardMaterial({ color: 0x7e8996, roughness: 0.92 });
  const wallMaterial = new THREE.MeshStandardMaterial({ color: 0x34475b, roughness: 0.88 });
  const trimMaterial = new THREE.MeshStandardMaterial({ color: 0x8aa3b9, roughness: 0.68 });

  const floor = addObject(new THREE.Mesh(new THREE.PlaneGeometry(roomSize, roomSize), floorMaterial));
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;

  const grid = addObject(new THREE.GridHelper(roomSize, roomSize, 0x9cb2c6, 0xa6b9c9));
  grid.position.y = 0.012;
  grid.material.transparent = true;
  grid.material.opacity = 0.22;

  const wallGeometry = new THREE.BoxGeometry(1, 1, 1);
  const wallSpecs = [
    { center: { x: -half, y: wallHeight / 2, z: 0 }, size: { x: 0.35, y: wallHeight, z: roomSize } },
    { center: { x: half, y: wallHeight / 2, z: 0 }, size: { x: 0.35, y: wallHeight, z: roomSize } },
    { center: { x: 0, y: wallHeight / 2, z: -half }, size: { x: roomSize, y: wallHeight, z: 0.35 } },
    { center: { x: 0, y: wallHeight / 2, z: half }, size: { x: roomSize, y: wallHeight, z: 0.35 } }
  ];
  for (const spec of wallSpecs) {
    const wall = addObject(new THREE.Mesh(wallGeometry, wallMaterial));
    wall.position.set(spec.center.x, spec.center.y, spec.center.z);
    wall.scale.set(spec.size.x, spec.size.y, spec.size.z);
    wall.castShadow = true;
    wall.receiveShadow = true;
    addCollider(spec.center, spec.size);
  }

  const platformCenter = { x: 0, y: 0.26, z: -2.2 };
  const platformSize = { x: 1.8, y: 0.52, z: 1.8 };
  const platform = addObject(new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), trimMaterial));
  platform.position.set(platformCenter.x, platformCenter.y, platformCenter.z);
  platform.scale.set(platformSize.x, platformSize.y, platformSize.z);
  platform.castShadow = true;
  platform.receiveShadow = true;
  addCollider(platformCenter, platformSize);

  const targetMaterial = new THREE.MeshStandardMaterial({
    color: 0x5e9fd1,
    roughness: 0.28,
    metalness: 0.08,
    emissive: 0x102f4c,
    emissiveIntensity: 0.45
  });
  const target = addObject(new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.35, 1.2), targetMaterial));
  target.position.set(0, 1.195, -2.2);
  target.castShadow = true;
  target.receiveShadow = true;
  addCollider({ x: 0, y: 1.195, z: -2.2 }, { x: 1.2, y: 1.35, z: 1.2 });

  const outlineGeometry = new THREE.EdgesGeometry(target.geometry);
  const outlineMaterial = new THREE.LineBasicMaterial({ color: 0xc7ecff, transparent: true, opacity: 0.76 });
  const targetOutline = new THREE.LineSegments(outlineGeometry, outlineMaterial);
  target.add(targetOutline);

  const board = addObject(makeInfoBoard(THREE));
  board.position.set(0, 2.35, -6.78);

  const hemisphere = addObject(new THREE.HemisphereLight(0xdcecff, 0x344454, 1.45));
  const keyLight = addObject(new THREE.DirectionalLight(0xffedda, 2.0));
  keyLight.position.set(-3.5, 7, 4);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(1024, 1024);
  keyLight.shadow.camera.left = -10;
  keyLight.shadow.camera.right = 10;
  keyLight.shadow.camera.top = 10;
  keyLight.shadow.camera.bottom = -10;

  const unregisterInteraction = interactions.register({
    object: target,
    label: 'Chạm để tương tác',
    maxDistance: config.room.targetDistance,
    onInteract: () => {
      targetMaterial.emissive.setHex(0x246c9c);
      targetMaterial.emissiveIntensity = 1.25;
      target.scale.setScalar(1.06);
      ui.showToast('Khối thử nghiệm đã phản hồi!');
      window.setTimeout(() => {
        targetMaterial.emissive.setHex(0x102f4c);
        targetMaterial.emissiveIntensity = 0.45;
        target.scale.setScalar(1);
      }, 700);
    }
  });

  return () => {
    unregisterInteraction();
    for (const remove of removeColliders.reverse()) remove();
    scene.remove(...worldObjects);
    floor.geometry.dispose();
    floorMaterial.dispose();
    grid.geometry.dispose();
    grid.material.dispose();
    wallGeometry.dispose();
    wallMaterial.dispose();
    platform.geometry.dispose();
    trimMaterial.dispose();
    target.geometry.dispose();
    targetMaterial.dispose();
    outlineGeometry.dispose();
    outlineMaterial.dispose();
    board.geometry.dispose();
    board.material.map?.dispose();
    board.material.dispose();
    scene.background = null;
    scene.fog = null;
  };
}

function makeInfoBoard(THREE) {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 256;
  const context = canvas.getContext('2d');
  context.fillStyle = '#17293d';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.strokeStyle = '#9bc9e8';
  context.lineWidth = 8;
  context.strokeRect(12, 12, canvas.width - 24, canvas.height - 24);
  context.fillStyle = '#eff8ff';
  context.textAlign = 'center';
  context.font = 'bold 54px system-ui, sans-serif';
  context.fillText('PHÒNG KIỂM THỬ', 512, 105);
  context.fillStyle = '#a9c9e0';
  context.font = '34px system-ui, sans-serif';
  context.fillText('Di chuyển đến khối xanh và ngắm vào tâm', 512, 173);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const material = new THREE.MeshBasicMaterial({ map: texture, side: THREE.DoubleSide });
  const board = new THREE.Mesh(new THREE.PlaneGeometry(6.5, 1.62), material);
  return board;
}

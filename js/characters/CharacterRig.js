export const ANIMATIONS = [
  { id: 'idle', label: 'Đứng thả lỏng' },
  { id: 'walk', label: 'Đi bộ' },
  { id: 'run', label: 'Chạy' },
  { id: 'jump', label: 'Nhảy' },
  { id: 'sit', label: 'Ngồi' },
  { id: 'lie', label: 'Nằm' },
  { id: 'wave', label: 'Vẫy tay' },
  { id: 'carry', label: 'Bế / ôm vật' },
  { id: 'lead', label: 'Dắt tay' },
  { id: 'hug', label: 'Ôm' },
  { id: 'blow', label: 'Thổi nến' },
  { id: 'punch', label: 'Đấm vui' }
];

export function createCharacterRig(THREE, data, geometryCache) {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const materials = {
    skin: toon(THREE, data.skinColor || 0xf2c6ad),
    hair: toon(THREE, data.hairColor || 0x20202a),
    shirt: toon(THREE, data.shirtColor || 0x8a83b8),
    pants: toon(THREE, data.pantsColor || 0x354052),
    shoes: toon(THREE, 0x292a35),
    trim: toon(THREE, 0xf2e8d8),
    eyes: new THREE.MeshBasicMaterial({ color: 0x171622 }),
    mouth: new THREE.MeshBasicMaterial({ color: 0x9c5260 }),
    photo: new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide })
  };

  const bones = {};
  const addMesh = (parent, geometry, material, position, scale = null) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(...position);
    if (scale) mesh.scale.set(...scale);
    parent.add(mesh);
    return mesh;
  };
  const sphere = geometryCache.sphere;
  const box = geometryCache.box;
  const cylinder = geometryCache.cylinder;

  const hips = new THREE.Group();
  hips.position.y = 0.78;
  body.add(hips);
  addMesh(hips, box, materials.pants, [0, 0, 0], [0.37, 0.22, 0.24]);

  const torso = new THREE.Group();
  torso.position.y = 1.02;
  body.add(torso);
  bones.torso = torso;
  addMesh(torso, box, materials.shirt, [0, 0, 0], [0.4, 0.48, 0.23]);
  addMesh(torso, box, materials.trim, [0, -0.19, 0.122], [0.25, 0.035, 0.018]);
  addMesh(torso, cylinder, materials.skin, [0, 0.28, 0], [0.075, 0.13, 0.075]);

  const head = new THREE.Group();
  head.position.set(0, 0.39, 0);
  torso.add(head);
  bones.head = head;
  addMesh(head, sphere, materials.skin, [0, 0, 0], [0.19, 0.22, 0.16]);
  addMesh(head, sphere, materials.hair, [0, 0.105, -0.015], [0.2, 0.145, 0.18]);
  addMesh(head, sphere, materials.hair, [0, -0.025, -0.115], [0.185, 0.17, 0.09]);
  for (const side of [-1, 1]) {
    addMesh(head, sphere, materials.hair, [side * 0.155, -0.085, -0.015], [0.065, 0.19, 0.09]);
    addMesh(head, sphere, materials.hair, [side * 0.105, -0.035, 0.12], [0.075, 0.105, 0.07]);
    addMesh(head, sphere, materials.eyes, [side * 0.067, 0.005, 0.145], [0.025, 0.036, 0.018]);
    addMesh(head, sphere, materials.trim, [side * 0.073, 0.018, 0.16], [0.008, 0.01, 0.006]);
    const brow = addMesh(head, box, materials.hair, [side * 0.067, 0.055, 0.145], [0.052, 0.012, 0.012]);
    brow.rotation.z = side * -0.08;
  }
  addMesh(head, sphere, materials.skin, [0, -0.025, 0.16], [0.025, 0.025, 0.022]);
  addMesh(head, sphere, materials.mouth, [0, -0.095, 0.151], [0.035, 0.009, 0.012]);
  const facePanel = addMesh(head, geometryCache.face, materials.photo, [0, -0.012, 0.168], [0.23, 0.22, 1]);
  facePanel.visible = false;

  const armGroups = {};
  for (const [name, side] of [['leftArm', -1], ['rightArm', 1]]) {
    const upper = new THREE.Group();
    upper.position.set(side * 0.235, 0.16, 0);
    torso.add(upper);
    bones[name] = upper;
    armGroups[name] = upper;
    addMesh(upper, cylinder, materials.shirt, [0, -0.14, 0], [0.085, 0.3, 0.085]);
    const forearm = new THREE.Group();
    forearm.position.y = -0.285;
    upper.add(forearm);
    bones[name.replace('Arm', 'Forearm')] = forearm;
    addMesh(forearm, cylinder, materials.skin, [0, -0.12, 0], [0.065, 0.26, 0.065]);
    addMesh(forearm, sphere, materials.skin, [0, -0.27, 0.012], [0.072, 0.075, 0.065]);
  }

  const legGroups = {};
  for (const [name, side] of [['leftLeg', -1], ['rightLeg', 1]]) {
    const upper = new THREE.Group();
    upper.position.set(side * 0.105, -0.105, 0);
    hips.add(upper);
    bones[name] = upper;
    legGroups[name] = upper;
    addMesh(upper, cylinder, materials.pants, [0, -0.17, 0], [0.105, 0.36, 0.105]);
    const knee = new THREE.Group();
    knee.position.y = -0.335;
    upper.add(knee);
    bones[name.replace('Leg', 'Knee')] = knee;
    addMesh(knee, cylinder, materials.pants, [0, -0.15, 0], [0.082, 0.32, 0.082]);
    addMesh(knee, box, materials.shoes, [0, -0.315, 0.055], [0.17, 0.09, 0.25]);
  }

  const heightScale = Math.max(0.72, Math.min(1.3, Number(data.heightCm || 168) / 168));
  root.scale.setScalar(heightScale);
  let photoTexture = null;
  let animation = 'idle';
  let animationTime = 0;
  const baseY = 0;

  async function setPhoto(blob) {
    if (!blob) {
      facePanel.visible = false;
      if (photoTexture) photoTexture.dispose();
      photoTexture = null;
      materials.photo.map = null;
      materials.photo.needsUpdate = true;
      return;
    }
    const bitmap = await createImageBitmap(blob);
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const context = canvas.getContext('2d');
    const size = Math.min(bitmap.width, bitmap.height);
    const x = (bitmap.width - size) / 2;
    const y = (bitmap.height - size) / 2;
    context.drawImage(bitmap, x, y, size, size, 0, 0, 256, 256);
    bitmap.close?.();
    const nextTexture = new THREE.CanvasTexture(canvas);
    nextTexture.colorSpace = THREE.SRGBColorSpace;
    if (photoTexture) photoTexture.dispose();
    photoTexture = nextTexture;
    materials.photo.map = photoTexture;
    materials.photo.needsUpdate = true;
    facePanel.visible = true;
  }

  function play(name) {
    const nextAnimation = ANIMATIONS.some((item) => item.id === name) ? name : 'idle';
    if (animation !== nextAnimation) {
      animation = nextAnimation;
      animationTime = 0;
    }
  }

  function update(delta) {
    animationTime += Math.max(0, delta);
    const t = animationTime;
    const phase = t * (animation === 'run' ? 11 : 6.5);
    const swing = Math.sin(phase);
    const pose = {
      rootY: 0, bodyX: 0, torsoX: 0, headX: 0,
      leftArmX: 0, rightArmX: 0, leftArmZ: 0, rightArmZ: 0,
      leftForearmX: 0, rightForearmX: 0,
      leftLegX: 0, rightLegX: 0, leftKneeX: 0, rightKneeX: 0
    };

    if (animation === 'idle') {
      pose.rootY = Math.sin(t * 2.2) * 0.008;
      pose.torsoX = Math.sin(t * 1.8) * 0.018;
      pose.leftArmX = Math.sin(t * 1.7) * 0.025;
      pose.rightArmX = -pose.leftArmX;
    } else if (animation === 'walk' || animation === 'run') {
      const amount = animation === 'run' ? 0.78 : 0.48;
      pose.leftLegX = swing * amount;
      pose.rightLegX = -swing * amount;
      pose.leftArmX = -swing * 0.42;
      pose.rightArmX = swing * 0.42;
      pose.rootY = Math.abs(Math.sin(phase * 2)) * (animation === 'run' ? 0.045 : 0.022);
      pose.torsoX = animation === 'run' ? -0.13 : -0.04;
    } else if (animation === 'jump') {
      pose.rootY = Math.abs(Math.sin(t * Math.PI * 1.4)) * 0.28;
      pose.leftLegX = -0.45; pose.rightLegX = -0.45;
      pose.leftKneeX = 0.65; pose.rightKneeX = 0.65;
      pose.leftArmX = -0.85; pose.rightArmX = -0.85;
    } else if (animation === 'sit') {
      pose.rootY = -0.27;
      pose.leftLegX = -1.02; pose.rightLegX = -1.02;
      pose.leftKneeX = 1.12; pose.rightKneeX = 1.12;
      pose.torsoX = -0.08;
      pose.leftArmX = -0.2; pose.rightArmX = -0.2;
    } else if (animation === 'lie') {
      pose.bodyX = -Math.PI / 2;
      pose.rootY = 0.16;
      pose.leftArmX = 0.1; pose.rightArmX = 0.1;
    } else if (animation === 'wave') {
      pose.rightArmX = -1.25;
      pose.rightArmZ = -0.24;
      pose.rightForearmX = -0.55 + Math.sin(t * 8) * 0.28;
      pose.leftArmX = -0.05;
    } else if (animation === 'carry') {
      pose.leftArmX = -1.1; pose.rightArmX = -1.1;
      pose.leftForearmX = -0.9; pose.rightForearmX = -0.9;
    } else if (animation === 'lead') {
      pose.rightArmX = -1.28;
      pose.rightForearmX = -0.3;
      pose.leftArmX = -0.12;
      pose.torsoX = -0.04;
    } else if (animation === 'hug') {
      pose.leftArmX = -0.95; pose.rightArmX = -0.95;
      pose.leftArmZ = 0.85; pose.rightArmZ = -0.85;
      pose.leftForearmX = -0.8; pose.rightForearmX = -0.8;
      pose.torsoX = -0.08;
    } else if (animation === 'blow') {
      pose.torsoX = -0.24; pose.headX = -0.2;
      pose.leftArmX = -0.38; pose.rightArmX = -0.38;
      pose.leftForearmX = -0.25; pose.rightForearmX = -0.25;
    } else if (animation === 'punch') {
      const pulse = Math.max(0, Math.sin(t * Math.PI * 1.5));
      pose.rightArmX = -pulse * 1.35;
      pose.rightArmZ = -0.12;
      pose.rightForearmX = -pulse * 0.22;
      pose.torsoX = pulse * -0.08;
    }

    const blend = 1 - Math.exp(-Math.max(0, delta) * 13);
    body.position.y += (pose.rootY - body.position.y) * blend;
    body.rotation.x += (pose.bodyX - body.rotation.x) * blend;
    applyRotation(bones.torso, pose.torsoX, 0, 0, blend);
    applyRotation(bones.head, pose.headX, 0, 0, blend);
    applyRotation(bones.leftArm, pose.leftArmX, 0, pose.leftArmZ, blend);
    applyRotation(bones.rightArm, pose.rightArmX, 0, pose.rightArmZ, blend);
    applyRotation(bones.leftForearm, pose.leftForearmX, 0, 0, blend);
    applyRotation(bones.rightForearm, pose.rightForearmX, 0, 0, blend);
    applyRotation(bones.leftLeg, pose.leftLegX, 0, 0, blend);
    applyRotation(bones.rightLeg, pose.rightLegX, 0, 0, blend);
    applyRotation(bones.leftKnee, pose.leftKneeX, 0, 0, blend);
    applyRotation(bones.rightKnee, pose.rightKneeX, 0, 0, blend);
  }

  function dispose() {
    root.traverse((object) => {
      if (object.isMesh) object.geometry = null;
    });
    if (photoTexture) photoTexture.dispose();
    Object.values(materials).forEach((material) => material.dispose());
  }

  return {
    root, body, head, bones, materials, play, update, setPhoto, dispose,
    get animation() { return animation; },
    get heightScale() { return heightScale; }
  };
}

function toon(THREE, color) {
  return new THREE.MeshToonMaterial({ color });
}

function applyRotation(object, x, y, z, blend) {
  object.rotation.x += (x - object.rotation.x) * blend;
  object.rotation.y += (y - object.rotation.y) * blend;
  object.rotation.z += (z - object.rotation.z) * blend;
}

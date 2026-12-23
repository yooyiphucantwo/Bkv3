import { createCharacterRig } from './CharacterRig.js';
import { CharacterStorage } from './CharacterStorage.js';
import { CharacterUI } from './CharacterUI.js';
import { updateCharacterNavigation, turnActorToward } from './CharacterNavigation.js';
import { createNameTag, createPencilTag } from './CharacterBillboards.js';

const CHARACTER_DEFAULTS = [
  { id: 'vy', name: 'Vy', heightCm: 156, role: 'player', preset: false, hairColor: 0x24212b, shirtColor: 0x8d83bd, pantsColor: 0x354052, spawn: [0, 0, 3.5] },
  { id: 'ansel', name: 'Ansel', heightCm: 170, role: 'npc', preset: true, hairColor: 0x171923, shirtColor: 0x53647e, pantsColor: 0x252f40, spawn: [4.55, 0, -1.6] },
  { id: 'guest1', name: 'Bạn 1', heightCm: 164, role: 'guest', preset: false, hairColor: 0x49352c, shirtColor: 0x6c9f9c, pantsColor: 0x3c4654, spawn: [-4.55, 0, -1.6] },
  { id: 'guest2', name: 'Bạn 2', heightCm: 168, role: 'guest', preset: false, hairColor: 0x302630, shirtColor: 0xc28d9e, pantsColor: 0x454052, spawn: [0, 0, 10.8] }
];

export async function install(context) {
  const { THREE, scene, interactions, player, ui, updateSystems } = context;
  const geometries = {
    sphere: new THREE.SphereGeometry(1, 14, 12),
    box: new THREE.BoxGeometry(1, 1, 1),
    cylinder: new THREE.CylinderGeometry(0.5, 0.5, 1, 10),
    face: new THREE.PlaneGeometry(1, 1)
  };
  const storage = new CharacterStorage();
  let savedRecords = [];
  try {
    savedRecords = await storage.loadAll();
  } catch (error) {
    ui.showToast('Kho ảnh nhân vật chưa sẵn sàng. Có thể vẫn chơi không cần lưu ảnh.');
  }
  const savedById = new Map(savedRecords.map((record) => [record.id, record]));
  const actors = [];
  const interactionRemovers = [];
  const doorById = new Map((context.navigationDoors || []).map((door) => [door.id, door]));

  for (const preset of CHARACTER_DEFAULTS) {
    const data = { ...preset, ...(savedById.get(preset.id) || {}) };
    const rig = createCharacterRig(THREE, data, geometries);
    const spawn = data.role === 'player' ? player.position : { x: data.spawn[0], y: data.spawn[1], z: data.spawn[2] };
    rig.root.position.set(spawn.x, spawn.y, spawn.z);
    scene.add(rig.root);
    const actor = {
      data, rig, following: false, route: [], waypointIndex: 0,
      targetNode: null, repathTimer: 0, previewLock: 0, tag: null, pencil: null,
      previewDisplay: false, previewState: null
    };
    if (data.role === 'player') rig.head.visible = false;
    actor.tag = createNameTag(THREE, rig.root, data.name);
    if (data.id !== 'ansel' && data.role !== 'player') {
      actor.pencil = createPencilTag(THREE, rig.root);
      interactionRemovers.push(interactions.register({
        object: actor.pencil,
        label: 'Chỉnh sửa nhân vật',
        maxDistance: 5,
        onInteract: () => characterUI.openFromTag(actor)
      }));
    }
    if (data.faceBlob instanceof Blob) {
      try { await rig.setPhoto(data.faceBlob); }
      catch { ui.showToast(`Không thể đọc ảnh khuôn mặt của ${data.name}.`); }
    }
    actors.push(actor);
  }

  let previewActor = null;
  const setPreviewActor = (nextActor) => {
    if (previewActor === nextActor) return;
    if (previewActor) {
      const previous = previewActor;
      const state = previous.previewState;
      if (state) {
        previous.rig.root.position.set(state.x, state.y, state.z);
        previous.rig.root.rotation.y = state.rotationY;
        previous.rig.head.visible = state.headVisible;
      }
      previous.previewDisplay = false;
      previous.previewState = null;
    }
    previewActor = nextActor || null;
    if (!previewActor) return;
    const actor = previewActor;
    const root = actor.rig.root;
    actor.previewState = {
      x: root.position.x, y: root.position.y, z: root.position.z,
      rotationY: root.rotation.y,
      headVisible: actor.rig.head.visible
    };
    const yaw = player.yaw;
    const forwardX = -Math.sin(yaw);
    const forwardZ = -Math.cos(yaw);
    const rightX = Math.cos(yaw);
    const rightZ = -Math.sin(yaw);
    root.position.set(
      player.position.x + forwardX * 2.55 - rightX * 0.62,
      player.position.y,
      player.position.z + forwardZ * 2.55 - rightZ * 0.62
    );
    root.rotation.y = yaw;
    actor.rig.head.visible = true;
    actor.previewDisplay = true;
    actor.previewLock = 0;
  };

  const ansel = actors.find((actor) => actor.data.id === 'ansel');
  const characterUI = new CharacterUI({
    actors,
    onSelect: (actor) => { if (actor) actor.previewLock = 0; },
    onPreview: setPreviewActor,
    onAnimation: (actor, animation) => {
      if (!actor) return;
      actor.previewLock = 0;
      actor.rig.play(animation);
    },
    onFollow: (enabled) => {
      ansel.following = enabled;
      ansel.route = [];
      ansel.targetNode = null;
      ansel.rig.play(enabled ? 'walk' : 'idle');
    },
    onSave: saveActor,
    onEdit: () => {}
  });

  async function saveActor(actor, changes) {
    const record = { ...actor.data, name: changes.name, heightCm: changes.heightCm, faceBlob: changes.faceBlob };
    if (changes.faceBlob && !(changes.faceBlob instanceof Blob)) throw new Error('Tệp ảnh không hợp lệ.');
    await storage.save(record);
    actor.data = record;
    actor.rig.root.scale.setScalar(clamp(record.heightCm / 168, 0.72, 1.3));
    actor.tag.update(record.name);
    if (actor.pencil) {
      actor.pencil.userData.label = `Chỉnh sửa ${record.name}`;
    }
    if (record.faceBlob) await actor.rig.setPhoto(record.faceBlob);
    ui.showToast(`Đã cập nhật nhân vật ${record.name}.`);
  }

  const update = (delta, active) => {
    const dt = Math.min(Math.max(delta, 0), 0.05);
    const target = player.position;
    for (const actor of actors) {
      if (actor.previewDisplay) {
        actor.rig.update(dt);
        continue;
      }
      if (actor.data.role === 'player') {
        actor.rig.root.position.set(player.position.x, player.position.y, player.position.z);
        actor.rig.root.rotation.y = player.yaw;
        const moving = Math.hypot(player.velocity.x, player.velocity.z);
        if (actor.previewLock > 0) actor.previewLock = Math.max(0, actor.previewLock - dt);
        else if (player.punchTime > 0) actor.rig.play('punch');
        else if (!player.grounded) actor.rig.play('jump');
        else if (moving > 0.12) actor.rig.play(moving > 4.5 ? 'run' : 'walk');
        else if (actor.rig.animation === 'walk' || actor.rig.animation === 'run' || actor.rig.animation === 'jump' || actor.rig.animation === 'punch') actor.rig.play('idle');
      } else {
        if (actor.following && active && actor.previewLock <= 0) updateCharacterNavigation(actor, target, dt, doorById);
        if (actor.previewLock > 0) actor.previewLock = Math.max(0, actor.previewLock - dt);
        turnActorToward(actor, target, dt);
        if ((!actor.following || !active) && actor.previewLock <= 0 && actor.rig.animation !== 'idle') actor.rig.play('idle');
      }
      actor.rig.update(dt);
    }
  };
  updateSystems?.push(update);

  return () => {
    if (updateSystems) {
      const index = updateSystems.indexOf(update);
      if (index >= 0) updateSystems.splice(index, 1);
    }
    characterUI.dispose();
    interactionRemovers.forEach((remove) => remove());
    for (const actor of actors) {
      scene.remove(actor.rig.root);
      actor.tag.dispose();
      actor.pencil?.userData.dispose?.();
      actor.rig.dispose();
    }
    Object.values(geometries).forEach((geometry) => geometry.dispose());
  };
}


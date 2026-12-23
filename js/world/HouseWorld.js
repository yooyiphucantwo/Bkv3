import { createHouseMaterials, addBox, addCylinder, buildLivingRoom, buildKitchen, buildBedroom, buildBathroom } from './HouseFurnishings.js';

const HOUSE = { half: 7, wallHeight: 2.9, thickness: 0.2 };

export function install(context) {
  const { THREE, scene, physics, interactions, ui, player } = context;
  const { materials: m, gradient, fabric } = createHouseMaterials(THREE);
  const objects = [];
  const removers = [];
  const extraMaterials = [];
  const doorRecords = [];
  const box = (material, center, size, collide = false) => {
    const item = addBox({ THREE, scene, physics, material, center, size, collide });
    objects.push(item.mesh);
    if (item.dispose) removers.push(item.dispose);
    return item.mesh;
  };
  const cyl = (material, center, rt, rb, h, segments = 12) => {
    const mesh = addCylinder({ THREE, scene, material, center, radiusTop: rt, radiusBottom: rb, height: h, segments });
    objects.push(mesh); return mesh;
  };
  const floor = (x, z, w, d, material) => box(material, { x, y: -0.12, z }, { x: w, y: 0.24, z: d });
  const wall = (x, z, w, d, material = m.wall) => {
    box(material, { x, y: HOUSE.wallHeight / 2, z }, { x: w, y: HOUSE.wallHeight, z: d }, true);
    box(m.trim, { x, y: 0.08, z }, { x: w + 0.02, y: 0.16, z: d + 0.02 });
    box(m.cream, { x, y: HOUSE.wallHeight - 0.08, z }, { x: w + 0.04, y: 0.12, z: d + 0.04 });
  };
  const register = (object, label, callback, distance = 3.8) => removers.push(interactions.register({ object, label, maxDistance: distance, onInteract: callback }));
  const makeDoor = ({ id, x, z, axis = 'x', width = 1.15, height = 2.18, open = false, label = 'Mở/đóng cửa' }) => {
    const pivot = new THREE.Group();
    pivot.position.set(axis === 'x' ? x - width / 2 : x, 0, axis === 'x' ? z : z - width / 2);
    scene.add(pivot); objects.push(pivot);
    const panel = new THREE.Mesh(new THREE.BoxGeometry(axis === 'x' ? width : 0.12, height, axis === 'x' ? 0.12 : width), m.wood);
    panel.position.set(axis === 'x' ? width / 2 : 0, height / 2, axis === 'x' ? 0 : width / 2);
    pivot.add(panel);
    let isOpen = Boolean(open);
    let removeCollider = isOpen ? () => {} : physics.addBox(
      { x, y: height / 2, z },
      { x: axis === 'x' ? width : 0.14, y: height, z: axis === 'x' ? 0.14 : width }
    );
    if (isOpen) pivot.rotation.y = -Math.PI / 2;
    const setOpen = (next, notify = false) => {
      if (Boolean(next) === isOpen) return;
      isOpen = Boolean(next);
      pivot.rotation.y = isOpen ? -Math.PI / 2 : 0;
      if (isOpen) { removeCollider(); removeCollider = () => {}; }
      else removeCollider = physics.addBox({ x, y: height / 2, z }, { x: axis === 'x' ? width : 0.14, y: height, z: axis === 'x' ? 0.14 : width });
      if (notify) ui.showToast(isOpen ? 'Cửa đã mở.' : 'Cửa đã đóng.');
    };
    removers.push(() => removeCollider());
    const frameSize = axis === 'x'
      ? [{ x: x - width / 2 - 0.07, y: height / 2, z, sx: 0.14, sy: height + 0.16, sz: 0.2 }, { x: x + width / 2 + 0.07, y: height / 2, z, sx: 0.14, sy: height + 0.16, sz: 0.2 }, { x, y: height + 0.08, z, sx: width + 0.28, sy: 0.16, sz: 0.2 }]
      : [{ x, y: height / 2, z: z - width / 2 - 0.07, sx: 0.2, sy: height + 0.16, sz: 0.14 }, { x, y: height / 2, z: z + width / 2 + 0.07, sx: 0.2, sy: height + 0.16, sz: 0.14 }, { x, y: height + 0.08, z, sx: 0.2, sy: 0.16, sz: width + 0.28 }];
    for (const f of frameSize) box(m.trim, { x: f.x, y: f.y, z: f.z }, { x: f.sx, y: f.sy, z: f.sz });
    const handle = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), m.metal);
    handle.position.set(axis === 'x' ? width * 0.82 : 0.1, 1.05, axis === 'x' ? 0.1 : width * 0.82);
    pivot.add(handle);
    register(pivot, label, () => setOpen(!isOpen, true));
    doorRecords.push({
      id, label, position: { x, z },
      get isOpen() { return isOpen; },
      open: () => setOpen(true),
      close: () => setOpen(false)
    });
    return pivot;
  };
  const wallXOpening = (x1, x2, z, centre, width, material) => {
    wall((x1 + centre - width / 2) / 2, z, centre - width / 2 - x1, HOUSE.thickness, material);
    wall((centre + width / 2 + x2) / 2, z, x2 - centre - width / 2, HOUSE.thickness, material);
  };
  const wallZOpening = (x, z1, z2, centre, width, material) => {
    wall(x, (z1 + centre - width / 2) / 2, HOUSE.thickness, centre - width / 2 - z1, material);
    wall(x, (centre + width / 2 + z2) / 2, HOUSE.thickness, z2 - centre - width / 2, material);
  };
  const wallXMultiOpenings = (x1, x2, z, centres, width, material) => {
    const sorted = [...centres].sort((a, b) => a - b);
    let start = x1;
    for (const centre of sorted) {
      const end = centre - width / 2;
      if (end > start) wall((start + end) / 2, z, end - start, HOUSE.thickness, material);
      start = centre + width / 2;
    }
    if (start < x2) wall((start + x2) / 2, z, x2 - start, HOUSE.thickness, material);
  };
  const wallZWindow = (x, centre, width = 1.55) => {
    const start = centre - width / 2;
    const end = centre + width / 2;
    wall(x, (-7 + start) / 2, HOUSE.thickness, start + 7);
    wall(x, (end + 7) / 2, HOUSE.thickness, 7 - end);
    box(m.wall, { x, y: 0.58, z: centre }, { x: HOUSE.thickness, y: 1.16, z: width });
    box(m.wall, { x, y: 2.55, z: centre }, { x: HOUSE.thickness, y: 0.7, z: width });
  };
  const createLamp = (x, z, label, switchX, switchZ, realLight = true) => {
    const group = new THREE.Group(); group.position.set(x, 2.68, z); scene.add(group); objects.push(group);
    const mount = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 0.12, 12), m.metal); mount.position.y = 0.08; group.add(mount);
    const shadeMaterial = new THREE.MeshBasicMaterial({ color: 0xffd99a });
    extraMaterials.push(shadeMaterial);
    const shade = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 8), shadeMaterial); shade.position.y = -0.12; group.add(shade);
    const light = realLight ? new THREE.PointLight(0xffd7a0, 1.15, 8, 2) : null;
    if (light) { light.position.set(x, 2.48, z); scene.add(light); objects.push(light); }
    let on = true;
    const switchGroup = new THREE.Group(); switchGroup.position.set(switchX, 1.25, switchZ);
    switchGroup.rotation.y = switchX < 0 ? Math.PI / 2 : -Math.PI / 2;
    scene.add(switchGroup); objects.push(switchGroup);
    const plate = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.28, 0.055), m.cream); switchGroup.add(plate);
    const button = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.12, 0.035), m.metal); button.position.z = 0.04; switchGroup.add(button);
    register(switchGroup, `Công tắc: ${label}`, () => {
      on = !on; if (light) light.visible = on; shadeMaterial.color.setHex(on ? 0xffd99a : 0x56514b);
      shadeMaterial.emissive?.setHex?.(0x000000); button.position.y = on ? 0.035 : -0.035;
      ui.showToast(on ? `Đã bật đèn ${label}.` : `Đã tắt đèn ${label}.`);
    }, 3.2);
  };
  const makeWindow = (x, z, axis, label) => {
    const width = 1.45, height = 0.95, sill = 1.28;
    const frame = new THREE.Group(); frame.position.set(x, sill + height / 2, z); scene.add(frame); objects.push(frame);
    const horizontal = axis === 'x';
    const w = horizontal ? width : 0.08, d = horizontal ? 0.08 : width;
    const pane = new THREE.Mesh(new THREE.BoxGeometry(w, height, d), m.glass); frame.add(pane);
    const frameMat = m.trim;
    const bar = new THREE.Mesh(new THREE.BoxGeometry(horizontal ? width + 0.14 : 0.13, 0.08, horizontal ? 0.13 : width + 0.14), frameMat);
    bar.position.y = height / 2; frame.add(bar);
    const lower = bar.clone(); lower.position.y = -height / 2; frame.add(lower);
    const mid = new THREE.Mesh(new THREE.BoxGeometry(horizontal ? 0.06 : 0.1, height, horizontal ? 0.1 : 0.06), frameMat); frame.add(mid);
    let opened = false;
    register(frame, `Mở/đóng cửa sổ: ${label}`, () => {
      opened = !opened; frame.rotation.y = opened ? (axis === 'x' ? -0.72 : 0.72) : 0;
      ui.showToast(opened ? 'Cửa sổ đã mở.' : 'Cửa sổ đã đóng.');
    });
  };
  const createFan = (x, z) => {
    const rotor = new THREE.Group(); rotor.position.set(x, 2.48, z); scene.add(rotor); objects.push(rotor);
    cyl(m.metal, { x, y: 2.76, z }, 0.11, 0.11, 0.32);
    const hub = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), m.cream); rotor.add(hub);
    for (let i = 0; i < 4; i++) {
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.045, 1.05), m.wood);
      blade.position.z = 0.56; blade.rotation.y = i * Math.PI / 2; rotor.add(blade);
    }
    hub.onBeforeRender = () => { rotor.rotation.y += 0.012; };
  };
  const createAc = (x, z, flip = false) => {
    box(m.cream, { x, y: 2.25, z }, { x: 1.25, y: 0.42, z: 0.34 });
    box(m.metal, { x, y: 2.12, z: z + (flip ? -0.19 : 0.19) }, { x: 1.02, y: 0.045, z: 0.035 });
    for (let i = 0; i < 5; i++) box(m.metal, { x: x - 0.4 + i * 0.2, y: 2.09, z: z + (flip ? -0.21 : 0.21) }, { x: 0.025, y: 0.035, z: 0.025 });
  };

  scene.background = new THREE.Color(0x101c32);
  scene.fog = new THREE.Fog(0x101c32, 28, 58);
  const ambient = new THREE.HemisphereLight(0xb9d3ff, 0x252c35, 0.55); scene.add(ambient); objects.push(ambient);
  const moonFill = new THREE.DirectionalLight(0x91a9d0, 0.32); moonFill.position.set(-7, 12, -9); scene.add(moonFill); objects.push(moonFill);

  floor(0, 0, 52, 52, m.green);
  // Exterior pathway, porch and perimeter garden.
  floor(0, 8.4, 2.9, 3.2, m.tile);
  for (let i = 0; i < 5; i++) floor(0, 10.2 + i * 1.3, 1.7, 0.72, m.tileLight);
  for (const x of [-8.2, -7.4, 7.4, 8.2]) {
    cyl(m.trim, { x, y: 0.8, z: 7.2 }, 0.11, 0.11, 1.6);
    const bush = new THREE.Mesh(new THREE.SphereGeometry(0.72, 10, 8), m.leaf); bush.position.set(x, 0.55, 8.2); scene.add(bush); objects.push(bush);
  }
  // House floors by room; soft visual changes define each space.
  floor(-3.55, 3.5, 6.9, 6.9, m.wood); floor(3.55, 3.5, 6.9, 6.9, m.tileLight);
  floor(-4.55, -3.5, 4.9, 6.9, m.wood); floor(4.55, -3.5, 4.9, 6.9, m.wood);
  floor(0, -1.75, 3.9, 3.2, m.tile); floor(0, -5.25, 3.9, 3.2, m.tileLight);
  // Room ceilings and a low-poly pitched roof keep the interior enclosed at night.
  for (const [x, z, w, d] of [[-3.5, 3.5, 7, 7], [3.5, 3.5, 7, 7], [-4.55, -3.5, 4.9, 7], [4.55, -3.5, 4.9, 7], [0, -1.75, 4.0, 3.5], [0, -5.25, 4.0, 3.5]]) {
    box(m.white, { x, y: 2.98, z }, { x: w, y: 0.12, z: d });
  }
  // Exterior walls with a front and rear door opening.
  wallXOpening(-7, 7, 7, 0, 1.25, m.wall);
  wallXOpening(-7, 7, -7, 0, 1.25, m.wall);
  wallZWindow(-7, 3.0); wallZWindow(-7, -4.5);
  wallZWindow(7, 3.0); wallZWindow(7, -4.5);
  // Interior partitions with three separate door apertures.
  wallXMultiOpenings(-7, 7, 0, [-4.45, 0, 4.45], 1.25, m.wallBlue);
  wallZOpening(-2.1, -7, 0, -3.6, 0, m.wallBlue);
  wallZOpening(2.1, -7, 0, -3.6, 0, m.wallBlue);
  wallXOpening(-2.1, 2.1, -3.6, 0, 1.15, m.wallBlue);
  wallZOpening(0, 0, 7, 3.5, 1.25, m.wallBlue);
  // Pitched roof panels: the ridge runs along the house's long axis.
  const roofLeft = new THREE.Mesh(new THREE.BoxGeometry(7.7, 0.24, 14.8), m.red);
  roofLeft.position.set(-3.7, 4.0, 0); roofLeft.rotation.z = 0.197; scene.add(roofLeft); objects.push(roofLeft);
  const roofRight = roofLeft.clone(); roofRight.position.x = 3.7; roofRight.rotation.z = -0.197; scene.add(roofRight); objects.push(roofRight);
  box(m.darkWood, { x: 0, y: 4.67, z: 0 }, { x: 0.22, y: 0.22, z: 14.9 });
  const gableMaterial = new THREE.MeshToonMaterial({ color: 0xe4dfd7, gradientMap: gradient, side: THREE.DoubleSide });
  extraMaterials.push(gableMaterial);
  for (const z of [-7.02, 7.02]) {
    const geometry = new THREE.BufferGeometry();
    const vertices = z > 0
      ? [-7, 2.9, z, 7, 2.9, z, 0, 4.7, z]
      : [7, 2.9, z, -7, 2.9, z, 0, 4.7, z];
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
    geometry.computeVertexNormals();
    const gable = new THREE.Mesh(geometry, gableMaterial); scene.add(gable); objects.push(gable);
  }
  // Door sets: the main passage is initially open for the spawn point.
  makeDoor({ id: 'front', x: 0, z: 7, axis: 'x', width: 1.25, label: 'Cửa chính' });
  makeDoor({ id: 'back', x: 0, z: -7, axis: 'x', width: 1.25, label: 'Cửa sau' });
  makeDoor({ id: 'bedroom1', x: -4.45, z: 0, axis: 'x', width: 1.25, label: 'Cửa phòng ngủ 1' });
  makeDoor({ id: 'bedroom2', x: 4.45, z: 0, axis: 'x', width: 1.25, label: 'Cửa phòng ngủ 2' });
  makeDoor({ id: 'toilet', x: 0, z: 0, axis: 'x', width: 1.25, label: 'Cửa khu vệ sinh' });
  makeDoor({ id: 'bathroom', x: 0, z: -3.6, axis: 'x', width: 1.15, label: 'Cửa phòng tắm' });
  makeDoor({ id: 'living-kitchen', x: 0, z: 3.5, axis: 'z', width: 1.25, open: true, label: 'Cửa giữa phòng khách và bếp' });

  const api = { box: (mat, center, size, collide = false) => box(mat, center, size, collide), cyl, m };
  buildLivingRoom(api); buildKitchen(api); buildBedroom(api, -1); buildBedroom(api, 1);
  buildBathroom(api, true); buildBathroom(api, false);
  // Visible wall trim and window sets.
  for (const [x, z, axis, name] of [
    [-7, 3.0, 'z', 'phòng khách'], [7, 3.0, 'z', 'bếp'], [-7, -4.5, 'z', 'phòng ngủ 1'], [7, -4.5, 'z', 'phòng ngủ 2']
  ]) makeWindow(x, z, axis, name);
  // Ceiling fans, air conditioners and independently switchable lamps.
  for (const [x, z] of [[-4.2, 3.1], [4.2, 3.0], [-4.5, -3.8], [4.5, -3.8]]) createFan(x, z);
  createAc(-6.72, 1.2); createAc(6.72, 1.2, true); createAc(-6.72, -5.1); createAc(6.72, -5.1, true);
  createLamp(-4.2, 2.5, 'phòng khách', -6.86, 2.5, true);
  createLamp(4.2, 2.5, 'nhà bếp', 6.86, 2.5, true);
  createLamp(-4.5, -3.8, 'phòng ngủ 1', -6.86, -3.8, true);
  createLamp(4.5, -3.8, 'phòng ngủ 2', 6.86, -3.8, true);
  createLamp(0, -5.0, 'phòng tắm', 1.93, -5.0, false);
  createLamp(0, -1.65, 'nhà vệ sinh', 1.93, -1.65, false);

  // Shed: visibly furnished exterior storage, but story-locked for BUILD 2.
  const shed = new THREE.Group(); shed.position.set(0, 0, -12.1); scene.add(shed); objects.push(shed);
  const shedBody = new THREE.Mesh(new THREE.BoxGeometry(4.0, 2.5, 3.0), m.trim); shedBody.position.y = 1.25; shed.add(shedBody);
  const shedFront = new THREE.Mesh(new THREE.BoxGeometry(1.15, 2.05, 0.12), m.darkWood); shedFront.position.set(0, 1.02, 1.56); shed.add(shedFront);
  const shedRoof = new THREE.Mesh(new THREE.ConeGeometry(2.7, 1.3, 4), m.red); shedRoof.position.y = 3.1; shedRoof.rotation.y = Math.PI / 4; shed.add(shedRoof);
  for (const x of [-1.25, 1.25]) { const post = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.5, 0.16), m.cream); post.position.set(x, 1.25, 1.58); shed.add(post); }
  const shedCollider = physics.addBox({ x: 0, y: 1.25, z: -12.1 }, { x: 4, y: 2.5, z: 3 }); removers.push(shedCollider);
  register(shedFront, 'Nhà kho (đang khóa)', () => ui.showToast('Nhà kho đang khóa. Chưa đến lúc mở đâu!'), 4.5);
  // Neighbouring houses beyond the soft play radius.
  const neighbour = (x, z, wallColor) => {
    const bodyMat = new THREE.MeshToonMaterial({ color: wallColor, gradientMap: gradient }); extraMaterials.push(bodyMat);
    const body = new THREE.Mesh(new THREE.BoxGeometry(7, 4.2, 6), bodyMat); body.position.set(x, 2.1, z); scene.add(body); objects.push(body);
    const roofMat = new THREE.MeshToonMaterial({ color: 0x55505c, gradientMap: gradient }); extraMaterials.push(roofMat);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(5.1, 2.5, 4), roofMat); roof.position.set(x, 5.4, z); roof.rotation.y = Math.PI / 4; scene.add(roof); objects.push(roof);
    for (const dx of [-1.9, 1.9]) { const win = new THREE.Mesh(new THREE.BoxGeometry(1.0, 1.1, 0.07), m.glass); win.position.set(x + dx, 2.5, z + 3.05); scene.add(win); objects.push(win); }
  };
  neighbour(-22, 1, 0xc9bba9); neighbour(22, -2, 0xb4c6ce); neighbour(1, -24, 0xd5c1ad);
  // Garden details: low-poly trees, flower beds and fence posts.
  for (const [x, z] of [[-10, -10], [10, -9], [-11, 12], [11, 12], [-14, 2], [14, 2]]) {
    cyl(m.trim, { x, y: 1.0, z }, 0.28, 0.38, 2.0, 8);
    const crown = new THREE.Mesh(new THREE.IcosahedronGeometry(1.45, 1), m.leaf); crown.position.set(x, 2.8, z); scene.add(crown); objects.push(crown);
    const crown2 = new THREE.Mesh(new THREE.IcosahedronGeometry(0.95, 1), m.green); crown2.position.set(x + 0.8, 2.5, z + 0.35); scene.add(crown2); objects.push(crown2);
  }
  for (let i = -9; i <= 9; i += 1.5) {
    for (const z of [-9, 9]) { const post = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.85, 0.12), m.trim); post.position.set(i, 0.42, z); scene.add(post); objects.push(post); }
  }

  context.navigationDoors = doorRecords;

  // Soft radial boundary: movement slows near 18.5 m and is gently held to 20 m.
  const originalUpdate = player.update.bind(player);
  let boundaryNotified = false;
  player.update = (delta, input, active) => {
    const radiusBefore = Math.hypot(player.position.x, player.position.z);
    const originalGetMove = input.getMove;
    if (active && radiusBefore > 18.4) {
      const factor = Math.max(0.12, Math.min(1, (20 - radiusBefore) / 1.6));
      input.getMove = () => { const move = originalGetMove.call(input); return { x: move.x * factor, forward: move.forward * factor }; };
    }
    try { originalUpdate(delta, input, active); }
    finally { input.getMove = originalGetMove; }
    if (!active) return;
    const radius = Math.hypot(player.position.x, player.position.z);
    if (radius > 19.5 && !boundaryNotified) { ui.showToast('Đường đi quanh nhà đã đến giới hạn.'); boundaryNotified = true; }
    if (radius < 18) boundaryNotified = false;
    if (radius > 20) {
      const scale = 20 / radius;
      player.position.x *= scale; player.position.z *= scale; player.syncCamera();
    }
  };

  return () => {
    context.navigationDoors = [];
    player.update = originalUpdate;
    for (const remove of removers.reverse()) remove();
    for (const object of objects) { scene.remove(object); object.traverse?.(child => { if (child.geometry) child.geometry.dispose(); }); }
    gradient.dispose(); fabric.dispose();
    for (const material of extraMaterials) material.dispose();
    for (const material of Object.values(m)) material.dispose?.();
    scene.background = null; scene.fog = null;
  };
}

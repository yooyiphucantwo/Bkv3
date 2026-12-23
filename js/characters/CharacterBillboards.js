export function createNameTag(THREE, parent, name) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 112;
  const context = canvas.getContext('2d');
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const material = new THREE.SpriteMaterial({ map: texture, transparent: true, depthTest: false, depthWrite: false });
  const sprite = new THREE.Sprite(material);
  sprite.position.set(0, 2.05, 0);
  sprite.scale.set(1.28, 0.28, 1);
  sprite.renderOrder = 1000;
  parent.add(sprite);
  const update = (text) => {
    context.clearRect(0, 0, canvas.width, canvas.height);
    context.fillStyle = 'rgba(10,18,34,.82)';
    roundRect(context, 8, 10, 496, 92, 30);
    context.fill();
    context.strokeStyle = 'rgba(190,220,255,.65)';
    context.lineWidth = 4;
    context.stroke();
    context.fillStyle = '#ffffff';
    context.font = 'bold 48px system-ui, sans-serif';
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.fillText(text.slice(0, 22), 256, 57);
    texture.needsUpdate = true;
  };
  update(name);
  return { sprite, update, dispose: () => { parent.remove(sprite); texture.dispose(); material.dispose(); } };
}

export function createPencilTag(THREE, parent) {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const context = canvas.getContext('2d');
  context.fillStyle = 'rgba(105,145,205,.96)';
  roundRect(context, 5, 5, 118, 118, 28);
  context.fill();
  context.fillStyle = '#ffffff';
  context.font = 'bold 82px system-ui, sans-serif';
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillText('✎', 64, 66);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const material = new THREE.SpriteMaterial({ map: texture, transparent: true, depthTest: false, depthWrite: false });
  const sprite = new THREE.Sprite(material);
  sprite.position.set(0.82, 2.05, 0.01);
  sprite.scale.set(0.24, 0.24, 1);
  sprite.renderOrder = 1001;
  parent.add(sprite);
  sprite.userData.dispose = () => { parent.remove(sprite); texture.dispose(); material.dispose(); };
  return sprite;
}

function roundRect(context, x, y, width, height, radius) {
  const r = Math.min(radius, width / 2, height / 2);
  context.beginPath();
  context.moveTo(x + r, y);
  context.arcTo(x + width, y, x + width, y + height, r);
  context.arcTo(x + width, y + height, x, y + height, r);
  context.arcTo(x, y + height, x, y, r);
  context.arcTo(x, y, x + width, y, r);
  context.closePath();
}

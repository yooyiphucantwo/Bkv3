export class PhysicsWorld {
  constructor({ gravity = -18, radius = 0.32, height = 1.7, floorY = 0 } = {}) {
    this.gravity = gravity;
    this.radius = radius;
    this.height = height;
    this.floorY = floorY;
    this.colliders = [];
  }

  addBox(center, size) {
    const half = { x: size.x / 2, y: size.y / 2, z: size.z / 2 };
    const box = {
      minX: center.x - half.x, maxX: center.x + half.x,
      minY: center.y - half.y, maxY: center.y + half.y,
      minZ: center.z - half.z, maxZ: center.z + half.z
    };
    this.colliders.push(box);
    return () => {
      const index = this.colliders.indexOf(box);
      if (index >= 0) this.colliders.splice(index, 1);
    };
  }

  step(position, velocity, delta) {
    const previousFeet = position.y;
    position.x += velocity.x * delta;
    this.resolveHorizontal(position, 'x', previousFeet);
    position.z += velocity.z * delta;
    this.resolveHorizontal(position, 'z', previousFeet);

    velocity.y += this.gravity * delta;
    position.y += velocity.y * delta;
    let grounded = false;

    if (position.y <= this.floorY) {
      position.y = this.floorY;
      velocity.y = 0;
      grounded = true;
    }

    for (const box of this.colliders) {
      if (!this.overlapsFootprint(position, box)) continue;
      const nextHead = position.y + this.height;
      const previousHead = previousFeet + this.height;
      if (velocity.y <= 0 && previousFeet >= box.maxY && position.y < box.maxY) {
        position.y = box.maxY;
        velocity.y = 0;
        grounded = true;
      } else if (velocity.y > 0 && previousHead <= box.minY && nextHead > box.minY) {
        position.y = box.minY - this.height;
        velocity.y = 0;
      }
    }

    return grounded;
  }

  resolveHorizontal(position, axis, feetY) {
    const headY = feetY + this.height;
    for (const box of this.colliders) {
      if (headY <= box.minY || feetY >= box.maxY) continue;
      if (axis === 'x') {
        const overlapsZ = position.z + this.radius > box.minZ && position.z - this.radius < box.maxZ;
        if (!overlapsZ || position.x + this.radius <= box.minX || position.x - this.radius >= box.maxX) continue;
        const previous = position.x - 0;
        position.x = previous > (box.minX + box.maxX) / 2 ? box.maxX + this.radius : box.minX - this.radius;
      } else {
        const overlapsX = position.x + this.radius > box.minX && position.x - this.radius < box.maxX;
        if (!overlapsX || position.z + this.radius <= box.minZ || position.z - this.radius >= box.maxZ) continue;
        const previous = position.z - 0;
        position.z = previous > (box.minZ + box.maxZ) / 2 ? box.maxZ + this.radius : box.minZ - this.radius;
      }
    }
  }

  overlapsFootprint(position, box) {
    return position.x + this.radius > box.minX && position.x - this.radius < box.maxX
      && position.z + this.radius > box.minZ && position.z - this.radius < box.maxZ;
  }
}

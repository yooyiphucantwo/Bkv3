const FIXED_CAMERA_ORDER = 'YXZ';

export class PlayerController {
  constructor(camera, physics, config, settings) {
    this.camera = camera;
    this.physics = physics;
    this.settings = settings;
    this.position = { x: config.spawn[0], y: config.spawn[1], z: config.spawn[2] };
    this.velocity = { x: 0, y: 0, z: 0 };
    this.eyeHeight = config.eyeHeight;
    this.walkSpeed = config.walkSpeed;
    this.runSpeed = config.runSpeed;
    this.jumpSpeed = config.jumpSpeed;
    this.grounded = true;
    this.yaw = 0;
    this.pitch = 0;
    this.punchTime = 0;
    this.camera.rotation.order = FIXED_CAMERA_ORDER;
    this.syncCamera();
  }

  update(delta, input, active) {
    if (!active) return;
    const look = input.consumeLookDelta();
    const sensitivity = this.settings.value.sensitivity;
    this.yaw -= look.x * 0.004 * sensitivity;
    this.pitch = clamp(this.pitch - look.y * 0.004 * sensitivity, -1.25, 1.25);

    const move = input.getMove();
    const speed = input.isRunning() ? this.runSpeed : this.walkSpeed;
    const cos = Math.cos(this.yaw);
    const sin = Math.sin(this.yaw);
    const directionX = move.x * cos - move.forward * sin;
    const directionZ = -move.x * sin - move.forward * cos;
    this.velocity.x = directionX * speed;
    this.velocity.z = directionZ * speed;

    if (input.consumeJump() && this.grounded) {
      this.velocity.y = this.jumpSpeed;
      this.grounded = false;
    }
    if (input.consumePunch()) this.punchTime = 0.2;
    this.grounded = this.physics.step(this.position, this.velocity, delta);
    this.punchTime = Math.max(0, this.punchTime - delta);
    this.syncCamera();
  }

  syncCamera() {
    const punchOffset = this.punchTime > 0 ? Math.sin((this.punchTime / 0.2) * Math.PI) * 0.08 : 0;
    this.camera.position.set(this.position.x + punchOffset, this.position.y + this.eyeHeight, this.position.z);
    this.camera.rotation.set(this.pitch, this.yaw, 0, FIXED_CAMERA_ORDER);
  }
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

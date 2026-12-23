export class InputController {
  constructor({ joystick, knob, lookSurface, runButton, jumpButton, punchButton }) {
    this.joystick = joystick;
    this.knob = knob;
    this.lookSurface = lookSurface;
    this.runButton = runButton;
    this.jumpButton = jumpButton;
    this.punchButton = punchButton;
    this.enabled = false;
    this.axis = { x: 0, y: 0 };
    this.lookDelta = { x: 0, y: 0 };
    this.runHeld = false;
    this.jumpQueued = false;
    this.punchQueued = false;
    this.joystickPointer = null;
    this.lookPointer = null;
    this.keys = new Set();
    this.bind();
  }

  bind() {
    this.joystick.addEventListener('pointerdown', (event) => this.startJoystick(event));
    this.joystick.addEventListener('pointermove', (event) => this.moveJoystick(event));
    this.joystick.addEventListener('pointerup', (event) => this.endJoystick(event));
    this.joystick.addEventListener('pointercancel', (event) => this.endJoystick(event));
    this.lookSurface.addEventListener('pointerdown', (event) => this.startLook(event));
    this.lookSurface.addEventListener('pointermove', (event) => this.moveLook(event));
    this.lookSurface.addEventListener('pointerup', (event) => this.endLook(event));
    this.lookSurface.addEventListener('pointercancel', (event) => this.endLook(event));

    this.runButton.addEventListener('pointerdown', (event) => {
      event.preventDefault();
      this.runHeld = true;
      this.runButton.classList.add('is-active');
      this.runButton.setPointerCapture(event.pointerId);
    });
    const stopRun = () => {
      this.runHeld = false;
      this.runButton.classList.remove('is-active');
    };
    this.runButton.addEventListener('pointerup', stopRun);
    this.runButton.addEventListener('pointercancel', stopRun);
    this.runButton.addEventListener('lostpointercapture', stopRun);

    this.jumpButton.addEventListener('pointerdown', (event) => {
      event.preventDefault();
      this.jumpQueued = true;
      this.pulse(this.jumpButton);
    });
    this.punchButton.addEventListener('pointerdown', (event) => {
      event.preventDefault();
      this.punchQueued = true;
      this.pulse(this.punchButton);
    });
    window.addEventListener('keydown', (event) => this.onKey(event, true));
    window.addEventListener('keyup', (event) => this.onKey(event, false));
    window.addEventListener('blur', () => this.reset());
  }

  setEnabled(enabled) {
    this.enabled = Boolean(enabled);
    if (!this.enabled) this.reset();
  }

  startJoystick(event) {
    if (!this.enabled || this.joystickPointer !== null) return;
    event.preventDefault();
    this.joystickPointer = event.pointerId;
    this.joystick.setPointerCapture(event.pointerId);
    this.moveJoystick(event);
  }

  moveJoystick(event) {
    if (!this.enabled || event.pointerId !== this.joystickPointer) return;
    const rect = this.joystick.getBoundingClientRect();
    const radius = Math.min(rect.width, rect.height) * 0.38;
    const dx = event.clientX - (rect.left + rect.width / 2);
    const dy = event.clientY - (rect.top + rect.height / 2);
    const length = Math.hypot(dx, dy) || 1;
    const scale = Math.min(1, radius / length);
    this.axis.x = (dx * scale) / radius;
    this.axis.y = (dy * scale) / radius;
    this.knob.style.transform = `translate(${this.axis.x * radius}px, ${this.axis.y * radius}px)`;
  }

  endJoystick(event) {
    if (event.pointerId !== this.joystickPointer) return;
    this.joystickPointer = null;
    this.axis.x = 0;
    this.axis.y = 0;
    this.knob.style.transform = 'translate(0, 0)';
  }

  startLook(event) {
    if (!this.enabled || this.lookPointer !== null) return;
    event.preventDefault();
    this.lookPointer = event.pointerId;
    this.lastLook = { x: event.clientX, y: event.clientY };
    this.lookSurface.setPointerCapture(event.pointerId);
  }

  moveLook(event) {
    if (!this.enabled || event.pointerId !== this.lookPointer) return;
    this.lookDelta.x += event.clientX - this.lastLook.x;
    this.lookDelta.y += event.clientY - this.lastLook.y;
    this.lastLook = { x: event.clientX, y: event.clientY };
  }

  endLook(event) {
    if (event.pointerId === this.lookPointer) this.lookPointer = null;
  }

  onKey(event, pressed) {
    if (['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) return;
    const key = event.key.toLowerCase();
    if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'shift', ' '].includes(key)) event.preventDefault();
    if (pressed) this.keys.add(key);
    else this.keys.delete(key);
    if (pressed && key === ' ') this.jumpQueued = true;
    if (pressed && key === 'e') this.punchQueued = true;
  }

  getMove() {
    if (!this.enabled) return { x: 0, forward: 0 };
    let x = this.axis.x;
    let forward = -this.axis.y;
    if (this.keys.has('a') || this.keys.has('arrowleft')) x -= 1;
    if (this.keys.has('d') || this.keys.has('arrowright')) x += 1;
    if (this.keys.has('w') || this.keys.has('arrowup')) forward += 1;
    if (this.keys.has('s') || this.keys.has('arrowdown')) forward -= 1;
    const length = Math.hypot(x, forward);
    if (length > 1) { x /= length; forward /= length; }
    return { x, forward };
  }

  consumeLookDelta() {
    const delta = { ...this.lookDelta };
    this.lookDelta.x = 0;
    this.lookDelta.y = 0;
    return delta;
  }

  consumeJump() { const value = this.jumpQueued; this.jumpQueued = false; return value; }
  consumePunch() { const value = this.punchQueued; this.punchQueued = false; return value; }
  isRunning() { return this.enabled && (this.runHeld || this.keys.has('shift')); }

  pulse(button) {
    button.classList.add('is-active');
    window.setTimeout(() => button.classList.remove('is-active'), 130);
  }

  reset() {
    this.axis = { x: 0, y: 0 };
    this.lookDelta = { x: 0, y: 0 };
    this.runHeld = false;
    this.jumpQueued = false;
    this.punchQueued = false;
    this.joystickPointer = null;
    this.lookPointer = null;
    this.keys.clear();
    this.knob.style.transform = 'translate(0, 0)';
    this.runButton.classList.remove('is-active');
  }
}

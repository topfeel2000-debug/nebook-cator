import { OrbitControls } from './vendor/OrbitControls.js';
import { MathUtils } from './vendor/three.module.js';

export const MIN_ZOOM_DISTANCE = 1.5;
const ROTATION_SECONDS = 2.4;
const WHEEL_SECONDS = 1.2;

export function followFocusHeight(distance) {
  // Keep the same head-and-shoulders target throughout the 1.5–2 m close-up.
  if (distance < 3.2) return MathUtils.lerp(1.32, .90, MathUtils.smoothstep(distance, 2, 3.2));
  return MathUtils.lerp(.90, 1.15, MathUtils.smoothstep(distance, 3.2, 4.5));
}

// Fraction of the remaining travel to use this frame. Integrating the same
// ease-out curve over elapsed time makes the end time independent of FPS.
function glide(dt, remaining) {
  return remaining <= dt ? 1 : 1 - (1 - dt / remaining) ** 3;
}

export class CameraControls extends OrbitControls {
  constructor(camera, canvas) {
    super(camera, canvas);
    this.minDistance = MIN_ZOOM_DISTANCE;
    // OrbitControls calls update on each pointer event. Queue those deltas
    // and consume them once per animation frame, even on high-rate mice.
    this.enableDamping = true;
    this.dampingFactor = 0;
    this.stopMotion();
    this.addEventListener('start', () => {
      // A new grab catches the camera. Wheel events leave rotation alone.
      if (this.state !== -1) {
        this.stopMotion();
        this.rotationTime = ROTATION_SECONDS;
      }
    });
  }

  get isGliding() {
    return this.rotationTime > 0 || this.zoomTime > 0;
  }

  stopMotion() {
    this._sphericalDelta.set(0, 0, 0);
    this._panOffset.set(0, 0, 0);
    this.rotationTime = 0;
    this.zoomTime = 0;
  }

  // Keep the native wheel, middle-button and pinch scale calculations.
  _dollyIn(scale) { this.zoomBy(scale); }
  _dollyOut(scale) { this.zoomBy(1 / scale); }

  zoomBy(scale) {
    if (!Number.isFinite(scale) || scale <= 0 || scale === 1) return;
    const current = this.getDistance();
    let base = this.zoomTime > 0 ? this.zoomTarget : current;
    // Reverse immediately instead of first finishing the old zoom.
    if ((base - current) * (scale - 1) < 0) base = current;
    const target = MathUtils.clamp(base * scale, this.minDistance, this.maxDistance);
    if (target === current) {
      this.zoomTime = 0;
      return;
    }
    if (target === base) return;
    this.zoomTarget = target;
    this.zoomTime = this.state === -1 ? WHEEL_SECONDS : .12;
  }

  advance(dt) {
    if (this.zoomTime > 0) {
      const distance = this.getDistance();
      const next = MathUtils.lerp(distance, this.zoomTarget, glide(dt, this.zoomTime));
      if (distance > 0) super._dollyIn(next / distance);
      this.zoomTime = Math.max(0, this.zoomTime - dt);
    }
    if (this.state !== -1) {
      this.dampingFactor = -Math.expm1(-11 * dt);
    } else {
      this.dampingFactor = glide(dt, this.rotationTime);
      this.rotationTime = Math.max(0, this.rotationTime - dt);
    }
    super.update(dt);
    this.dampingFactor = 0;
  }
}

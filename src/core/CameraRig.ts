import { PerspectiveCamera, Vector3 } from 'three';
import { runPose } from '../domain/cameraPose';

/** Menu: perto, de frente para a heroina. Partida: atras e acima. */
export class CameraRig {
  readonly camera = new PerspectiveCamera(50, 1, 0.1, 260);
  private blend = 0; // 0 = menu, 1 = partida
  private x = 0;
  private time = 0;
  private shake = 0;
  private crowd = 0;
  private readonly from = new Vector3();
  private readonly to = new Vector3();
  private readonly look = new Vector3();
  private readonly menuLook = new Vector3();

  resize(aspect: number): void { this.camera.aspect = aspect; }
  kick(amount: number): void { this.shake = Math.min(0.35, Math.max(this.shake, amount)); }

  update(dt: number, playing: boolean, playerX: number, squad: number, shakeOn: boolean): void {
    this.time += dt;
    this.blend = Math.max(0, Math.min(1, this.blend + (playing ? dt : -dt) / 1.1));
    const k = this.blend * this.blend * (3 - 2 * this.blend), aspect = this.camera.aspect;
    const p = runPose(aspect), wide = Math.min(1, Math.max(0, (aspect - 0.7) / 0.8));
    this.x += (playerX * p.followX - this.x) * (1 - Math.exp(-9 * dt));
    this.crowd += (Math.min(1, squad / 36) - this.crowd) * (1 - Math.exp(-2 * dt)); // grupo grande: recua um pouco

    const a = 2.72 + Math.sin(this.time * 0.3) * 0.12, radius = 3.9 - wide * 0.7;
    this.from.set(Math.sin(a) * radius, 1.25, Math.cos(a) * radius);
    this.to.set(this.x + Math.sin(k * Math.PI) * 4, p.height + this.crowd * 1.8, p.back + this.crowd * 2.6); // contorna em vez de atravessar
    this.camera.position.lerpVectors(this.from, this.to, k);
    this.menuLook.set(wide * 0.95, 1.12 - (1 - wide) * 0.42, wide * 0.35);
    this.look.set(this.x, 0.8, -p.lookAhead);
    this.camera.lookAt(this.menuLook.lerp(this.look, k));
    this.shake *= Math.exp(-8 * dt);
    if (shakeOn && k > 0) {
      this.camera.position.x += Math.sin(this.time * 71) * this.shake;
      this.camera.position.y += Math.sin(this.time * 83) * this.shake * 0.7;
    }
    this.camera.fov = 42 + (p.fov - 42) * k;
    this.camera.updateProjectionMatrix();
  }
}

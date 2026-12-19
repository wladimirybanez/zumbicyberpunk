import { Color, DynamicDrawUsage, Group, InstancedMesh, type Material, Object3D } from 'three';
import type { Body, Joint } from './characters';

const TREE: [Joint, Joint | null, number, number, number][] = [
  ['hips', null, 0, 0.97, 0], ['chest', 'hips', 0, 0.1, 0], ['head', 'chest', 0, 0.46, -0.005], ['pony', 'head', 0, 0.262, 0.1],
  ['armLU', 'chest', -0.212, 0.36, 0.01], ['armLL', 'armLU', 0, -0.265, 0], ['armRU', 'chest', 0.212, 0.36, 0.01], ['armRL', 'armRU', 0, -0.265, 0],
  ['legLU', 'hips', -0.085, -0.06, 0], ['legLL', 'legLU', 0, -0.42, 0], ['legRU', 'hips', 0.085, -0.06, 0], ['legRL', 'legRU', 0, -0.42, 0],
  ['gun', 'chest', 0.07, 0.24, -0.27],
];
export type Rig = Record<Joint, Object3D> & { root: Object3D };

/**
 * Desenha muitas pessoas com uma chamada por parte do corpo.
 * Um unico esqueleto invisivel faz a pose de cada uma, por vez, e copia o resultado para o lote.
 */
export class Crowd {
  readonly group = new Group();
  readonly rig: Rig;
  private readonly meshes: [InstancedMesh, Object3D][] = [];
  private n = 0;

  constructor(body: Body, material: Material, private readonly max: number) {
    const rig: Partial<Rig> = { root: new Object3D() };
    for (const [name, parent, x, y, z] of TREE) {
      const o = new Object3D();
      o.position.set(x, y, z);
      o.rotation.order = 'YXZ';
      (parent ? rig[parent]! : rig.root!).add(o);
      rig[name] = o;
    }
    this.rig = rig as Rig;
    for (const name of Object.keys(body) as Joint[]) {
      const m = new InstancedMesh(body[name]!, material, max);
      m.setColorAt(0, new Color(1, 1, 1));
      m.instanceMatrix.setUsage(DynamicDrawUsage);
      m.instanceColor!.setUsage(DynamicDrawUsage);
      m.frustumCulled = false;
      m.castShadow = m.receiveShadow = true;
      this.meshes.push([m, this.rig[name]]);
      this.group.add(m);
    }
  }

  begin(): void { this.n = 0; }
  /** Chame depois de posar `rig`. */
  commit(tint: Color): void {
    if (this.n >= this.max) return;
    this.rig.root.updateMatrixWorld(true);
    for (const [m, joint] of this.meshes) { m.setMatrixAt(this.n, joint.matrixWorld); m.setColorAt(this.n, tint); }
    this.n++;
  }
  end(): void {
    for (const [m] of this.meshes) {
      m.count = this.n;
      m.visible = this.n > 0;
      m.instanceMatrix.needsUpdate = true;
      m.instanceColor!.needsUpdate = true;
    }
  }
}

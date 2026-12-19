import { Color, DataTexture, DoubleSide, FloatType, Group, InstancedMesh, Matrix4, MeshDepthMaterial, MeshLambertMaterial, NearestFilter, Object3D, RGBADepthPacking, RGBAFormat, Vector3 } from 'three';
import { BONES, type Bone, type Model } from './model';

const PARENT: Record<Bone, Bone | null> = {
  hips: null, chest: 'hips', head: 'chest', pony: 'head', armLU: 'chest', armLL: 'armLU', handL: 'armLL', armRU: 'chest', armRL: 'armRU', handR: 'armRL',
  legLU: 'hips', legLL: 'legLU', footL: 'legLL', legRU: 'hips', legRL: 'legRU', footR: 'legRL', gun: 'chest',
};
export type Rig = Record<Bone, Object3D> & { root: Object3D; rest: Record<Bone, Vector3> };
const TEXELS = BONES.length * 3 + 1; // 3 por osso + 1 de cor

const SKIN_HEAD = `
  uniform highp sampler2D uBones; attribute vec4 bones, weights;
  mat4 boneAt(float b){ int r = gl_InstanceID, c = int(b + .5) * 3;
    vec4 x = texelFetch(uBones, ivec2(c, r), 0), y = texelFetch(uBones, ivec2(c + 1, r), 0), z = texelFetch(uBones, ivec2(c + 2, r), 0);
    return mat4(x.x, y.x, z.x, 0., x.y, y.y, z.y, 0., x.z, y.z, z.z, 0., x.w, y.w, z.w, 1.); }
  mat4 skin(){ return boneAt(bones.x) * weights.x + boneAt(bones.y) * weights.y + boneAt(bones.z) * weights.z + boneAt(bones.w) * weights.w; }`;

/**
 * Desenha muitas pessoas com UMA chamada.
 * Um esqueleto invisivel faz a pose de cada uma, por vez; o resultado vai para uma textura que a placa de video le
 * para dobrar a pele. A pele e continua: cotovelos e joelhos dobram sem emendas.
 */
export class Crowd {
  readonly group = new Group();
  readonly rig: Rig;
  private readonly mesh: InstancedMesh;
  private readonly data: Float32Array;
  private readonly texture: DataTexture;
  private readonly inverse: Matrix4[];
  private readonly order: Object3D[];
  private readonly m = new Matrix4();
  private n = 0;

  constructor(model: Model, private readonly max: number, rim: number, strength: number, shadow = true) {
    const rig: Record<string, unknown> = { root: new Object3D(), rest: {} }, rest = rig.rest as Record<string, Vector3>;
    for (const b of BONES) {
      const parent = PARENT[b], at = model.joints[b] ?? rest[parent!] ?? new Vector3(), o = new Object3D();
      rest[b] = at.clone();
      o.position.copy(at); if (parent) o.position.sub(rest[parent]);
      o.rotation.order = 'YXZ';
      o.userData.home = o.position.clone();
      (rig[parent ?? 'root'] as Object3D).add(o);
      rig[b] = o;
    }
    this.rig = rig as unknown as Rig;
    this.order = BONES.map((b) => this.rig[b]);
    this.inverse = BONES.map((b) => new Matrix4().makeTranslation(-rest[b].x, -rest[b].y, -rest[b].z));
    this.data = new Float32Array(TEXELS * max * 4);
    this.texture = new DataTexture(this.data, TEXELS, max, RGBAFormat, FloatType);
    this.texture.minFilter = this.texture.magFilter = NearestFilter;
    this.mesh = new InstancedMesh(model.geometry, skinned(this.texture, rim, strength), max);
    const id = new Matrix4();
    for (let i = 0; i < max; i++) this.mesh.setMatrixAt(i, id);
    const depth = new MeshDepthMaterial({ depthPacking: RGBADepthPacking });
    depth.onBeforeCompile = (s) => {
      s.uniforms.uBones = { value: this.texture };
      s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${SKIN_HEAD}`).replace('#include <begin_vertex>', 'vec3 transformed = (skin() * vec4(position, 1.)).xyz;');
    };
    this.mesh.customDepthMaterial = depth;
    this.mesh.frustumCulled = false;
    this.mesh.castShadow = shadow; this.mesh.receiveShadow = true;
    this.group.add(this.mesh);
  }

  set castShadow(on: boolean) { this.mesh.castShadow = on; }

  begin(): void { this.n = 0; }
  /** Chame depois de posar `rig`. */
  commit(tint: Color): void {
    if (this.n >= this.max) return;
    this.rig.root.updateMatrixWorld(true);
    let o = this.n * TEXELS * 4;
    for (let b = 0; b < this.order.length; b++) {
      const e = this.m.multiplyMatrices(this.order[b].matrixWorld, this.inverse[b]).elements, d = this.data;
      d[o++] = e[0]; d[o++] = e[4]; d[o++] = e[8]; d[o++] = e[12];
      d[o++] = e[1]; d[o++] = e[5]; d[o++] = e[9]; d[o++] = e[13];
      d[o++] = e[2]; d[o++] = e[6]; d[o++] = e[10]; d[o++] = e[14];
    }
    this.data[o] = tint.r; this.data[o + 1] = tint.g; this.data[o + 2] = tint.b;
    this.n++;
  }
  end(): void {
    this.mesh.count = this.n;
    this.mesh.visible = this.n > 0;
    if (this.n) this.texture.needsUpdate = true;
  }
}

/** Tecido, pele e neon num material so: contorno de luz, reflexo de couro e brilho por vertice. */
function skinned(tex: DataTexture, rim: number, strength: number): MeshLambertMaterial {
  const m = new MeshLambertMaterial({ vertexColors: true, side: DoubleSide });
  m.shadowSide = DoubleSide;
  const uBones = { value: tex }, uRim = { value: new Color(rim).multiplyScalar(strength) };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uBones, uRim });
    s.vertexShader = s.vertexShader
      .replace('#include <common>', `#include <common>\n${SKIN_HEAD}\nattribute float glow; varying float vGlow; varying vec3 vTint;`)
      .replace('#include <beginnormal_vertex>', 'mat4 bend = skin(); vec3 objectNormal = mat3(bend) * normal;')
      .replace('#include <begin_vertex>', `vec3 transformed = (bend * vec4(position, 1.)).xyz; vGlow = glow; vTint = texelFetch(uBones, ivec2(${TEXELS - 1}, gl_InstanceID), 0).rgb;`);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vGlow; varying vec3 vTint; uniform vec3 uRim;')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        float neon = max(vGlow, 0.), gloss = max(-vGlow, 0.);
        vec3 eye = normalize(vViewPosition); float facing = clamp(dot(eye, normal), 0., 1.);
        float edge = pow(1. - facing, 3.);
        float shine = pow(clamp(dot(normal, normalize(eye + vec3(-.5, .9, .35))), 0., 1.), 34.) + .5 * pow(clamp(dot(normal, normalize(eye + vec3(.9, .35, .1))), 0., 1.), 22.);
        diffuseColor.rgb *= vTint * (1. - neon);
        totalEmissiveRadiance += vColor.rgb * neon * 1.15 * min(vTint, vec3(1.)) + (uRim * edge * (1. + gloss) + (uRim * .35 + .2) * shine * gloss) * (1. - neon);`);
  };
  return m;
}

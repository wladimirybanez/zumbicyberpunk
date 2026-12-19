import {
  BoxGeometry, BufferAttribute, BufferGeometry, Color, CylinderGeometry, Euler, Float32BufferAttribute, IcosahedronGeometry,
  Matrix4, MeshLambertMaterial, Path, Quaternion, Shape, ShapeGeometry, Vector3,
} from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

export type V3 = [number, number, number];
const ZERO: V3 = [0, 0, 0];

/**
 * Esculpe um objeto com formas simples e entrega UMA malha.
 * Cada vertice guarda cor e brilho proprio (`glow`): neon e tecido usam o mesmo material.
 */
export class Kit {
  private parts: BufferGeometry[] = [];

  private add(g: BufferGeometry, color: number, glow: number, pos: V3 = ZERO, rot: V3 = ZERO, smooth = false): this {
    g.deleteAttribute('uv');
    g.applyMatrix4(new Matrix4().compose(new Vector3(...pos), new Quaternion().setFromEuler(new Euler(...rot)), new Vector3(1, 1, 1)));
    if (smooth) { g.deleteAttribute('normal'); g = mergeVertices(g, 1e-4); g.computeVertexNormals(); }
    const o = g.index ? g.toNonIndexed() : g;
    if (!smooth) o.computeVertexNormals();
    const c = new Color(color), n = o.attributes.position.count, col = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) col.set([c.r, c.g, c.b], i * 3);
    o.setAttribute('color', new BufferAttribute(col, 3));
    o.setAttribute('glow', new BufferAttribute(new Float32Array(n).fill(glow), 1));
    this.parts.push(o);
    return this;
  }

  box(size: V3, color: number, pos: V3, rot: V3 = ZERO, taper: [number, number] = [1, 1], glow = 0): this {
    const g = new BoxGeometry(...size), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) if (p.getY(i) > 0) p.setXYZ(i, p.getX(i) * taper[0], p.getY(i), p.getZ(i) * taper[1]);
    return this.add(g, color, glow, pos, rot);
  }
  cyl(top: number, bottom: number, h: number, color: number, pos: V3, rot: V3 = ZERO, sides = 8, glow = 0): this {
    return this.add(new CylinderGeometry(top, bottom, h, sides), color, glow, pos, rot);
  }
  ball(r: number, color: number, pos: V3, scale: V3 = [1, 1, 1], rot: V3 = ZERO, detail = 2, glow = 0): this {
    return this.add(new IcosahedronGeometry(r, detail).scale(...scale), color, glow, pos, rot, true);
  }
  rock(r: number, color: number, pos: V3, scale: V3, rot: V3): this {
    return this.add(new IcosahedronGeometry(r, 0).scale(...scale), color, 0, pos, rot);
  }

  /** Volume organico ao longo de um caminho: [x, y, z, raioX, raioZ]. Serve para braco, perna, tronco e cabelo. */
  limb(rings: [number, number, number, number, number][], color: number, sides = 8, glow = 0): this {
    const pts = rings.map((r) => new Vector3(r[0], r[1], r[2])), v: number[] = [], idx: number[] = [];
    rings.forEach((r, i) => {
      const t = pts[Math.min(i + 1, pts.length - 1)].clone().sub(pts[Math.max(i - 1, 0)]).normalize();
      const u = new Vector3(1, 0, 0).addScaledVector(t, -t.x).normalize(), w = new Vector3().crossVectors(u, t);
      for (let s = 0; s < sides; s++) {
        const a = (s / sides) * Math.PI * 2, p = pts[i].clone().addScaledVector(u, Math.cos(a) * r[3]).addScaledVector(w, Math.sin(a) * r[4]);
        v.push(p.x, p.y, p.z);
      }
    });
    for (let i = 0; i < rings.length - 1; i++) for (let s = 0; s < sides; s++) {
      const a = i * sides + s, b = i * sides + ((s + 1) % sides), c = a + sides, d = b + sides;
      idx.push(a, b, c, b, d, c);
    }
    const end = (rings.length - 1) * sides, top = v.length / 3;
    v.push(...pts[0].toArray(), ...pts[pts.length - 1].toArray());
    for (let s = 0; s < sides; s++) idx.push(top, (s + 1) % sides, s, top + 1, end + s, end + ((s + 1) % sides));
    const g = new BufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute(v, 3));
    g.setIndex(idx);
    g.computeBoundingBox();
    // orientacao: garante faces para fora qualquer que seja o sentido do caminho
    g.computeVertexNormals();
    const n = g.attributes.normal, p0 = pts[0], probe = new Vector3(v[0], v[1], v[2]).sub(p0);
    if (probe.dot(new Vector3(n.getX(0), n.getY(0), n.getZ(0))) < 0) g.setIndex(idx.flatMap((_, i) => (i % 3 ? [] : [idx[i], idx[i + 2], idx[i + 1]])));
    g.computeVertexNormals();
    const o = g.toNonIndexed(), c = new Color(color), count = o.attributes.position.count, col = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) col.set([c.r, c.g, c.b], i * 3);
    o.setAttribute('color', new BufferAttribute(col, 3));
    o.setAttribute('glow', new BufferAttribute(new Float32Array(count).fill(glow), 1));
    this.parts.push(o);
    return this;
  }

  /** Caveira estilizada, o emblema da jaqueta. Desenho proprio, virado para +Z. */
  skull(size: number, color: number, pos: V3, rot: V3 = ZERO, glow = 1): this {
    const s = new Shape();
    s.moveTo(-0.22, -0.5); s.lineTo(0.22, -0.5); s.lineTo(0.25, -0.22);
    s.bezierCurveTo(0.6, -0.16, 0.56, 0.5, 0, 0.5); s.bezierCurveTo(-0.56, 0.5, -0.6, -0.16, -0.25, -0.22);
    const eye = (x: number) => { const h = new Path(); h.absellipse(x, 0.02, 0.135, 0.15, 0, Math.PI * 2, true, x > 0 ? 0.3 : -0.3); return h; };
    const nose = new Path(); nose.moveTo(0, -0.12); nose.lineTo(0.06, -0.24); nose.lineTo(-0.06, -0.24);
    const gap = (x: number) => { const h = new Path(); h.moveTo(x - 0.018, -0.48); h.lineTo(x - 0.018, -0.34); h.lineTo(x + 0.018, -0.34); h.lineTo(x + 0.018, -0.48); return h; };
    s.holes.push(eye(-0.19), eye(0.19), nose, gap(-0.1), gap(0.1));
    return this.add(new ShapeGeometry(s, 8).scale(size, size, size), color, glow, pos, rot);
  }

  geometry(): BufferGeometry {
    const g = mergeGeometries(this.parts)!;
    this.parts.forEach((p) => p.dispose());
    return g;
  }
}

/** Material unico, com brilho por vertice e contorno de luz (rim), que separa roupa preta de fundo escuro. */
export function surface(rim = 0x000000, strength = 0): MeshLambertMaterial {
  const m = new MeshLambertMaterial({ vertexColors: true });
  const uRim = { value: new Color(rim).multiplyScalar(strength) };
  m.onBeforeCompile = (s) => {
    s.uniforms.uRim = uRim;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float glow; varying float vGlow;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvGlow = glow;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vGlow; uniform vec3 uRim;')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        diffuseColor.rgb *= 1. - vGlow;
        float rimK = pow(1. - clamp(dot(normalize(vViewPosition), normal), 0., 1.), 2.6);
        totalEmissiveRadiance += vColor.rgb * vGlow * 1.15 + uRim * rimK * (1. - vGlow);`);
  };
  return m;
}

import { CanvasTexture, Color, InstancedBufferAttribute, InstancedMesh, Matrix4, MeshBasicMaterial, PlaneGeometry, SRGBColorSpace } from 'three';

const CHARS = '0123456789+-×%', CELL = 128, COLS = 7;

/** Numeros 3D do jogo (portoes, cargas, avisos): todos os digitos numa chamada so. */
export class Glyphs {
  readonly mesh: InstancedMesh;
  private readonly cell: InstancedBufferAttribute;
  private readonly advance: number[] = [];
  private readonly m = new Matrix4();
  private readonly c = new Color();
  private n = 0;

  constructor(private readonly max = 160) {
    const cv = document.createElement('canvas');
    cv.width = CELL * COLS; cv.height = CELL * 2;
    const g = cv.getContext('2d')!;
    g.font = 'italic 700 108px "Barlow Condensed", "Arial Narrow", sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    [...CHARS].forEach((ch, i) => {
      const x = (i % COLS) * CELL + CELL / 2, y = Math.floor(i / COLS) * CELL + CELL / 2 + 4;
      g.lineWidth = 16; g.strokeStyle = '#14101f'; g.strokeText(ch, x, y);
      g.fillStyle = '#fff'; g.fillText(ch, x, y);
      this.advance.push((g.measureText(ch).width + 4) / CELL);
    });
    const map = new CanvasTexture(cv);
    map.colorSpace = SRGBColorSpace; map.anisotropy = 4;
    const mat = new MeshBasicMaterial({ map, transparent: true, depthWrite: false, fog: false });
    mat.onBeforeCompile = (s) => {
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 cell;')
        .replace('#include <uv_vertex>', `#include <uv_vertex>\nvMapUv = (uv + cell) / vec2(${COLS}., 2.);`);
    };
    const geo = new PlaneGeometry(1, 1);
    this.cell = new InstancedBufferAttribute(new Float32Array(max * 2), 2);
    geo.setAttribute('cell', this.cell);
    this.mesh = new InstancedMesh(geo, mat, max);
    this.mesh.setColorAt(0, this.c);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 5;
  }

  begin(): void { this.n = 0; }
  text(str: string, x: number, y: number, z: number, size: number, color = 0xffffff): void {
    const ids = [...str].map((ch) => CHARS.indexOf(ch)).filter((i) => i >= 0);
    let cx = x - ids.reduce((s, i) => s + this.advance[i], 0) * size / 2;
    for (const i of ids) {
      if (this.n >= this.max) return;
      const w = this.advance[i] * size;
      this.m.makeScale(size, size, 1).setPosition(cx + w / 2, y, z);
      cx += w;
      this.mesh.setMatrixAt(this.n, this.m);
      this.mesh.setColorAt(this.n, this.c.setHex(color));
      this.cell.setXY(this.n++, i % COLS, 1 - Math.floor(i / COLS));
    }
  }
  end(): void {
    this.mesh.count = this.n;
    this.mesh.instanceMatrix.needsUpdate = this.mesh.instanceColor!.needsUpdate = this.cell.needsUpdate = true;
  }
}

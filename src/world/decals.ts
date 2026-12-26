import * as T from 'three'
import { geometry, type Ground } from './land'
import { tau } from './geography'
export type Point = [number, number]
const tint = new T.Color()
/** Narrow ribbons stay tangent to the relief instead of hovering above hills. */
export class Decals {
  vertices: number[] = []
  indices: number[] = []
  colors: number[] = []
  constructor(
    public ground: Ground,
    public bias = 0.025,
  ) {}
  add(x: number, z: number, c: number, y?: number) {
    this.vertices.push(x, y ?? Math.max(0, this.ground.height(x, z)) + this.bias, z)
    tint.setHex(c).toArray(this.colors, this.colors.length)
  }
  line(a: Point, b: Point, width: number, c: number, steps = 1, water = true) {
    const dx = b[0] - a[0],
      dz = b[1] - a[1],
      s = (0.5 * width) / (Math.hypot(dx, dz) || 1)
    for (let k = 0; k <= steps; k++) {
      const x = a[0] + (dx * k) / steps,
        z = a[1] + (dz * k) / steps,
        n = this.vertices.length / 3
      this.add(x + dz * s, z - dx * s, c)
      this.add(x - dz * s, z + dx * s, c)
      if (k > 0 && (water || this.ground.height(x, z) > 0.025))
        this.indices.push(n - 2, n - 1, n, n, n - 1, n + 1)
    }
  }
  disk(x: number, z: number, r: number, c: number, n = 9, angle = 0) {
    // Subdivide large hexes so the culture, salt and movement overlays
    // follow the dunes and river banks instead of cutting through ridges.
    if (n === 6 && r > 0.9) {
      const div = 5
      for (let k = 0; k < 6; k++) {
        const a = angle + (k * tau) / 6,
          b = a + tau / 6
        let row = this.vertices.length / 3
        for (let i = 0; i <= div; i++) {
          const next = this.vertices.length / 3
          for (let j = 0; j <= i; j++) {
            const v = (r * (i - j)) / div,
              w = (r * j) / div
            this.add(x + v * Math.cos(a) + w * Math.cos(b), z + v * Math.sin(a) + w * Math.sin(b), c)
            if (j > 0) this.indices.push(row + j - 1, next + j, next + j - 1)
            if (j > 0 && j < i) this.indices.push(row + j - 1, row + j, next + j)
          }
          row = next
        }
      }
      return
    }
    const base = this.vertices.length / 3
    this.add(x, z, c)
    for (let i = 0; i < n; i++) {
      this.add(x + r * Math.cos((tau * i) / n + angle), z + r * Math.sin((tau * i) / n + angle), c)
      this.indices.push(base, base + ((i + 1) % n) + 1, base + i + 1)
    }
  }
  draw(root: T.Object3D, opacity = 1, lit = false) {
    if (!this.vertices.length) return
    const settings = {
      vertexColors: true,
      side: T.DoubleSide,
      transparent: opacity < 1,
      opacity,
      depthWrite: opacity === 1,
    }
    const mat = lit ? new T.MeshStandardMaterial(settings) : new T.MeshBasicMaterial(settings)
    const mesh = new T.Mesh(geometry(this.vertices, this.indices, this.colors), mat)
    mesh.receiveShadow = lit
    root.add(mesh)
    return mesh
  }
}

import * as T from 'three'
import { geometry } from './land'
import { tau } from './geography'

const frond = geometry(
  [
    0, 0, 0, -0.48, 0.86, 0.35, 0, 1, 0.38, 0.48, 0.86, 0.35, -0.36, 0.72, 0.73, 0, 0.87, 0.76, 0.36, 0.72,
    0.73, 0, 0.23, 1.08,
  ],
  [0, 1, 2, 0, 2, 3, 1, 4, 2, 2, 4, 5, 2, 5, 6, 2, 6, 3, 4, 7, 5, 5, 7, 6],
)
const primitives = {
  box: new T.BoxGeometry(),
  post: new T.CylinderGeometry(0.42, 0.5, 1, 6),
  pyramid: new T.ConeGeometry(0.5, 1, 4),
  cap: new T.ConeGeometry(0.5, 1, 6),
  rock: new T.DodecahedronGeometry(0.6),
  stone: new T.IcosahedronGeometry(0.6),
  needle: new T.OctahedronGeometry(0.57),
  frond,
  leaf: geometry([0, 0, 0, -0.46, 0.8, 0.47, 0.46, 0.8, 0.47, 0, 0.23, 1.08], [0, 1, 2, 1, 3, 2]),
  trunk: new T.CylinderGeometry(0.42, 0.5, 1, 4, 1, true),
  wheel: new T.TorusGeometry(0.41, 0.08, 4, 10),
}
type Kind = keyof typeof primitives
const shared = new T.MeshStandardMaterial({ roughness: 1, metalness: 0, flatShading: true })
const leaves = new T.MeshStandardMaterial({
  roughness: 1,
  metalness: 0,
  flatShading: true,
  side: T.DoubleSide,
})
const color = new T.Color(),
  matrix = new T.Matrix4(),
  instance = new T.Object3D()
export const mixed = (a: number, b: number, v: number) => color.setHex(a).lerp(new T.Color(b), v).getHex()

/** The two thresholds prevent flicker as a pinch settles near the crossover. */
export function overview(span: number, previous: boolean) {
  return span >= (previous ? 19 : 21)
}

/** Both levels share their parent transform, including while units move. */
export class DetailGroup extends T.Group {
  readonly near = new T.Group()
  readonly far = new T.Group()
  constructor() {
    super()
    this.add(this.near, this.far)
    this.far.visible = false
  }
  useOverview(value: boolean) {
    this.far.visible = value
    this.near.visible = !value
  }
}

// Bounds in world units. Keep large landmarks, flags, trunks and building
// silhouettes, omit fine crenellations, pebbles, dates and reeds.
function distantShape(kind: Kind, size: number): Kind | null {
  if (kind === 'frond') return 'leaf'
  if (kind === 'cap') return 'pyramid'
  if (kind === 'stone') return size < 0.17 ? null : 'needle'
  if (kind === 'needle') return size < 0.26 ? null : kind
  return size < 0.13 ? null : kind
}

/** Local model coordinates feed a single instanced draw per shape in a spatial chunk. */
export class Batch {
  private parts = new Map<Kind, { matrices: number[]; colors: number[] }>()
  private transform = new T.Matrix4()
  private origin = new T.Object3D()
  constructor(private coarse?: Batch) {}
  at(x = 0, y = 0, z = 0, angle = 0, scale = 1) {
    this.origin.position.set(x, y, z)
    this.origin.rotation.y = angle
    this.origin.scale.setScalar(scale)
    this.origin.updateMatrix()
    this.transform.copy(this.origin.matrix)
    return this
  }
  add(
    kind: Kind,
    c: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    angle = 0,
    rx = 0,
    rz = 0,
  ) {
    instance.position.set(x, y, z)
    instance.scale.set(w, h, d)
    instance.rotation.set(rx, angle, rz, 'YXZ')
    instance.updateMatrix()
    matrix.multiplyMatrices(this.transform, instance.matrix)
    color.setHex(c)
    this.append(kind, matrix, color)
    if (this.coarse) {
      const proxy =
        kind === 'post' && w < 0.1 ? 'trunk' : distantShape(kind, Math.max(w, h, d) * this.origin.scale.x)
      if (proxy) this.coarse.append(proxy, matrix, color)
    }
  }
  private append(kind: Kind, transform: T.Matrix4, tint: T.Color) {
    let part = this.parts.get(kind)
    if (!part) {
      part = { matrices: [], colors: [] }
      this.parts.set(kind, part)
    }
    transform.toArray(part.matrices, part.matrices.length)
    tint.toArray(part.colors, part.colors.length)
  }
  box(
    c: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    angle = 0,
    rx = 0,
    rz = 0,
  ) {
    this.add('box', c, x, y, z, w, h, d, angle, rx, rz)
  }
  draw(root: T.Object3D, cast = true) {
    for (const [kind, part] of this.parts) {
      const count = part.matrices.length / 16
      const mesh = new T.InstancedMesh(
        primitives[kind],
        kind === 'frond' || kind === 'leaf' ? leaves : shared,
        count,
      )
      mesh.instanceMatrix.array.set(part.matrices)
      mesh.instanceColor = new T.InstancedBufferAttribute(new Float32Array(part.colors), 3)
      mesh.castShadow = cast
      mesh.receiveShadow = true
      mesh.computeBoundingSphere()
      root.add(mesh)
    }
    this.parts.clear()
  }
}
export function clear(root: T.Object3D) {
  root.traverse((obj) => {
    if (obj instanceof T.InstancedMesh) obj.dispose()
    else if (obj instanceof T.Mesh || obj instanceof T.Line) {
      obj.geometry.dispose()
      obj.material.dispose()
    }
  })
  root.clear()
}
export function palm(
  b: Batch,
  x: number,
  y: number,
  z: number,
  h: number,
  r: () => number,
  detail: boolean,
) {
  const lean = (r() - 0.5) * 0.43,
    w = h * 0.106
  b.add('post', 0x885339, x, y + h * 0.49, z, w, h * 1.07, w, 0, 0, lean)
  const tx = x - h * Math.sin(lean) * 0.5,
    tz = z,
    ty = y + h * Math.cos(lean)
  const n = detail ? 9 : 6,
    a = r() * tau
  for (let k = 0; k < n; k++) {
    const light = k % 3 === 0
    const tint = light ? mixed(0x677821, 0xb2b734, r()) : mixed(0x274a1e, 0x7f962b, r())
    b.add(
      'frond',
      tint,
      tx,
      ty,
      tz,
      h * (detail ? 0.205 : 0.27),
      h * (light ? 0.42 : 0.29),
      h * (0.42 + r() * 0.26),
      a + (k * tau) / n,
      light ? -0.23 : 0.31,
    )
  }
  if (detail) b.add('stone', 0xb67822, tx, ty - h * 0.056, tz, h * 0.21, h * 0.21, h * 0.21)
}
export function standard(b: Batch, x: number, y: number, z: number, h: number, tint: number) {
  b.box(0x56351f, x, y + h * 0.5, z, 0.024, h, 0.024)
  b.add('needle', 0xffc444, x, y + h, z, 0.076, 0.155, 0.076)
  b.box(tint, x + 0.128, y + h - 0.142, z, 0.27, 0.226, 0.018)
  b.box(0xffc85c, x + 0.128, y + h - 0.048, z, 0.274, 0.026, 0.024)
  b.box(0xffc85c, x + 0.128, y + h - 0.236, z, 0.274, 0.026, 0.024)
  b.box(0xffda64, x + 0.117, y + h - 0.143, z, 0.078, 0.078, 0.025, 0, 0, 0.78)
}

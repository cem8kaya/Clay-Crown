import * as T from 'three'
import type { MapData, Materials } from '../types'
import { geography, noise, smooth, riverRadius, clamp } from './geography'

export type Ground = ReturnType<typeof makeGround>
export function geometry(pts: number[], tris: number[], colors?: number[], uv?: number[]) {
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pts, 3))
  if (colors) geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  if (uv) geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex(tris)
  geo.computeVertexNormals()
  return geo
}
/** The interpolator follows the same triangle diagonal as the render mesh. */
export function makeGround(scene: T.Group, map: MapData, m: Materials, live: T.Group) {
  const sample = geography(map)
  const step = 6,
    skirt = 25,
    pad = 3
  const nx = 61 * step + skirt * 2 + 1,
    nz = 38 * step + skirt * 2 + 1
  const pts: number[] = [],
    tris: number[] = [],
    colors: number[] = [],
    moist: number[] = [],
    sea: number[] = [],
    seaIndex: number[] = [],
    uv: number[] = []
  function axis(i: number, n: number) {
    const o = i < skirt ? i - skirt : Math.max(0, i - n + skirt + 1)
    return (i - skirt) / step - pad + o * Math.abs(o) * 0.09
  }
  const sand = new T.Color('#daa457'),
    pale = new T.Color('#f2ca83'),
    dirt = new T.Color('#a87643'),
    oats = new T.Color('#c5b45c'),
    sedge = new T.Color('#8a9b40'),
    moss = new T.Color('#476639')
  const rock = new T.Color('#937252'),
    stone = new T.Color('#d2b28b'),
    bank = new T.Color('#e1c385')
  const tint = new T.Color(),
    tmp = new T.Color()
  for (let j = 0; j < nz; j++)
    for (let i = 0; i < nx; i++) {
      const x = axis(i, nx),
        z = axis(j, nz),
        f = sample(x, z),
        id = j * nx + i
      pts.push(x, f.y, z)
      moist.push(f.moisture)
      const rough = noise(x * 2, z * 2),
        patch = noise(x * 0.76, z * 0.76)
      const fert = f.moisture + 0.2 * (rough - 0.5) + 0.16 * (patch - 0.5)
      tint
        .copy(sand)
        .lerp(pale, 0.34 + 0.47 * patch)
        .lerp(dirt, rough * 0.26)
        .lerp(oats, smooth(0.15, 0.61, fert))
        .lerp(sedge, smooth(0.46, 0.89, fert))
        .lerp(moss, smooth(0.83, 1.22, fert))
        .lerp(
          tmp.copy(rock).lerp(stone, clamp(patch * 0.45 + 0.23 * f.y + 0.17 * rough)),
          smooth(0.2, 0.66, f.range),
        )
        .lerp(bank, 1 - smooth(0.08, 0.31, f.wet))
        .multiplyScalar(0.82 + 0.12 * rough + 0.14 * noise(x * 7, z * 7) + 0.1 * patch)
      colors.push(tint.r, tint.g, tint.b)
      sea.push(x, -0.002, z)
      uv.push(Math.max(0, -f.coast), 0)
      if (j > 0 && i > 0) {
        const a = id - nx - 1,
          b = a + 1,
          c = id - 1
        tris.push(a, c, b, b, c, id)
        if (f.coast < 0.8 || uv[a * 2] > 0 || uv[b * 2] > 0 || uv[c * 2] > 0)
          seaIndex.push(a, c, b, b, c, id)
      }
    }
  const geom = geometry(pts, tris, colors)
  geom.setAttribute('moisture', new T.Float32BufferAttribute(moist, 1))
  // Shared attributes, local index buffers. Avoid submitting the entire map at close zoom.
  function partition(source: T.BufferGeometry, indices: number[], root: T.Group, material: T.Material) {
    const blocks = new Map<number, number[]>()
    for (let i = 0; i < indices.length; i += 6) {
      const base = indices[i],
        col = base % nx,
        row = Math.floor(base / nx)
      const key = Math.floor((col - skirt) / 54) + 100 * Math.floor((row - skirt) / 54)
      if (!blocks.has(key)) blocks.set(key, [])
      blocks.get(key)!.push(...indices.slice(i, i + 6))
    }
    for (const indices of blocks.values()) {
      const part = new T.BufferGeometry(),
        bounds = new T.Box3(),
        pos = new T.Vector3()
      part.attributes = source.attributes
      part.setIndex(indices)
      const xyz = source.getAttribute('position')
      for (const k of indices) bounds.expandByPoint(pos.fromBufferAttribute(xyz, k))
      part.boundingSphere = bounds.getBoundingSphere(new T.Sphere())
      const mesh = new T.Mesh(part, material)
      mesh.receiveShadow = true
      root.add(mesh)
    }
  }
  partition(geom, tris, scene, m.terrain)
  partition(geometry(sea, seaIndex, undefined, uv), seaIndex, live, m.sea)
  const pigment = geom.getAttribute('color')
  function occlude(x: number, z: number, radius: number, amount: number) {
    const ix = (x + pad) * step + skirt,
      iz = (z + pad) * step + skirt,
      r = step * radius
    for (let j = Math.ceil(iz - r); j < iz + r; j++)
      for (let i = Math.ceil(ix - r); i < ix + r; i++) {
        const factor = 1 - amount * Math.max(0, 1 - ((i - ix) ** 2 + (j - iz) ** 2) / (r * r)) ** 2,
          k = j * nx + i
        pigment.setXYZ(k, pigment.getX(k) * factor, pigment.getY(k) * factor, pigment.getZ(k) * factor)
      }
  }
  const water: number[] = [],
    indices: number[] = [],
    riverAlpha: number[] = [],
    streamUV: number[] = []
  for (const { points, width, name } of map.rivers) {
    let length = 0
    points.forEach(([x, z], i) => {
      const a = points[Math.max(i - 2, 0)],
        b = points[Math.min(i + 2, points.length - 1)]
      const r = riverRadius(width, i) + 0.05
      const s = r / Math.max(0.001, Math.hypot(b[0] - a[0], b[1] - a[1]))
      const dx = (b[1] - a[1]) * s,
        dz = (a[0] - b[0]) * s
      const n = water.length / 3
      if (i > 0) {
        length += Math.hypot(x - points[i - 1][0], z - points[i - 1][1])
        indices.push(n - 2, n, n - 1, n - 1, n, n + 1)
      }
      const y = name === 'Dicle' ? 0.00013 : 0.001
      water.push(x - dx, y, z - dz, x + dx, y, z + dz)
      streamUV.push(0, length, 1, length)
      // Dissolve the outlet over the gulf instead of leaving a rectangular ribbon.
      const alpha = smooth(-0.62, -0.04, sample(x, z).coast)
      riverAlpha.push(alpha, alpha)
    })
  }
  const streams = new T.Mesh(geometry(water, indices, undefined, streamUV), m.river)
  streams.geometry.setAttribute('riverAlpha', new T.Float32BufferAttribute(riverAlpha, 1))
  streams.renderOrder = -2
  live.add(streams)
  function height(x: number, z: number) {
    if (x < -pad || z < -pad || x > 58 || z > 35) return 0
    const ix = (x + pad) * step + skirt,
      iz = (z + pad) * step + skirt,
      i = Math.floor(ix),
      j = Math.floor(iz)
    const f = ix - i,
      g = iz - j,
      a = (i + j * nx) * 3 + 1,
      b = a + 3,
      c = a + 3 * nx,
      d = c + 3
    return f + g <= 1
      ? pts[a] * (1 - f - g) + pts[b] * f + pts[c] * g
      : pts[d] * (f + g - 1) + pts[b] * (1 - g) + pts[c] * (1 - f)
  }
  for (const t of map.tiles) t.y = Math.max(0, height(t.x, t.z))
  return { height, sample, occlude }
}

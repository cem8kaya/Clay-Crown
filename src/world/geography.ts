import * as THREE from 'three'
import type { Biome, MapData, Resource, Tile } from '../types'
import { COLS, ROWS, coords, starts, tileId } from '../types/hex'

export const tau = Math.PI * 2
export const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v))
export function smooth(a: number, b: number, v: number) {
  const f = clamp((v - a) / (b - a))
  return f * f * (3 - 2 * f)
}
export function random(seed = 77) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) | 0
    return (seed >>> 0) / 4294967296
  }
}
const rand = random(4711)
const noiseField = Float32Array.from({ length: 65536 }, rand)
const sample = (x: number, z: number) => noiseField[(x & 255) | ((z & 255) << 8)]
export function noise(x: number, z: number) {
  const i = Math.floor(x),
    j = Math.floor(z),
    u = smooth(0, 1, x - i),
    v = smooth(0, 1, z - j)
  return (
    (sample(i, j) * (1 - u) + sample(i + 1, j) * u) * (1 - v) +
    (sample(i, j + 1) * (1 - u) + sample(i + 1, j + 1) * u) * v
  )
}
export const terrainLimit = { x: (COLS - 0.5) * Math.sqrt(3), z: (ROWS - 1) * 1.5 }
export function nearest(x: number, z: number) {
  let best = Infinity,
    id = -1
  const r0 = Math.round(z / 1.5)
  for (let r = Math.max(r0 - 1, 0); r <= Math.min(ROWS - 1, r0 + 1); r++) {
    const q = clamp(Math.round(x / Math.sqrt(3) - (r & 1) / 2), 0, COLS - 1)
    const c = coords(q, r),
      d = (x - c.x) ** 2 + (z - c.z) ** 2
    if (d < best) {
      id = tileId(q, r)
      best = d
    }
  }
  return best > 1.04 ? -1 : id
}
type Pair = [number, number]
function stream(name: string, width: number, control: Pair[]) {
  const curve = new THREE.CatmullRomCurve3(control.map(([x, z]) => new THREE.Vector3(x, 0, z)))
  const points: Pair[] = curve.getSpacedPoints(Math.ceil(curve.getLength() * 10)).map((p) => [p.x, p.z])
  return { name, width, points }
}
function rivers() {
  return [
    stream('Fırat', 1.08, [
      [27.5, 1.2],
      [26.3, 3],
      [22.1, 5.6],
      [20.6, 8],
      [21.2, 10.3],
      [22.6, 11],
      [23.7, 12.5],
      [26, 13.1],
      [27.7, 15.1],
      [30.45, 15.9],
      [31.1, 17.5],
      [31.95, 18.6],
      [31.63, 20.15],
      [32.35, 21],
      [32.05, 22.7],
      [32.75, 24.3],
      [35.45, 25.8],
      [38.65, 25.6],
      [40.1, 27.5],
      [43, 28.8],
    ]),
    stream('Dicle', 0.97, [
      [32.8, 2.1],
      [31.8, 3.9],
      [32.65, 6.5],
      [34.45, 7.2],
      [35.62, 9.25],
      [35.35, 11.7],
      [36.2, 13.35],
      [35.95, 14.88],
      [37.34, 16.66],
      [36.93, 18.45],
      [38.65, 20.6],
      [37.68, 23.4],
      [38.68, 25.6],
      [40.1, 27.5],
    ]),
    stream('Nil', 1.19, [
      [10.4, 49],
      [9.95, 37],
      [11.0, 32],
      [10.45, 29.8],
      [10.57, 27.8],
      [9.5, 25.35],
      [9.85, 23.64],
      [8.55, 22.5],
      [8.8, 20.7],
      [7.17, 19.65],
    ]),
    stream('Nil Deltası', 0.58, [
      [9.85, 23.64],
      [10.4, 22.5],
      [11.4, 20.38],
      [10.5, 18.53],
    ]),
    stream('Nil Deltası', 0.51, [
      [9.85, 23.64],
      [7.42, 22.47],
      [6.06, 22.88],
      [4.47, 20.3],
    ]),
  ]
}
/** Spatial index for distance to the bank. The same sampled curves drive ships and the water ribbons. */
type Station = { x: number; z: number; w: number }
export const riverRadius = (w: number, i: number) =>
  w * (0.52 + 0.05 * Math.cos(i * 0.22) + 0.038 * Math.sin(i * 0.054)) * smooth(0, 15, i)
export function riverIndex(map: MapData) {
  const bins = new Map<number, Station[]>()
  for (const line of map.rivers)
    line.points.forEach(([x, z], i) => {
      const st = { x, z, w: riverRadius(line.width, i) }
      const cx = Math.floor(x / 4),
        cz = Math.floor(z / 4)
      for (let j = cz - 1; j <= cz + 1; j++)
        for (let k = cx - 1; k <= cx + 1; k++) {
          const key = k + j * 1024
          if (!bins.has(key)) bins.set(key, [])
          bins.get(key)!.push(st)
        }
    })
  return (x: number, z: number) => {
    const b = bins.get(Math.floor(x / 4) + Math.floor(z / 4) * 1024)
    let sq = 100,
      w = 0
    if (b)
      for (let i = 0; i < b.length; i++) {
        const st = b[i],
          d = (x - st.x) ** 2 + (z - st.z) ** 2
        if (d < sq) {
          sq = d
          w = st.w
        }
      }
    return Math.sqrt(sq) - w
  }
}
const cityLocations = starts.map(([, , q, r]) => coords(q, r))
function nearCity(x: number, z: number) {
  let d = 16
  for (const c of cityLocations) d = Math.min(d, (x - c.x) ** 2 + (z - c.z) ** 2)
  return Math.sqrt(d)
}
function coastDistance(x: number, z: number) {
  const med = Math.max(
    z - 21 + 0.93 * Math.cos(0.49 * x),
    8 + 0.1 * x - z + 1.75 * Math.cos(x * 0.45),
    x - 16.05 + 1.55 * Math.sin(0.33 * z + 0.9),
  )
  const persian = Math.max(
    26.45 + 0.24 * (x - 40) - z,
    40.4 - x + 0.25 * (z - 27),
    z - 32.41 - 0.45 * (x - 42),
  )
  const red = Math.max(24 - z, Math.abs(x - 14.27 - 0.48 * (z - 24)) - 1.37 - 0.066 * (z - 28))
  return (
    Math.min(
      med,
      persian,
      red,
      z + 1.42 + 1.34 * Math.cos(x * 0.2),
      Math.hypot((55 - x) * 1.3, z - 6) - 5.3,
    ) +
    0.96 * (noise(0.89 * x, 0.89 * z) - 0.5) +
    0.39 * (noise(2.2 * x, 2.2 * z) - 0.5)
  )
}
function mountains(x: number, z: number) {
  const dz = noise(x * 0.37, z * 0.37) - 0.5
  const zagros = smooth(6.1, 1.4, Math.abs(x - 37.95 - 0.386 * z - 2.9 * dz)) * smooth(26, 18, z)
  const taurus =
    smooth(4.7, 1.1, Math.abs(z - 5.1 - 1.9 * Math.sin(x * 0.15) - 2.1 * dz)) * smooth(40, 27, x)
  const levant =
    smooth(2.6, 0.2, Math.abs(x - 16.8 + 1.96 * dz)) * smooth(23, 16, z) * smooth(8, 14, z) * 0.66
  return Math.max(zagros, taurus, levant)
}
export function geography(map: MapData) {
  const bankDistance = riverIndex(map)
  return (x: number, z: number) => {
    const bank = bankDistance(x, z),
      coast = coastDistance(x, z),
      wet = Math.min(bank, coast)
    const town = nearCity(x, z)
    const a = noise(0.46 * x, 0.46 * z),
      b = noise(1.3 * x, 1.3 * z),
      c = noise(3.1 * x, 3.1 * z)
    const range = mountains(x, z) * smooth(0.17, 2.07, wet) * smooth(1.21, 3.1, town)
    const peak = range * (0.52 + 1.27 * noise(0.85 * x, 0.82 * z) + 0.55 * b + 0.31 * c)
    const garden =
      smooth(3.8, 0.2, bank + 0.85 * (a - 0.5) + 0.55 * (b - 0.5)) * 0.74 + smooth(4, 1.3, town) * 0.24
    const grass = 0.48 * smooth(20, 6, z) + 0.36 * smooth(3.5, 0.1, coast) + 0.14 * a + 0.12 * b
    const moisture = clamp((garden + grass) * smooth(0.78, 0.26, range) + 0.21 * (c - 0.45))
    const hill =
      (0.07 * a + 0.07 * b + 0.05 * c + 0.094 * noise(0.68 * x, 0.72 * z) + 0.03) * smooth(0.65, 2.1, town)
    const dune =
      (1 - moisture) *
      smooth(2, 5, town) *
      smooth(1.2, 4, wet) *
      Math.pow(1 - Math.abs(2 * noise(0.68 * x, 0.99 * z + 0.77 * x) - 1), 3) *
      0.27
    const y =
      wet < 0 ? Math.max(-0.24, wet * 0.67) : smooth(0, 0.41, wet) * (0.108 + hill * 0.66 + dune + peak)
    return { y, moisture, range, coast, bank, wet, town }
  }
}
export function makeMap(): MapData {
  const map: MapData = { tiles: [], rivers: rivers() }
  const info = geography(map),
    rng = random(34)
  for (let r = 0; r < ROWS; r++)
    for (let q = 0; q < COLS; q++) {
      const id = tileId(q, r),
        { x, z } = coords(q, r),
        f = info(x, z),
        { y } = f
      const river = f.bank < 1.68
      const biome: Biome =
        f.coast < 0
          ? 'sea'
          : f.range > 0.43
            ? 'mountain'
            : river && z > 23.65 && x > 34.8
              ? 'marsh'
              : river || f.moisture > 0.71
                ? 'plain'
                : f.moisture > 0.35
                  ? 'steppe'
                  : 'desert'
      const neighbors: number[] = []
      for (let side = 0; side < 6; side++) {
        const a = (side * tau) / 6,
          n = nearest(x + Math.sqrt(3) * Math.cos(a), z + Math.sqrt(3) * Math.sin(a))
        if (n >= 0) neighbors.push(n)
      }
      const options: Resource[] =
        biome === 'mountain'
          ? ['copper', 'silver', 'tin', 'wood']
          : biome === 'steppe'
            ? ['barley', 'wood', 'wood', 'copper']
            : biome === 'desert'
              ? ['tin', 'silver', 'clay', 'copper']
              : ['barley', 'barley', 'clay', 'wood']
      const resource =
        biome !== 'sea' && f.town > 1.3 && rng() < 0.28 ? options[Math.floor(rng() * 4)] : undefined
      const tile: Tile = { id, q, r, x, z, y: Math.max(0, y), river, biome, resource, neighbors }
      map.tiles.push(tile)
    }
  return map
}

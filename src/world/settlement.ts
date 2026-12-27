import * as T from 'three'
import { profiles } from '../engine'
import type { City, State, Unit } from '../types'
import type { Ground } from './land'
import { random, tau } from './geography'
import { Batch, DetailGroup, mixed, palm, standard } from './models'
import { Decals, type Point } from './decals'

function tint(owner: Unit['owner']) {
  return owner === 'raider' ? 0x43243c : parseInt(profiles[owner].color.slice(1), 16)
}
function settlement(b: Batch, c: City) {
  const r = random(c.tile + 773)
  const accent = tint(c.owner),
    blue = c.owner === 'babylon' ? 0x124a8e : accent
  const wall = c.buildings.includes('wall'),
    hasTemple = c.buildings.includes('ziggurat')
  const radius = 0.982,
    wh = wall ? 0.292 : 0.181
  // A fortified enclosure. Towers and the blue-glazed gate frame the procession road.
  b.add('post', 0xc89658, 0, 0.007, 0, 2.18, 0.13, 2.18)
  for (let side = 0; side < 8; side++) {
    const a = (tau * side) / 8,
      dx = Math.sin(a),
      dz = Math.cos(a)
    const project = (u: number, v: number): Point => [dz * u + dx * v, -dx * u + dz * v]
    function block(color: number, u: number, y: number, v: number, w: number, h: number, d: number) {
      const [x, z] = project(u, v)
      b.box(color, x, y, z, w, h, d, a)
    }
    const gate = side === 0
    block(0xbf824b, 0, wh * 0.5, radius, 0.84, wh + 0.11, 0.085)
    block(0xeec780, 0, wh + 0.035, radius, 0.813, 0.044, 0.1)
    for (let k = -4; k <= 4; k++) {
      if (gate && Math.abs(k) < 2) continue
      block(0xd6a461, k * 0.087, wh + 0.083, radius, 0.047, 0.067, 0.083)
    }
    block(0xd39c62, 0.398, wh * 0.58, radius, 0.151, wh * 1.57, 0.168)
    block(0xf8cf86, 0.398, wh * 1.39, radius, 0.189, 0.052, 0.197)
    if (gate) {
      for (const sign of [-1, 1]) {
        block(blue, sign * 0.133, wh * 0.73, 1, 0.115, wh * 1.68 + 0.123, 0.162)
        block(0xffce53, sign * 0.133, wh * 1.57 + 0.06, 1, 0.147, 0.042, 0.193)
        block(0xe4b64a, sign * 0.133, wh * 0.83, 1.088, 0.046, 0.047, 0.027)
      }
      block(0x3e2921, 0, wh * 0.51, 1.045, 0.146, wh * 1.21, 0.04)
      block(blue, 0, wh * 1.24, 1.02, 0.18, 0.065, 0.14)
    }
  }
  // Flat roofs, mud brick courtyards, and outlying dwellings follow population.
  const house = (x: number, z: number, k: number) => {
    const width = (0.109 + 0.111 * r()) * k,
      h = (0.115 + 0.25 * r()) * k,
      d = (0.12 + 0.098 * r()) * k
    const clay = mixed(0xae6738, 0xf2c78a, r())
    b.box(clay, x, h * 0.47, z, width, h + 0.04, d)
    b.box(mixed(clay, 0xffda99, 0.66), x, h, z, width + 0.018, 0.031, d + 0.018)
    if (r() < 0.69) b.box(0x54301a, x, 0.084, z + d * 0.5, width * 0.26, 0.107, 0.018)
    if (r() < 0.41) b.box(0xc9945d, x + width * 0.19, h + 0.05, z - d * 0.12, width * 0.48, 0.094, d * 0.68)
  }
  for (let k = 0; k < 24 + c.pop * 4; k++) {
    const a = r() * tau,
      rad = 0.48 + r() * 0.4,
      x = Math.cos(a) * rad,
      z = Math.sin(a) * rad
    if (z < 0 || Math.abs(x) > 0.22) house(x, z, 1)
  }
  for (let k = 0; k < Math.min(38, c.pop * 3); k++) {
    const a = r() * tau,
      x = Math.cos(a) * 1.18,
      z = Math.sin(a) * 1.18
    if (z < 0 || Math.abs(x) > 0.28) house(x, z, 0.63)
  }
  for (let i = 0; i < 15; i++) {
    const a = r() * tau,
      x = Math.cos(a) * 1.094,
      z = Math.sin(a) * 1.094
    if (z < 0 || Math.abs(x) > 0.34) palm(b, x, 0, z, 0.34 + r() * 0.36, r, true)
  }
  const levels = hasTemple ? (c.pop >= 7 ? 3 : 2) : 1
  if (['c3', 'c9'].includes(c.id) && hasTemple) {
    b.add('pyramid', 0xedc387, 0, 0.57, -0.06, 1.7, 1.14, 1.7, Math.PI / 4)
    b.add('pyramid', 0xffce38, 0, 1.088, -0.06, 0.195, 0.126, 0.195, Math.PI / 4)
    for (const sign of [-1, 1]) {
      b.box(0xe6ac6b, 0.22 * sign, 0.33, 0.59, 0.084, 0.58, 0.084)
      b.add('cap', 0xf4cb6a, 0.22 * sign, 0.657, 0.59, 0.117, 0.115, 0.117)
    }
  } else if (['c2', 'c8'].includes(c.id) && hasTemple) {
    // A gate flanked by two projecting towers, backed by a walled citadel.
    b.box(0xae7544, 0, 0.28, -0.04, 1.23, 0.55, 1.07)
    b.box(0xdcb16d, 0, 0.6, -0.13, 0.94, 0.41, 0.73)
    b.box(0x9b4f30, 0, 0.82, -0.13, 1.04, 0.06, 0.83)
    b.box(0x5c3927, 0, 0.21, 0.528, 0.26, 0.42, 0.05)
    for (const side of [-1, 1]) {
      b.box(0xe6bf86, side * 0.36, 0.45, 0.42, 0.36, 0.9, 0.4)
      b.box(0x9a5232, side * 0.36, 0.72, 0.42, 0.39, 0.05, 0.45)
      b.box(0xffdc9c, side * 0.36, 0.9, 0.42, 0.39, 0.09, 0.45)
      for (let i = -1; i < 2; i++) {
        b.box(0xf4c28a, side * 0.36 + i * 0.14, 0.99, 0.6, 0.077, 0.12, 0.075)
        b.box(0xf4c28a, side * 0.36 + i * 0.14, 0.99, 0.24, 0.077, 0.12, 0.075)
        b.box(0x6b4029, side * 0.36 + i * 0.1, 0.59, 0.624, 0.038, 0.09, 0.018)
      }
      standard(b, side * 0.38, 0.92, 0.4, 0.44, accent)
      b.add('stone', 0xbd9c74, side * 0.192, 0.127, 0.765, 0.125, 0.28, 0.19)
    }
  } else {
    let top = 0.05
    for (let i = 0; i < levels; i++) {
      const side = 0.968 - 0.208 * i,
        h = 0.32 - 0.048 * i
      b.box([0xbc6c36, 0xcd8445, 0xdc9956][i], 0, top + h * 0.5, -0.07, side, h, side)
      for (let k = -3; k <= 3; k++) {
        const a = k * side * 0.148
        b.box(0xe3a35e, a, top + h * 0.5, side * 0.5 - 0.065, 0.033, h, 0.031)
        for (const sign of [-1, 1])
          b.box(0xe7ac70, sign * side * 0.5, top + h * 0.5, a - 0.07, 0.033, h, 0.044)
      }
      top += h
      b.box(0xf9d593, 0, top, -0.07, side + 0.043, 0.059, side + 0.043)
      b.box(i % 2 === 0 ? blue : 0x9e4424, 0, top - 0.052, -0.07, side + 0.031, 0.031, side + 0.031)
    }
    const stairs = levels * 5
    for (let i = 0; i < stairs; i++) {
      const h = ((i + 1) * top) / stairs
      b.box(i % 2 ? 0xeac78b : 0xf7d699, 0, h * 0.5, 0.797 - (0.565 * i) / stairs, 0.188, h, 0.059)
    }
    const slope = Math.atan2(top, 0.565)
    for (const sign of [-1, 1])
      b.box(0xe5b367, sign * 0.105, top * 0.5 + 0.039, 0.52, 0.032, 0.086, Math.hypot(0.565, top), 0, slope)
    b.box(blue, 0, top + 0.148, -0.07, 0.336, 0.272, 0.314)
    b.box(0x251a1b, 0, top + 0.122, 0.093, 0.1, 0.179, 0.024)
    b.box(0xffca4a, 0, top + 0.281, -0.07, 0.393, 0.046, 0.366)
    for (let i = -2; i <= 2; i++) b.box(0xe7b452, i * 0.076, top + 0.328, 0.077, 0.041, 0.065, 0.06)
    standard(b, -0.167, top + 0.28, -0.165, 0.354, accent)
  }
  if (c.buildings.includes('market'))
    for (let i = 0; i < 4; i++)
      b.box(i % 2 ? 0xa53325 : 0xffdc9d, -0.62 + i * 0.098, 0.203, 1.062, 0.095, 0.081, 0.28)
  if (c.buildings.includes('temple')) b.box(0xeec070, 0.62, 0.286, 0.34, 0.31, 0.512, 0.303)
  if (c.buildings.includes('archive')) b.box(0xe1c28a, -0.58, 0.245, -0.38, 0.45, 0.487, 0.38)
  if (c.buildings.includes('granary'))
    for (let i = 0; i < 3; i++) b.add('post', 0xd19c61, -0.64, 0.21, -0.09 + i * 0.175, 0.186, 0.428, 0.186)
  if (c.buildings.includes('foundry')) b.add('post', 0x75402e, 0.556, 0.32, -0.41, 0.173, 0.649, 0.173)
}
export function cities(root: T.Group, s: State, g: Ground) {
  const levels = new DetailGroup(),
    coarse = new Batch(),
    batch = new Batch(coarse),
    shade = new Decals(g, 0.043),
    irrigation = new Decals(g, 0.065)
  for (const c of s.cities) {
    const t = s.map.tiles[c.tile],
      scale = (c.capital ? 1 : 0.74) * Math.min(1.1, 0.878 + c.pop * 0.017)
    batch.at(t.x, t.y, t.z, c.capital ? -0.39 : 0.28, scale)
    shade.disk(t.x, t.z, 1.24 * scale, 0x654020, 18)
    settlement(batch, c)
    if (c.buildings.includes('canal')) {
      let best = Infinity,
        dest: Point = [t.x, t.z]
      for (const line of s.map.rivers)
        for (const point of line.points) {
          const d = Math.hypot(point[0] - t.x, point[1] - t.z)
          if (d < best) {
            best = d
            dest = point
          }
        }
      const z = t.z + 1.35,
        x = t.x + 1.6
      const path: Point[] = [dest, [dest[0], z], [x, z], [x, t.z - 1.47], [t.x - 1.39, t.z - 1.47]]
      for (let i = 1; i < path.length; i++) {
        const a = path[i - 1],
          b = path[i]
        irrigation.line(
          a,
          b,
          0.116,
          c.irrigating ? 0x217c8b : 0x845435,
          Math.ceil(Math.hypot(a[0] - b[0], a[1] - b[1]) * 9),
        )
      }
    }
  }
  batch.draw(levels.near)
  coarse.draw(levels.far)
  root.add(levels)
  shade.draw(root, 0.47)
  irrigation.draw(root)
  return levels
}

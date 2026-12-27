import * as T from 'three'
import { profiles } from '../engine'
import type { City, State } from '../types'
import { awning, district, glazes, monument, tradition } from './architecture'
import type { Ground } from './land'
import { random, tau } from './geography'
import { Batch, DetailGroup, mixed, palm } from './models'
import { Decals, type Point } from './decals'

function settlement(b: Batch, c: City) {
  const n = tradition(c),
    accent = parseInt(profiles[c.owner].color.slice(1), 16)
  const blue = glazes[n],
    wall = c.buildings.includes('wall')
  const radius = 0.977,
    wh = wall ? 0.292 : 0.166
  const cladding = n === 'hatti' ? 0xa99078 : n === 'egypt' ? 0xe2aa64 : 0xbf824b
  b.add('post', 0xc89658, 0, 0.007, 0, 2.23, 0.13, 2.23)
  b.box(0xd6a76d, 0, 0.033, 0, 1.691, 0.076, 1.632)
  b.box(0xf9d291, 0, 0.076, 0.726, 0.267, 0.024, 0.885)
  for (const sign of [-1, 1]) b.box(blue, 0.112 * sign, 0.089, 0.726, 0.019, 0.013, 0.885)
  // Project the octagonal curtain walls around an open axial street.
  for (let side = 0; side < 8; side++) {
    const a = (tau * side) / 8,
      dx = Math.sin(a),
      dz = Math.cos(a)
    const project = (u: number, v: number): Point => [dz * u + dx * v, -dx * u + dz * v]
    function block(color: number, u: number, y: number, v: number, w: number, h: number, d: number) {
      const [x, z] = project(u, v)
      b.box(color, x, y, z, w, h, d, a)
    }

    if (side === 0) {
      for (const sign of [-1, 1]) {
        block(cladding, 0.318 * sign, wh * 0.5, radius, 0.19, wh + 0.11, 0.085)
        block(0xeec780, 0.318 * sign, wh + 0.035, radius, 0.194, 0.044, 0.1)
      }
    } else {
      block(cladding, 0, wh * 0.5, radius, 0.84, wh + 0.11, 0.085)
      block(0xeec780, 0, wh + 0.035, radius, 0.813, 0.044, 0.1)
      for (let k = -3; k <= 3; k++) block(0xd6a461, k * 0.093, wh + 0.083, radius, 0.055, 0.061, 0.084)
    }
    block(cladding, 0.398, wh * 0.58, radius, 0.151, wh * 1.57, 0.168)
    block(0xf8cf86, 0.398, wh * 1.39, radius, 0.189, 0.052, 0.197)
  }

  // Stepped, glazed gate with a recessed arched opening and rows of rosettes.
  const tower = wh + (n === 'babylon' ? 0.322 : 0.227)
  for (const sign of [-1, 1]) {
    const x = 0.182 * sign
    b.box(blue, x, tower / 2, 0.973, 0.172, tower, 0.19)
    b.box(0xecad47, x, tower - 0.056, 0.973, 0.19, 0.029, 0.207)
    b.box(0xffd361, x, tower, 0.973, 0.205, 0.042, 0.218)
    for (const dx of [-0.069, 0, 0.069]) b.box(blue, x + dx, tower + 0.052, 1.043, 0.047, 0.061, 0.059)
    for (const k of [0.35, 0.66])
      b.box(0xffcc58, x, tower * k, 1.078, 0.061, 0.061, 0.023, 0, 0, Math.PI / 4)
  }
  const lintel = tower - 0.183
  b.box(blue, 0, lintel + 0.029, 0.967, 0.203, 0.115, 0.165)
  b.box(0x35221b, 0, lintel * 0.52, 0.913, 0.19, lintel, 0.049)
  for (let k = -3; k <= 3; k++) {
    const angle = (k * Math.PI) / 7
    b.box(
      0xf4bb59,
      Math.sin(angle) * 0.095,
      lintel - 0.079 + Math.cos(angle) * 0.095,
      1.054,
      0.047,
      0.029,
      0.032,
      0,
      0,
      -angle,
    )
  }

  // Each lot has its own seed. Adding households or a new complex does not
  // shuffle the rest of the town or change any unrelated roof colour.
  function house(x: number, z: number, k: number, lot: number) {
    const r = random(c.tile * 932 + lot * 347)
    const width = (0.129 + 0.048 * r()) * k,
      h = (0.16 + 0.206 * r()) * k,
      d = (0.12 + 0.072 * r()) * k
    const clay = mixed(cladding, 0xf3d79e, r())
    b.box(clay, x, h * 0.45, z, width, h + 0.059, d)
    b.box(mixed(clay, 0xffda99, 0.68), x, h, z, width + 0.012, 0.031, d + 0.012)
    b.box(0x633925, x, 0.073, z + d / 2, width * 0.22, 0.11, 0.012)
    if (r() < 0.45) b.box(0xbd874e, x + width * 0.143, h + 0.049, z - 0.015, width * 0.558, 0.092, d * 0.58)
    else if (r() < 0.52) b.box(r() < 0.5 ? 0xad3e27 : blue, x, h + 0.021, z, width * 0.63, 0.013, d * 0.85)
  }
  const built = (kind: City['buildings'][number]) => c.buildings.includes(kind)
  const project = Boolean(c.project || c.district)
  for (const sign of [-1, 1]) {
    for (let i = 0; i < 5; i++) {
      const z = (i - 2) * 0.204
      if (sign < 0 && (i < 2 ? built('archive') : built('granary'))) continue
      if (sign < 0 && i === 4 && built('temple')) continue
      if (sign > 0 && ((i < 2 && built('foundry')) || (i > 3 && project))) continue
      house(sign * (0.665 + (i % 2) * 0.136), z, 1, 20 + sign * (i + 1))
    }
    if (sign > 0 ? !project : !built('temple')) {
      house(sign * 0.363, 0.461, 0.933, 21 + sign)
      house(sign * 0.534, 0.567, 0.89, 27 + sign)
    }
    for (let i = 0; i < 2; i++) {
      house((0.285 + i * 0.213) * sign, -0.767, 0.824, 33 + sign * (i + 1))
      house((0.303 + i * 0.201) * sign, 0.762, 0.83, 43 + sign * (i + 1))
    }
  }
  // Equally spaced suburbs grow outwards in rings, with alternating sites
  // reserved for palm groves and an unbroken road to the south gate.
  const r = random(c.tile + 871)
  for (let i = 0; i < 32; i++) {
    const a = (tau * i) / 32,
      x = Math.sin(a) * 1.167,
      z = Math.cos(a) * 1.167
    if (z > 0 && Math.abs(x) < 0.342) continue
    if (i % 3 === 0) {
      if (i === 30 && built('market')) continue
      palm(b, x, 0, z, 0.365 + r() * 0.352, r, true)
    } else if ((i * 11) % 32 <= Math.min(32, c.pop * 2 + 6)) {
      house(x, z, 0.734, 100 + i)
    }
  }
  monument(b, c, n, accent)
  if (project) district(b, c, accent)
  if (built('market')) awning(b, -0.453, 0.226, 1.15, 0xbc3a1d)
  if (built('temple')) {
    b.box(0xeec070, -0.449, 0.247, 0.482, 0.341, 0.49, 0.303)
    b.box(blue, -0.449, 0.49, 0.482, 0.375, 0.061, 0.334)
    b.box(0x57412b, -0.449, 0.206, 0.635, 0.081, 0.273, 0.036)
    b.add('pyramid', 0xd99246, -0.449, 0.594, 0.482, 0.415, 0.155, 0.415, Math.PI / 4)
  }
  if (built('archive')) {
    b.box(0xe0b878, -0.701, 0.234, -0.316, 0.28, 0.461, 0.358)
    b.box(0x914622, -0.701, 0.475, -0.316, 0.309, 0.046, 0.389)
    b.box(0xffdda2, -0.701, 0.536, -0.316, 0.222, 0.097, 0.23)
  }
  if (built('granary'))
    for (let i = 0; i < 3; i++) {
      const z = -0.037 + i * 0.196
      b.add('post', 0xd19c61, -0.731, 0.214, z, 0.186, 0.428, 0.186)
      b.add('cap', 0xf2bd69, -0.731, 0.459, z, 0.178, 0.092, 0.178)
    }
  if (built('foundry')) {
    b.box(0xa05933, 0.711, 0.155, -0.308, 0.243, 0.298, 0.291)
    b.add('post', 0x75402e, 0.71, 0.328, -0.31, 0.173, 0.649, 0.173)
    b.add('post', 0xff9347, 0.71, 0.655, -0.31, 0.104, 0.026, 0.104)
  }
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

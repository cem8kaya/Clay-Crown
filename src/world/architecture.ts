import type { City, Nation } from '../types'
import { starts } from '../types/hex'
import { random } from './geography'
import { Batch, palm, standard } from './models'

const gold = 0xffc34a,
  shadow = 0x352324,
  ivory = 0xffe0a1,
  cedar = 0x774723
const sides = [-1, 1]
// Local masonry survives a change of ruler. Only the standards switch hands.
export function tradition(c: City): Nation {
  return starts.find(([name]) => name === c.name)?.[1] ?? c.owner
}
export const glazes: Record<Nation, number> = {
  babylon: 0x16488e,
  assyria: 0x9c3425,
  hatti: 0x783925,
  egypt: 0x1d6278,
  elam: 0x087f74,
}

function stairs(b: Batch, top: number, foot: number, depth: number, count: number) {
  const step = depth / count
  for (let i = 0; i < count; i++) {
    const h = (top * (i + 1)) / count
    b.box(i % 2 ? 0xe2ad66 : ivory, 0, h / 2, foot - step * (i + 0.5), 0.19, h, step + 0.001)
  }
  for (const sign of sides)
    b.box(
      0xbc763f,
      sign * 0.111,
      top / 2 + 0.035,
      foot - depth / 2,
      0.034,
      0.071,
      Math.hypot(top, depth),
      0,
      Math.atan2(top, depth),
    )
}

function ziggurat(b: Batch, n: Nation, tiers: number, flag: number) {
  const elam = n === 'elam',
    glaze = glazes[n]
  const brick = elam ? [0xa34d2c, 0xb94f28, 0xc86b34] : [0xba6834, 0xc67d42, 0xe6a25a]
  let top = 0.04
  for (let i = 0; i < tiers; i++) {
    const side = 0.97 - i * 0.21,
      h = 0.29 - 0.034 * i,
      y = top + h / 2,
      front = side / 2 - 0.2
    b.box(brick[i], 0, y, -0.2, side, h, side)
    for (let k = -2; k <= 2; k++) {
      const a = k * side * 0.21
      if (k) b.box(0xefbb76, a, y, front, 0.054, h, 0.048)
      for (const sign of sides) b.box(0xe29a58, (sign * side) / 2, y, a - 0.2, 0.046, h, 0.06)
    }
    top += h
    b.box(i === 1 && !elam ? 0xa42d18 : glaze, 0, top - 0.046, -0.2, side + 0.042, 0.071, side + 0.042)
    b.box(ivory, 0, top, -0.2, side + 0.052, 0.036, side + 0.052)
    if (elam) {
      for (const sign of sides) b.box(glaze, sign * side * 0.474, top + 0.043, -0.2, 0.055, 0.055, side)
    }
  }
  stairs(b, top, 0.762, 0.483 + (tiers - 1) * 0.076, tiers * 4)
  const y = top + 0.143
  b.box(glaze, 0, y, -0.2, 0.356, 0.278, 0.343)
  b.box(shadow, 0, y - 0.034, -0.024, 0.11, 0.192, 0.028)
  b.box(gold, 0, y + 0.118, -0.2, 0.41, 0.055, 0.397)
  b.box(elam ? glaze : 0xdd8c32, 0, y + 0.154, -0.2, 0.354, 0.031, 0.35)
  for (const sign of sides) {
    b.box(ivory, sign * 0.131, y - 0.015, -0.023, 0.038, 0.238, 0.045)
    b.box(gold, sign * 0.137, y + 0.181, -0.06, 0.048, 0.075, 0.06)
    if (elam)
      for (const z of [-0.348, -0.051])
        b.add('cap', gold, sign * 0.145, y + 0.235, z, 0.087, 0.22, 0.081, 0, 0, -sign * 0.28)
    if (n === 'babylon' && tiers >= 2) {
      // Hanging planters and dwarfed date palms on the upper terrace.
      const x = sign * (tiers === 3 ? 0.33 : 0.44)
      b.box(0x4d762c, x, top - 0.19, -0.2, 0.102, 0.09, 0.46)
      palm(b, x, top - 0.171, -0.3, 0.29, random(sign + 436), false)
    }
  }
  standard(b, -0.14, y + 0.166, -0.31, 0.319, flag)
}

// The Egyptian sanctuary has a gold-capped pyramid, scarlet and blue cavetto
// cornices, paired obelisks and a colonnade facing the river.
function nile(b: Batch, tiers: number, flag: number) {
  const blue = glazes.egypt
  if (tiers > 1) {
    const h = tiers === 3 ? 1.08 : 0.87
    b.add('pyramid', 0xedc487, 0, h / 2, -0.312, 1.26, h, 1.26, Math.PI / 4)
    b.add('pyramid', gold, 0, h * 0.95, -0.312, 0.179, h * 0.138, 0.179, Math.PI / 4)
  } else {
    b.box(0xd39b58, 0, 0.22, -0.36, 0.615, 0.425, 0.55)
    b.box(ivory, 0, 0.432, -0.36, 0.67, 0.054, 0.59)
    b.box(blue, 0, 0.37, -0.36, 0.635, 0.045, 0.56)
  }
  for (const side of sides) {
    const x = side * 0.265
    b.box(0xd79559, x, 0.189, 0.16, 0.368, 0.361, 0.225)
    b.box(0xeabc79, x, 0.411, 0.16, 0.314, 0.19, 0.2)
    b.box(0xad4325, x, 0.484, 0.16, 0.339, 0.042, 0.212)
    b.box(blue, x, 0.519, 0.16, 0.365, 0.046, 0.244)
    b.box(ivory, x, 0.554, 0.16, 0.373, 0.041, 0.25)
    for (let i = 0; i < 3; i++) {
      const z = 0.018 - i * 0.165
      b.add('post', 0xffcc7d, 0.445 * side, 0.224, z, 0.106, 0.411, 0.11)
      b.add('post', blue, 0.445 * side, 0.391, z, 0.141, 0.063, 0.14)
    }
    b.box(0xe3b375, 0.445 * side, 0.442, -0.144, 0.15, 0.047, 0.54)
    const needleX = side * 0.184
    b.box(0xfbd58d, needleX, 0.374, 0.398, 0.082, 0.666, 0.082)
    b.add('pyramid', gold, needleX, 0.771, 0.398, 0.115, 0.128, 0.115, Math.PI / 4)
    b.box(0xab6a32, needleX, 0.107, 0.398, 0.127, 0.104, 0.127)
    b.box(0xaf602c, x, 0.23, 0.287, 0.04, 0.308, 0.019)
  }
  b.box(shadow, 0, 0.167, 0.151, 0.17, 0.296, 0.182)
  b.box(blue, 0, 0.346, 0.159, 0.228, 0.111, 0.19)
  b.add('post', gold, 0, 0.353, 0.267, 0.088, 0.029, 0.088, 0, Math.PI * 0.5)
  standard(b, -0.366, 0.575, 0.148, 0.405, flag)
}

// Low Hittite stone ramparts and projecting towers or a taller Assyrian
// palace of red-glazed brick with matching stone guardians.
function citadel(b: Batch, n: 'hatti' | 'assyria', tiers: number, flag: number) {
  const assyria = n === 'assyria',
    trim = glazes[n],
    roof = tiers > 1 ? (assyria ? 0.976 : 0.788) : 0.529
  const stone = assyria ? 0xe5b471 : 0xb99976
  b.box(stone, 0, roof * 0.41, -0.243, 0.924, roof * 0.82, 0.84)
  b.box(0xe8b478, 0, roof * 0.84, -0.278, 0.683, roof * 0.306, 0.55)
  b.box(trim, 0, roof - 0.03, -0.278, 0.746, 0.075, 0.598)
  if (assyria) {
    b.box(ivory, 0, roof + 0.025, -0.278, 0.791, 0.051, 0.643)
    for (let i = -2; i <= 2; i++) {
      b.box(trim, i * 0.126, roof + 0.066, 0.026, 0.062, 0.095, 0.062)
      b.box(shadow, i * 0.12, roof - 0.156, 0.006, 0.047, 0.124, 0.032)
    }
  } else {
    for (const sign of sides)
      b.box(0xb65531, sign * 0.192, roof + 0.083, -0.28, 0.46, 0.055, 0.677, 0, 0, -sign * 0.535)
    b.box(0xe0bd73, 0, roof + 0.063, -0.28, 0.365, 0.18, 0.579)
    b.box(cedar, 0, roof + 0.213, -0.28, 0.062, 0.069, 0.684)
  }
  for (const sign of sides) {
    const x = sign * 0.323,
      h = roof * (assyria ? 0.759 : 1.04)
    b.box(stone, x, h * 0.48, 0.118, 0.316, h, 0.333)
    b.box(trim, x, h * 0.746, 0.118, 0.347, 0.076, 0.358)
    b.box(assyria ? 0xfadb9b : 0xe9b570, x, h, 0.118, 0.358, 0.088, 0.392)
    for (let i = -1; i <= 1; i++) {
      b.box(stone, x + i * 0.132, h + 0.078, 0.257, 0.076, 0.113, 0.078)
      b.box(shadow, x + i * 0.082, h * 0.54, 0.288, 0.034, 0.111, 0.016)
    }
    b.box(0xaf8a5a, sign * 0.153, 0.156, 0.407, 0.104, 0.212, 0.219)
    b.add('stone', ivory, sign * 0.153, 0.299, 0.477, 0.138, 0.164, 0.166)
    if (assyria) b.add('post', trim, sign * 0.153, 0.425, 0.477, 0.1, 0.112, 0.112)
    standard(b, x, h + 0.035, 0.094, 0.397, flag)
  }
  b.box(shadow, 0, roof * 0.268, 0.197, 0.236, roof * 0.556, 0.076)
  b.box(trim, 0, roof * 0.59, 0.19, 0.322, 0.094, 0.119)
  b.box(gold, 0, roof * 0.588, 0.259, 0.093, 0.093, 0.022, 0, 0, Math.PI / 4)
}

export function monument(b: Batch, c: City, n: Nation, flag: number) {
  const tiers = c.buildings.includes('ziggurat') ? (c.pop >= 7 ? 3 : 2) : 1
  if (n === 'egypt') nile(b, tiers, flag)
  else if (n === 'hatti' || n === 'assyria') citadel(b, n, tiers, flag)
  else ziggurat(b, n, tiers, flag)
}

export function awning(b: Batch, x: number, y: number, z: number, colour: number) {
  for (const sign of sides) b.box(cedar, x + 0.174 * sign, y * 0.5, z, 0.024, y, 0.035)
  for (let i = -2; i <= 2; i++)
    b.box(i % 2 ? ivory : colour, x + 0.084 * i, y, z, 0.084, 0.037, 0.234, 0, 0.22)
}

// Reserve a plot on the eastern side of the ceremonial avenue. Its footprint
// stays clear of the main stairs and each district is legible from above.
export function district(b: Batch, c: City, flag: number) {
  const x = 0.481,
    z = 0.5
  b.box(0xcf8d50, x, 0.11, z, 0.466, 0.171, 0.336)
  if (c.project) {
    const height = 0.519 - Math.min(c.project.remaining, 4) * 0.068
    b.box(0xd6aa6a, x, height / 2, z, 0.381, height, 0.252)
    for (const a of sides)
      for (const d of sides) b.box(cedar, x + a * 0.209, 0.349, z + d * 0.141, 0.039, 0.69, 0.037)
    for (const y of [0.328, 0.563]) {
      b.box(0x904a20, x, y, z + 0.139, 0.432, 0.03, 0.052)
      b.box(0x904a20, x, y, z - 0.139, 0.432, 0.03, 0.052)
    }
    b.box(cedar, x, 0.389, z + 0.168, 0.027, 0.492, 0.029, 0, 0, 0.789)
    return
  }
  switch (c.district) {
    case 'gardens': {
      const r = random(c.tile + 650)
      for (const s of sides) {
        b.box(0x43813d, x + s * 0.131, 0.218, z, 0.175, 0.075, 0.324)
        palm(b, x + s * 0.139, 0.239, z - 0.033, 0.435 + r() * 0.333, r, true)
      }
      b.box(0x2bbec2, x, 0.2, z, 0.063, 0.042, 0.323)
      break
    }
    case 'bazaar':
      b.box(cedar, x, 0.313, z, 0.419, 0.248, 0.274)
      awning(b, x, 0.474, z - 0.049, 0xac2b1a)
      awning(b, x, 0.397, z + 0.111, 0x178382)
      break
    case 'barracks':
      b.box(0xa45733, x, 0.338, z, 0.348, 0.345, 0.232)
      for (const side of sides) {
        b.box(0xc29262, x + side * 0.161, 0.337, z, 0.12, 0.623, 0.289)
        b.box(0x63352a, x + side * 0.161, 0.659, z, 0.132, 0.06, 0.303)
      }
      b.box(shadow, x, 0.352, z + 0.122, 0.102, 0.219, 0.022)
      standard(b, x - 0.14, 0.693, z, 0.39, flag)
      break
    case 'library':
      b.box(0x2c6680, x, 0.354, z - 0.048, 0.41, 0.37, 0.205)
      for (let i = -1; i < 3; i++)
        b.add('post', ivory, x + (i - 0.5) * 0.111, 0.358, z + 0.102, 0.056, 0.352, 0.057)
      b.box(gold, x, 0.548, z, 0.444, 0.041, 0.33)
      b.box(0x285581, x, 0.58, z, 0.382, 0.048, 0.297)
      b.box(ivory, x, 0.615, z, 0.194, 0.03, 0.129)
  }
}

import * as T from 'three'
import type { BattleEvent, MapData, Tile } from '../types'
import { distance } from '../types/hex'
import { clamp, random, smooth, tau } from './geography'

const lifetime = 1.48
const gold = 0xffbd52,
  ivory = 0xffefb5,
  bronze = 0x9b421d

// A cloud of soft particles. Keep its texture procedural so the offline build
// needs no files and no shaders beyond Three's standard point material.
function dustMap() {
  const pixels = new Uint8Array(32 * 32 * 4).fill(255)
  for (let i = 0; i < 1024; i++) {
    const radius = Math.hypot((i % 32) - 15.5, (i >> 5) - 15.5)
    pixels[i * 4 + 3] = Math.round(255 * (1 - smooth(0, 16, radius)))
  }
  const texture = new T.DataTexture(pixels, 32, 32)
  texture.magFilter = texture.minFilter = T.LinearFilter
  texture.needsUpdate = true
  return texture
}

function lossLabel(amount: number, counter: boolean) {
  if (typeof document === 'undefined') return
  const canvas = document.createElement('canvas')
  canvas.width = 192
  canvas.height = 96
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  ctx.beginPath()
  ctx.moveTo(4, 48)
  for (const [x, y] of [
    [26, 10],
    [166, 10],
    [188, 48],
    [166, 86],
    [26, 86],
  ])
    ctx.lineTo(x, y)
  ctx.closePath()
  ctx.fillStyle = counter ? '#3a2618' : '#701f14'
  ctx.fill()
  ctx.strokeStyle = '#f4bd67'
  ctx.lineWidth = 4
  ctx.stroke()
  ctx.font = '700 57px "Source Sans 3", sans-serif'
  ctx.fillStyle = '#fff3cb'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText('−' + amount, 96, 50, 137)
  const texture = new T.CanvasTexture(canvas)
  texture.colorSpace = T.SRGBColorSpace
  const sprite = new T.Sprite(
    new T.SpriteMaterial({
      map: texture,
      fog: false,
      depthTest: false,
      depthWrite: false,
      sizeAttenuation: false,
      toneMapped: false,
    }),
  )
  // The world camera uses a 26 degree vertical FOV. Keep the figures readable
  // at both extremes of the zoom without covering the HTML marker above.
  const scale = (2 * Math.tan((13 * Math.PI) / 180) * 32) / Math.max(320, window.innerHeight)
  sprite.scale.set(scale * 2, scale, 1)
  sprite.renderOrder = 1000
  return sprite
}

function origin(tile: Tile, city = false) {
  const height = city ? 0.87 : tile.biome === 'mountain' ? 0.69 : 0.36
  return new T.Vector3(tile.x, tile.y + height, tile.z)
}

function clash(event: BattleEvent, start: Tile, end: Tile, reduced: boolean, lane: number) {
  const group = new T.Group()
  const from = origin(start),
    to = origin(end, event.target === 'city')
  const flank = new T.Vector3(to.z - from.z, 0, from.x - to.x).normalize()
  const ranged = event.kind === 'archer' && distance(start, end) > 1
  const heavy = event.kind === 'ram' || event.outcome !== 'hit'
  const arrival = reduced ? 0 : ranged ? 0.42 : 0.29
  const numbers: { sprite: T.Sprite; delay: number }[] = []
  function label(tile: Tile, amount: number, reply: boolean) {
    if (!amount) return
    const sprite = lossLabel(amount, reply)
    if (!sprite) return
    sprite.position.set(tile.x, tile.y + 0.08, tile.z + (!reply && event.target === 'city' ? 0.84 : 0.38))
    numbers.push({ sprite, delay: reply && !reduced ? arrival + 0.24 : arrival })
    group.add(sprite)
  }
  label(end, event.hit, false)
  label(start, event.reply, true)

  const pieces = reduced ? undefined : streaks(from, to, flank, ranged, event, arrival)
  const impacts = reduced ? [] : [burst(to, arrival, heavy, 71 + end.id)]
  if (!reduced && event.reply) impacts.push(burst(from, arrival + 0.24, false, 927 + start.id))
  if (pieces) group.add(pieces.mesh)
  for (const impact of impacts) group.add(impact.cloud)
  return {
    group,
    update(t: number) {
      for (const { sprite, delay } of numbers) {
        sprite.visible = t >= delay
        sprite.center.set(0.5, 0.85 + lane - (reduced ? 0 : 0.65 * smooth(delay, lifetime, t)))
        sprite.material.opacity = reduced ? 1 : 1 - smooth(1.15, lifetime, t)
      }
      if (pieces) {
        pieces.begin(t)
        for (const impact of impacts) impact.draw(t, pieces.beam)
        pieces.finish()
      }
    },
    dispose() {
      group.removeFromParent()
      for (const { sprite } of numbers) {
        sprite.material.map?.dispose()
        sprite.material.dispose()
      }
      pieces?.dispose()
      for (const impact of impacts) impact.dispose()
      group.clear()
    },
  }
}

type Beam = (a: T.Vector3, b: T.Vector3, width: number, color: number) => void

// One dynamic instance buffer per fight for arrows, blades and fragments.
function streaks(
  from: T.Vector3,
  to: T.Vector3,
  flank: T.Vector3,
  ranged: boolean,
  event: BattleEvent,
  arrival: number,
) {
  const mesh = new T.InstancedMesh(
    new T.OctahedronGeometry(0.5),
    new T.MeshBasicMaterial({ toneMapped: false }),
    96,
  )
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  mesh.boundingSphere = new T.Sphere(to.clone(), from.distanceTo(to) + 3)
  const axis = new T.Vector3(0, 1, 0),
    direction = new T.Vector3(),
    transform = new T.Object3D(),
    tint = new T.Color()
  const beam: Beam = (a, b, width, color) => {
    direction.subVectors(b, a)
    const length = direction.length()
    if (length < 0.001 || width < 0.001) return
    transform.position.lerpVectors(a, b, 0.5)
    transform.quaternion.setFromUnitVectors(axis, direction.normalize())
    transform.scale.set(width, length, width)
    transform.updateMatrix()
    mesh.setMatrixAt(mesh.count, transform.matrix)
    mesh.setColorAt(mesh.count++, tint.setHex(color))
  }
  const head = new T.Vector3(),
    tail = new T.Vector3()
  function volley(t: number) {
    for (let i = 0; i < 5; i++) {
      const u = (t - 0.034 * i) / arrival
      if (u < 0 || u > 1) continue
      // Gravity bends each trajectory. Successive samples align the shaft
      // and its tapered trail with the flight path, even on sloping terrain.
      function arc(p: T.Vector3, v: number) {
        p.lerpVectors(from, to, v).addScaledVector(flank, (i - 2) * (0.14 + v * 0.072))
        p.y += (0.92 + i * 0.076) * 4 * v * (1 - v)
      }
      arc(head, u)
      for (let j = 0; j < 5; j++) {
        arc(tail, Math.max(0, u - 0.06 * (j + 1)))
        beam(head, tail, [0.072, 0.057, 0.044, 0.034, 0.021][j], j === 0 ? ivory : j === 1 ? bronze : gold)
        head.copy(tail)
      }
    }
  }
  function thrust(a: T.Vector3, b: T.Vector3, u: number, ram: boolean) {
    if (u < 0 || u > 1.25) return
    const advance = Math.min(1, u * u)
    for (const side of [-1, 0, 1]) {
      if (ram && side) continue
      head.lerpVectors(a, b, advance).addScaledVector(flank, 0.25 * side)
      tail.lerpVectors(a, b, Math.max(0, advance - 0.64)).addScaledVector(flank, 0.32 * side)
      const lift = ram ? 0 : Math.sin(Math.PI * advance) * 0.42
      head.y += lift
      tail.y += lift * 0.44
      const w = (ram ? 0.24 : 0.096) * (1 - smooth(1, 1.25, u))
      beam(head, tail, w, ram ? bronze : gold)
      tail.lerp(head, 0.45)
      beam(head, tail, w * 0.78, ivory)
    }
  }
  return {
    mesh,
    beam,
    begin(t: number) {
      mesh.count = 0
      if (ranged) volley(t)
      else thrust(from, to, t / arrival, event.kind === 'ram')
      if (event.reply) thrust(to, from, (t - arrival) / 0.24, false)
    },
    finish() {
      mesh.visible = mesh.count > 0
      mesh.instanceMatrix.needsUpdate = true
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
    },
    dispose() {
      mesh.dispose()
      mesh.geometry.dispose()
      mesh.material.dispose()
    },
  }
}

function burst(center: T.Vector3, delay: number, heavy: boolean, seed: number) {
  const rand = random(seed)
  const debris = Array.from({ length: heavy ? 28 : 16 }, (_, i) => {
    const angle = rand() * tau,
      speed = (0.65 + rand() * 2.45) * (heavy ? 1.2 : 1)
    const velocity = new T.Vector3(Math.sin(angle) * speed, 1.2 + rand() * 3.3, Math.cos(angle) * speed)
    return { velocity, age: rand() * 0.084, spark: i % 3 !== 0 }
  })
  const points = new T.BufferGeometry()
  const position = new T.BufferAttribute(new Float32Array(debris.length * 3), 3)
  points.setAttribute('position', position)
  points.boundingSphere = new T.Sphere(center.clone(), 4)
  const texture = dustMap()
  const material = new T.PointsMaterial({
    map: texture,
    color: 0xe6ba84,
    transparent: true,
    depthWrite: false,
    toneMapped: false,
  })
  const cloud = new T.Points(points, material)
  const a = new T.Vector3(),
    b = new T.Vector3()
  return {
    cloud,
    draw(t: number, beam: Beam) {
      const time = t - delay
      cloud.visible = time >= 0 && time < 0.84
      if (!cloud.visible) return
      material.opacity = (heavy ? 0.58 : 0.38) * (1 - smooth(0.06, 0.84, time))
      material.size = (heavy ? 1.5 : 1) * (1.4 + 3 * time)
      for (const [i, { velocity, age, spark }] of debris.entries()) {
        const u = Math.max(0, time - age)
        a.copy(center).addScaledVector(velocity, 0.42 * (1 - Math.exp(-3 * u)))
        position.setXYZ(i, a.x, center.y - 0.09 + u * (0.4 + velocity.y * 0.12), a.z)
        const fade = 1 - smooth(0.11, spark ? 0.37 : 0.6, u)
        if (!fade) continue
        const prev = Math.max(0, u - (spark ? 0.087 : 0.033))
        a.copy(center).addScaledVector(velocity, u)
        b.copy(center).addScaledVector(velocity, prev)
        a.y -= 8 * u * u
        b.y -= 8 * prev * prev
        beam(a, b, (spark ? 0.066 : 0.13) * fade, spark ? (i % 2 ? gold : ivory) : bronze)
      }
      position.needsUpdate = true
    },
    dispose() {
      points.dispose()
      material.dispose()
      texture.dispose()
    },
  }
}

export function battleEffects(live: T.Group, map: MapData) {
  const active: { fx: ReturnType<typeof clash>; time: number; tile: number }[] = []
  return {
    play(event: BattleEvent) {
      const start = map.tiles[event.from],
        end = map.tiles[event.to]
      if (!start || !end || start === end) return
      const reduced =
        typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches
      const lane = active.filter((x) => x.tile === event.to).length % 3
      const fx = clash(event, start, end, reduced, lane)
      live.add(fx.group)
      fx.update(0)
      active.push({ fx, time: 0, tile: event.to })
    },
    animate(dt: number) {
      for (let i = active.length - 1; i >= 0; i--) {
        const item = active[i]
        item.time += dt
        if (item.time >= lifetime) {
          item.fx.dispose()
          active.splice(i, 1)
        } else item.fx.update(item.time)
      }
    },
    reset() {
      for (const item of active) item.fx.dispose()
      active.length = 0
    },
  }
}

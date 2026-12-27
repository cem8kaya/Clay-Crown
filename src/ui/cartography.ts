import type { World, State, Layer, Selection, CameraInfo, MapData } from '../types'
import { profiles } from '../engine'
import { troops } from '../simulation'
import { gem, icon, seal, typeIcon } from './icons'
import { geography, noise, terrainLimit } from '../world/geography'
import { relation } from '../types/hex'

const width = 504,
  height = 272,
  sx = width / (terrainLimit.x + 1.75),
  sy = height / (terrainLimit.z + 1.8)
function paperMap(map: MapData) {
  const buffer = document.createElement('canvas')
  buffer.width = width
  buffer.height = height
  const ctx = buffer.getContext('2d')!,
    sample = geography(map)
  for (let j = 0; j < height; j += 2)
    for (let i = 0; i < width; i += 2) {
      const x = i / sx - 0.88,
        z = j / sy - 0.9,
        t = sample(x, z)
      const grain = (noise(x * 14, z * 14) - 0.5) * 14
      const color =
        t.coast < 0
          ? [181, 26, 49 + t.coast * 1.5]
          : t.coast < 0.13
            ? [34, 36, 43]
            : t.range > 0.32
              ? [29, 36, 67 - 18 * t.y]
              : t.bank < 1.45
                ? [62, 38, 62 + t.bank * 6]
                : [39, 60, 72 + noise(x, z) * 5]
      ctx.fillStyle = `hsl(${color[0]} ${color[1]}% ${color[2] + grain}%)`
      ctx.fillRect(i, j, 2, 2)
    }
  ctx.save()
  ctx.scale(sx, sy)
  ctx.translate(0.88, 0.9)
  for (const t of map.tiles.filter((t) => t.biome === 'mountain')) {
    const { x, z } = t
    ctx.fillStyle = '#7a5122a6'
    ctx.beginPath()
    ctx.moveTo(x - 0.83, z + 0.55)
    ctx.lineTo(x, z - t.y)
    ctx.lineTo(x + 0.93, z + 0.55)
    ctx.closePath()
    ctx.fill()
    ctx.fillStyle = '#f6da98cc'
    ctx.beginPath()
    ctx.moveTo(x - 0.83, z + 0.55)
    ctx.lineTo(x, z - t.y)
    ctx.lineTo(x - 0.23, z)
    ctx.fill()
  }
  for (const r of map.rivers) {
    ctx.beginPath()
    for (const [x, z] of r.points) ctx.lineTo(x, z)
    ctx.lineWidth = r.width * 0.44
    ctx.strokeStyle = '#ebd197'
    ctx.stroke()
    ctx.lineWidth = r.width * 0.27
    ctx.strokeStyle = '#377f86'
    ctx.stroke()
  }
  ctx.restore()
  const vig = ctx.createRadialGradient(242, 134, 94, 242, 134, 276)
  vig.addColorStop(0, '#714b2300')
  vig.addColorStop(1, '#66441d62')
  ctx.fillStyle = vig
  ctx.fillRect(0, 0, width, height)
  return buffer
}
export function atlas(map: MapData) {
  const base = paperMap(map)
  let context: CanvasRenderingContext2D
  const markers = document.createElement('canvas')
  markers.width = width
  markers.height = height
  const mk = markers.getContext('2d')!
  function load(s: State, canvas: HTMLCanvasElement, focus: (id: number) => void) {
    context = canvas.getContext('2d')!
    mk.drawImage(base, 0, 0)
    for (const c of s.cities) {
      const tile = map.tiles[c.tile],
        x = (tile.x + 0.88) * sx,
        z = (tile.z + 0.9) * sy
      mk.save()
      mk.translate(x, z)
      mk.rotate(Math.PI / 4)
      const a = c.capital ? 6.4 : 4.5
      mk.fillStyle = profiles[c.owner].color
      mk.strokeStyle = '#42240c'
      mk.lineWidth = 4
      mk.strokeRect(-a, -a, a * 2, a * 2)
      mk.strokeStyle = c.owner === s.player ? '#fff5c1' : '#efc57f'
      mk.lineWidth = c.owner === s.player ? 3 : 1.5
      mk.strokeRect(-a, -a, a * 2, a * 2)
      mk.fillRect(-a, -a, a * 2, a * 2)
      mk.restore()
    }
    for (const u of s.units)
      if (u.owner === 'raider') {
        const tile = map.tiles[u.tile]
        mk.fillStyle = '#7b1912'
        mk.beginPath()
        mk.arc((tile.x + 0.88) * sx, (tile.z + 0.9) * sy, 4, 0, Math.PI * 2)
        mk.fill()
      }
    function locate(e: PointerEvent) {
      const box = canvas.getBoundingClientRect()
      const x = (((e.clientX - box.left) / box.width) * width) / sx - 0.88,
        z = (((e.clientY - box.top) / box.height) * height) / sy - 0.9
      let d = Infinity,
        id = 0
      for (const t of map.tiles) {
        const next = (t.x - x) ** 2 + (t.z - z) ** 2
        if (next < d) {
          d = next
          id = t.id
        }
      }
      focus(id)
    }
    canvas.onpointerdown = (e) => {
      canvas.setPointerCapture(e.pointerId)
      locate(e)
    }
    canvas.onpointermove = (e) => {
      if (canvas.hasPointerCapture(e.pointerId)) locate(e)
    }
  }
  function render(cam: CameraInfo) {
    const x = (cam.x + 0.88 - cam.width / 2) * sx,
      y = (cam.z + 0.9 - cam.height / 2) * sy,
      w = cam.width * sx,
      h = cam.height * sy
    context.drawImage(markers, 0, 0)
    context.lineWidth = 5
    context.strokeStyle = '#452711ac'
    context.strokeRect(x, y, w, h)
    context.lineWidth = 2.5
    context.strokeStyle = '#fff8c7'
    context.strokeRect(x, y, w, h)
  }
  return { load, render }
}

export function labels(root: HTMLElement, s: State, sel: Selection, layer: Layer, nodeMode: boolean) {
  const cities = s.cities.map((c) => {
    const data = profiles[c.owner],
      info = layer === 'salt' ? '%' + c.salt : layer === 'culture' ? '%' + c.loyalty : c.pop
    const enemy = c.owner !== s.player && relation(s, s.player, c.owner) === 'war'
    return `<button class="city-pin${sel.city === c.id ? ' chosen' : ''}" style="--flag:${data.color}" data-do="pin-${c.id}" title="${c.name} · ${data.name} · ${c.hp}/100">
   <i>${seal(c.owner)}</i>${c.capital ? icon('Crown', 15) : ''}<b>${c.name}</b><small>${info}</small>
   ${enemy ? `<div class="hostile">${icon('Swords', 13)}</div>` : ''}
   ${c.hp < 100 ? `<span class="hp"><b style="width:${c.hp}%"></b></span>` : ''}
  </button>`
  })
  const units = s.units.map(
    (
      u,
    ) => `<button class="unit-pin ${sel.unit === u.id ? 'chosen' : ''}" title="${troops[u.kind].name} · ${u.owner === 'raider' ? (s.scenario === 'collapse' ? 'Deniz Kavimleri' : 'İstilacı') : profiles[u.owner].name} · ${u.hp}/100" data-do="army-${u.id}" style="--flag:${u.owner === 'raider' ? '#3c241d' : profiles[u.owner].color}">
  ${icon(typeIcon[u.kind], 17)}${u.hp < 100 ? `<span class="hp"><b style="width:${u.hp}%"></b></span>` : ''}</button>`,
  )
  const nodes = nodeMode ? s.map.tiles.filter((t) => t.resource) : []
  const goods = nodes.map((t) => `<span class="node">${gem(t.resource!)}</span>`)
  const rivers = s.map.rivers.slice(0, 3).map((r, i) => {
    const target = [
      [30.8, 16.9],
      [38.2, 21.55],
      [9.18, 23.8],
    ][i]
    const j = r.points.reduce(
      (best, [x, z], i, arr) =>
        (x - target[0]) ** 2 + (z - target[1]) ** 2 <
        (arr[best][0] - target[0]) ** 2 + (arr[best][1] - target[1]) ** 2
          ? i
          : best,
      0,
    )
    return { title: r.name, start: r.points[j - 8], end: r.points[j + 8] }
  })
  root.innerHTML =
    cities.join('') +
    units.join('') +
    goods.join('') +
    rivers.map((r) => `<span class="river-label">${r.title}</span>`).join('')
  const list = Array.from(root.children) as HTMLElement[]
  const layout = [
    ...s.cities.map((c) => ({ id: c.tile, h: c.capital ? 1.41 : 1.1, dx: 0 })),
    ...s.units.map((u) => ({ id: u.tile, h: 0.96, dx: s.cities.some((c) => c.tile === u.tile) ? 62 : 0 })),
    ...nodes.map((t) => ({ id: t.id, h: 0.36, dx: 0 })),
  ]
  return (world: World, cam: CameraInfo) => {
    const scale =
      Math.max(0.6, Math.min(1.05, 0.52 + 0.63 * cam.zoom)) *
      Math.min(1, innerWidth / 760 + 0.29, innerHeight / 1100 + 0.26)
    const obstacles = Array.from(
      document.querySelectorAll(
        '#bar,.empire,.scholars,.shortcuts,.layer,.lower,.sea-status,.camera,#selection,.legend',
      ),
    ).map((item) => item.getBoundingClientRect())
    const collision = (x: number, y: number, w: number, h: number) =>
      obstacles.some(
        (r) => x + w > r.left - 6 && x - w < r.right + 6 && y > r.top - 6 && y - h < r.bottom + 6,
      )
    const locations: number[][] = []
    layout.forEach(({ id, h, dx }, i) => {
      const el = list[i],
        p = world.project(id, h)
      if (!p.visible) {
        el.hidden = true
        return
      }
      const town = i < cities.length,
        node = i >= cities.length + units.length
      const x = p.x + dx * scale
      let y = p.y - (town ? 13 : 6)
      const halfWidth = (town ? 73 : 16) * scale
      const lower = town && collision(x, y, halfWidth, 41 * scale)
      if (lower) {
        const t = s.map.tiles[id]
        const edge = world.projectPoint(t.x, t.y, t.z + (s.cities[i].capital ? 1.37 : 1.05))
        y = edge.y + 46 * scale
      }
      el.classList.toggle('below', lower)
      if (
        collision(x, y, halfWidth, 37 * scale) ||
        x < halfWidth ||
        innerWidth - x < halfWidth ||
        y > innerHeight - 4 ||
        y < 0
      ) {
        el.hidden = true
        return
      }
      if (
        (node || (!town && cam.zoom < 0.43)) &&
        locations.some(([a, b, w]) => Math.abs(x - a) < halfWidth + w + 6 && Math.abs(y - b) < 40 * scale)
      ) {
        el.hidden = true
        return
      }
      locations.push([x, y, halfWidth])
      el.hidden = false
      el.style.transform = `translate3d(${x}px,${y}px,0) translate(-50%,-100%) scale(${scale})`
    })
    rivers.forEach(({ start, end }, i) => {
      const a = world.projectPoint(start[0], 0.04, start[1]),
        b = world.projectPoint(end[0], 0.04, end[1])
      const x = (a.x + b.x) / 2,
        y = (a.y + b.y) / 2
      const el = list[layout.length + i]
      el.hidden =
        cam.zoom < 0.38 ||
        !a.visible ||
        !b.visible ||
        locations.some(([px, py, w]) => Math.abs(x - px) < w + 15 && Math.abs(y - py) < 46)
      const rot = Math.atan2(b.y - a.y, b.x - a.x)
      el.style.transform = `translate3d(${x}px,${y}px,0) translate(-50%,-50%) rotate(${Math.abs(rot) > Math.PI / 2 ? rot - Math.PI : rot}rad)`
    })
  }
}

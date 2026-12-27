import * as T from 'three'
import type { MapData, State, World } from '../types'
import { createMaterials } from '../shaders'
import { clamp, nearest, terrainLimit } from './geography'
import { scenicCache } from './cache'
import { makeGround } from './land'
import { battleEffects } from './effects'
import { seaFleet } from './fleet'
import { country } from './scenery'
import { clear, overview, type DetailGroup } from './models'
import { bindMapInput } from './input'
import { boats, commerce, armies } from './life'
import { cities } from './settlement'
import { grid, highlight, territory } from './layers'
export { makeMap } from './geography'

export function createWorld(
  canvas: HTMLCanvasElement,
  map: MapData,
  click: (id: number) => void,
  hover: (id: number) => void,
  frame: () => void,
): World {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
  renderer.toneMapping = T.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.08
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.65))
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFSoftShadowMap
  renderer.shadowMap.autoUpdate = false
  renderer.shadowMap.needsUpdate = true
  const scene = new T.Scene()
  const mist = new T.Fog(0xffe1ae, 24, 41)
  scene.fog = mist
  const camera = new T.PerspectiveCamera(26, 1, 0.1, 192)
  const sun = new T.DirectionalLight(0xffedcc, 3.74)
  sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048)
  sun.shadow.normalBias = 0.005
  sun.shadow.bias = -0.00019
  sun.shadow.camera.near = 0.5
  sun.shadow.camera.far = 110
  const ambient = new T.HemisphereLight(0xfff8ed, 0xc4936b, 1.69)
  scene.add(sun, sun.target, ambient)
  const materials = createMaterials(scene)
  scene.add(materials.sky)
  const live = new T.Group(),
    background = new T.Group()
  scene.add(live, background)
  const g = makeGround(background, map, materials, live)
  const { season, levels } = country(background, map, g)
  let distant = false,
    cityLevels: DetailGroup | undefined
  const worldGrid = new T.Group(),
    towns = new T.Group(),
    borders = new T.Group(),
    selection = new T.Group(),
    hovering = new T.Group()
  background.add(towns)
  live.add(worldGrid, borders, selection, hovering)
  const sail = boats(live, map),
    fx = battleEffects(live, map),
    armada = seaFleet(live, map),
    caravans = commerce(live, g),
    troops = armies(live)
  const cache = scenicCache(renderer, scene, camera, live, background)
  const hexes = grid(worldGrid, map.tiles, g)
  const origin = new T.Vector3(33.775, 0.1, 19.5),
    goal = origin.clone(),
    lights = new T.Vector3(-0.91, 0.94, 0.51).normalize()
  let span = 12.8,
    nextSpan = span,
    tilt = 0.916,
    nextTilt = tilt
  let w = 1,
    h = 1,
    view = span,
    state: State | undefined
  let armyKey = '',
    cityKey = '',
    borderKey = '',
    selectKey = '',
    lastTurn = 0
  let paused = false
  const keys = new Set<string>()
  const ray = new T.Raycaster(),
    mouse = new T.Vector2()
  function positionCamera() {
    view = span * Math.min(1.58, Math.max(1, 1.19 / camera.aspect))
    const distance = (view * 0.5) / Math.tan((camera.fov * Math.PI) / 360)
    mist.near = distance + view * 0.081
    mist.far = distance + view * 1.27
    camera.position.set(
      origin.x,
      origin.y + distance * Math.sin(tilt),
      origin.z + distance * Math.cos(tilt),
    )
    camera.lookAt(origin)
    camera.updateMatrixWorld()
    const radius = Math.max(15, view * camera.aspect * 0.68)
    if (
      sun.target.position.distanceTo(origin) > 3.8 ||
      Math.abs(radius - sun.shadow.camera.right) > 2.1 ||
      renderer.shadowMap.needsUpdate
    ) {
      sun.target.position.copy(origin)
      sun.position.copy(origin).addScaledVector(lights, 55)
      Object.assign(sun.shadow.camera, { left: -radius, right: radius, top: radius, bottom: -radius })
      sun.shadow.camera.updateProjectionMatrix()
      renderer.shadowMap.needsUpdate = true
    }
  }
  function resize() {
    w = Math.max(1, canvas.clientWidth)
    h = Math.max(1, canvas.clientHeight)
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    camera.updateProjectionMatrix()
    positionCamera()
  }
  resize()
  new ResizeObserver(resize).observe(canvas)
  function pointer(x: number, y: number) {
    const rect = canvas.getBoundingClientRect()
    mouse.set(((x - rect.left) / w) * 2 - 1, 1 - ((y - rect.top) / h) * 2)
    ray.setFromCamera(mouse, camera)
    const { origin: o, direction: d } = ray.ray
    // Solve the heightfield intersection near the focal plane, including raised tiles.
    if (d.y >= -0.001) return -1
    for (let level = Math.min(3, o.y); level >= -0.01; level -= 0.075) {
      const k = (level - o.y) / d.y,
        a = o.x + d.x * k,
        b = o.z + d.z * k
      if (level <= Math.max(0.012, g.height(a, b)) + 0.025) return nearest(a, b)
    }
    return -1
  }
  let hot = -1
  function setHover(id: number) {
    if (id === hot) return
    hot = id
    clear(hovering)
    if (id >= 0 && state) highlight(hovering, state, g, id, 1, [], [], true)
    hover(id)
  }
  const release = bindMapInput(canvas, {
    enabled: () => !paused && !document.querySelector('dialog[open]'),
    tap: (x, y) => click(pointer(x, y)),
    hover: (x, y) => setHover(pointer(x, y)),
    leave: () => setHover(-1),
    pan(dx, dy) {
      goal.x = clamp(goal.x - (dx * view) / h, 0, terrainLimit.x)
      goal.z = clamp(goal.z - (dy * view) / (h * Math.sin(tilt)), 0, terrainLimit.z)
    },
    tilt(dy) {
      nextTilt = clamp(nextTilt + dy * 0.006, 0.19, 1.44)
    },
    zoom(ratio, x, y) {
      const target = clamp(nextSpan / ratio, 4.7, 31)
      const rect = canvas.getBoundingClientRect()
      // Anchor the pinch at its midpoint on the camera's ground plane.
      const offset = (y - rect.top) / h - 0.5
      const depth = 1 + (offset * 2 * Math.tan((camera.fov * Math.PI) / 360)) / Math.tan(nextTilt)
      if (depth > 0.28) {
        const delta = ((nextSpan - target) * (view / span)) / depth
        goal.x = clamp(goal.x + ((x - rect.left - w / 2) / h) * delta, 0, terrainLimit.x)
        goal.z = clamp(goal.z + (offset * delta) / Math.sin(nextTilt), 0, terrainLimit.z)
      }
      nextSpan = target
    },
  })
  window.addEventListener('keydown', (e) => {
    if (
      paused ||
      document.querySelector('dialog[open]') ||
      e.ctrlKey ||
      e.altKey ||
      e.metaKey ||
      e.target instanceof HTMLInputElement ||
      e.target instanceof HTMLSelectElement
    )
      return
    keys.add(e.code)
  })
  window.addEventListener('keyup', (e) => keys.delete(e.code))
  window.addEventListener('blur', () => keys.clear())
  const temp = new T.Vector3()
  const world: World = {
    battle: fx.play,
    sync(s, sel, layer, showGrid, reachable, path) {
      state = s
      armada.sync(s)
      if (hexes) hexes.visible = showGrid
      const ck = JSON.stringify(
        s.cities.map((c) => [c.owner, c.pop, c.buildings, c.irrigating, c.district, c.project]),
      )
      if (ck !== cityKey) {
        clear(towns)
        cityLevels = cities(towns, s, g)
        cityLevels.useOverview(distant)
        cityKey = ck
        renderer.shadowMap.needsUpdate = true
      }
      const ak = JSON.stringify(s.units.map((u) => [u.id, u.kind, u.tile, u.owner]))
      if (ak !== armyKey) {
        troops.sync(s)
        armyKey = ak
        renderer.shadowMap.needsUpdate = true
      }
      const bk =
        ck +
        layer +
        JSON.stringify([
          s.routes,
          s.cities.map((c) => [c.salt, c.loyalty, s.schools[c.owner].known.includes('epic')]),
        ])
      if (bk !== borderKey) {
        clear(borders)
        territory(borders, s, g, layer)
        caravans.sync(s, layer)
        borderKey = bk
      }
      const id =
        s.units.find((u) => u.id === sel.unit)?.tile ??
        s.cities.find((c) => c.id === sel.city)?.tile ??
        sel.tile ??
        -1
      const sk = JSON.stringify([id, sel, reachable, path])
      if (sk !== selectKey) {
        clear(selection)
        highlight(
          selection,
          s,
          g,
          id,
          sel.city ? (s.cities.find((c) => c.id === sel.city)?.capital ? 1.42 : 1.07) : 0.99,
          reachable,
          path,
        )
        selectKey = sk
      }
      if (lastTurn !== s.turn) {
        lastTurn = s.turn
        season(s.turn)
        const phase = ((s.turn - 1) * Math.PI) / 6
        lights.set(-0.91 * Math.cos(phase), 0.89 + 0.39 * Math.sin(phase), 0.48).normalize()
        sun.color.setHex(lights.y < 0.52 ? 0xffc68d : 0xffedcc)
        renderer.shadowMap.needsUpdate = true
      }
    },
    pause(value) {
      paused = value
      keys.clear()
      release()
      if (value) setHover(-1)
    },
    pose() {
      return { x: goal.x, z: goal.z, span: nextSpan, tilt: nextTilt }
    },
    restore(p) {
      goal.set(clamp(p.x, 0, terrainLimit.x), 0.1, clamp(p.z, 0, terrainLimit.z))
      origin.copy(goal)
      span = nextSpan = p.span
      tilt = nextTilt = p.tilt
      troops.reset()
      fx.reset()
      armyKey = selectKey = borderKey = ''
      lastTurn = 0
      renderer.shadowMap.needsUpdate = true
      positionCamera()
      cache?.invalidate()
    },
    focus(id, instant = false) {
      const t = map.tiles[id]
      if (!t) return
      goal.set(t.x, 0.1, t.z)
      if (instant) {
        origin.copy(goal)
        positionCamera()
        cache?.invalidate()
      }
    },
    zoom(direction) {
      nextSpan = clamp(nextSpan * Math.pow(0.845, direction), 4.7, 31)
    },
    tilt(direction) {
      nextTilt = clamp(nextTilt + direction * 0.118, 0.19, 1.44)
    },
    projectPoint(x, y, z) {
      temp.set(x, y, z).project(camera)
      return {
        x: (temp.x * 0.5 + 0.5) * w,
        y: (0.5 - temp.y * 0.5) * h,
        visible: Math.abs(temp.x) < 1 && Math.abs(temp.y) < 1 && Math.abs(temp.z) < 1,
      }
    },
    project(id, height = 0) {
      const t = map.tiles[id]
      return t ? world.projectPoint(t.x, t.y + height, t.z) : { x: 0, y: 0, visible: false }
    },
    camera() {
      return {
        x: origin.x,
        z: origin.z,
        width: view * camera.aspect,
        height: view / Math.sin(tilt),
        zoom: 1 - (span - 4.7) / (31 - 4.7),
      }
    },
  }
  const key = (k: string) => Number(keys.has('Key' + k))
  let last = performance.now()
  function animate(time: number) {
    if (paused) {
      last = time
      requestAnimationFrame(animate)
      return
    }
    const dt = clamp((time - last) * 0.001, 0, 0.134),
      damp = cache && dt > 0.08 ? 1 : 1 - Math.exp(-13 * dt)
    last = time
    goal.x = clamp(goal.x + dt * view * (key('D') - key('A')), 0, terrainLimit.x)
    goal.z = clamp(goal.z + dt * view * (key('S') - key('W')), 0, terrainLimit.z)
    nextTilt = clamp(nextTilt + dt * (key('E') - key('Q')), 0.19, 1.44)
    origin.lerp(goal, damp)
    span += (nextSpan - span) * damp
    tilt += (nextTilt - tilt) * damp
    if (origin.distanceTo(goal) < 0.002) origin.copy(goal)
    if (Math.abs(span - nextSpan) < 0.002) span = nextSpan
    if (Math.abs(tilt - nextTilt) < 0.0002) tilt = nextTilt
    positionCamera()
    const coarse = overview(view, distant)
    if (coarse !== distant) {
      distant = coarse
      levels.useOverview(distant)
      cityLevels?.useOverview(distant)
      troops.useOverview(distant)
      renderer.shadowMap.needsUpdate = true
      cache?.invalidate()
    }
    armada.animate(time * 0.001)
    sail(time * 0.001)
    caravans.animate(time * 0.001)
    if (troops.animate(dt) && !cache) renderer.shadowMap.needsUpdate = true
    fx.animate(dt)
    materials.update(time * 0.001, lights, origin)
    if (cache)
      cache.render(
        Math.abs(nextSpan - span) + Math.abs(nextTilt - tilt) + origin.distanceTo(goal) > 0.006,
        renderer.shadowMap.needsUpdate,
      )
    else renderer.render(scene, camera)
    frame()
    requestAnimationFrame(animate)
  }
  requestAnimationFrame(animate)
  return world
}

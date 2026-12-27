import './ui/style.css'
import { GameMenu, type Screen } from './ui/menu'
import { needsReminder } from './engine/collapse'
import { completed, Archive, browserStorage, snapshot, uid, VOLUME, type GameSave } from './session/archive'
import type { Rules } from './types'
import { createWorld, makeMap } from './world'
import { newGame, profiles, toggleCanal } from './engine'
import { showBattle } from './ui/battle'
import { command, deploy, endTurn, forecast, fortify, pathfind, reachable, troops } from './simulation'
import { createSound } from './audio'
import { icon, type Icon, typeIcon } from './ui/icons'
import { showOutcome } from './ui/laws'
import { draw, layers, selection, weathers } from './ui/hud'
import { atlas, labels } from './ui/cartography'
import { showPanel } from './ui/panels'
import { relation } from './types/hex'
import type { Layer, Nation, Panel, Result, Selection, State, UIActions, World } from './types'

const el = (name: string) => document.getElementById(name)!
const hud = el('hud'),
  pins = el('labels'),
  floating = el('float'),
  modal = el('modal') as HTMLDialogElement
const canvas = el('world') as HTMLCanvasElement
const map = makeMap(),
  sound = createSound()
let s: State = newGame(map, 'babylon'),
  world: World
let sel: Selection = {},
  layer: Layer = 'normal',
  popup = '',
  grid = true,
  nodes = false,
  volume = 0.55,
  lastVolume = 0.55
let project: ReturnType<typeof labels>,
  lastView = '',
  notice = 0,
  unread = false,
  finished = false
let range: number[] = []
const mini = atlas(map)
const myCities = () => s.cities.filter((c) => c.owner === s.player)
const myUnits = () => s.units.filter((u) => u.owner === s.player)
const capital = () => myCities().find((c) => c.capital) ?? myCities()[0]
const city = () => s.cities.find((c) => c.id === sel.city)
const unit = () => s.units.find((u) => u.id === sel.unit)
const selectedTile = () => city()?.tile ?? unit()?.tile ?? sel.tile ?? capital()?.tile

function frame() {
  const cam = world.camera(),
    view = [cam.x, cam.z, cam.width, cam.height, innerWidth, innerHeight].map((n) => n.toFixed(4)).join(',')
  if (lastView !== view) {
    project(world, cam)
    mini.render(cam)
    if (lastView) deferSave()
    lastView = view
  }
  sound.update(s, cam)
}
function sync(path: number[] = []) {
  world.sync(s, sel, layer, grid, range, path)
}
function refresh(full = true) {
  if (sel.unit && !unit()) sel = {}
  const u = unit()
  range = u && u.owner === s.player ? reachable(s, u) : []
  if (full) {
    document.body.dataset.weather = s.weather
    hud.innerHTML = draw(s, sel, layer, volume, unread)
    mini.load(s, el('atlas') as HTMLCanvasElement, (id) => world.focus(id))
    if (layer !== 'normal') {
      const tip = document.createElement('aside')
      tip.className = 'legend'
      tip.innerHTML =
        layer === 'culture'
          ? Object.values(profiles)
              .map((n) => `<span><i style="background:${n.color}"></i>${n.name}</span>`)
              .join('') + '<br>Şehir yüzdesi sadakati gösterir.'
          : layer === 'salt'
            ? '<span><i style="background:#87ba49"></i>Düşük</span><span><i style="background:#d6471a"></i>Yüksek tuz</span>'
            : s.routes.length
              ? s.routes
                  .map(
                    (r) =>
                      s.cities.find((c) => c.id === r.from)?.name +
                      ' ⇄ ' +
                      s.cities.find((c) => c.id === r.to)?.name +
                      (r.active ? '' : ' (bekliyor)'),
                  )
                  .join(' • ')
              : 'Ticaret yolu yok. Diplomasi menüsünden Karum kurun.'
      hud.append(tip)
    }
  } else el('selection').innerHTML = selection(s, sel)
  project = labels(pins, s, sel, layer, nodes)
  sync()
  lastView = ''
  frame()
}
function info(msg: string) {
  clearTimeout(notice)
  const out = el('notice')
  out.textContent = msg
  out.classList.toggle('visible', !!msg)
  notice = window.setTimeout(() => out.classList.remove('visible'), 3500)
}
function closePopup() {
  popup = ''
  floating.innerHTML = ''
}
function close() {
  modal.close()
  closePopup()
}
function select(next: Selection, focus = false) {
  close()
  sel = next
  if (focus) world.focus(selectedTile())
  refresh(false)
  autosave()
}
function check() {
  if (finished) return
  if (!completed(s)) return
  finished = true
  close()
  showOutcome(modal, s, actions)
  modal.showModal()
}
function dispatch(fn: () => Result) {
  const wasPending = !!s.pending
  const before = s.units.length,
    result = fn()
  if (!result.ok) {
    if (!modal.open) return info(result.msg)
    modal.querySelector('.mp-warning')?.remove()
    const msg = document.createElement('div')
    msg.className = 'mp-warning'
    msg.textContent = result.msg
    modal.append(msg)
    setTimeout(() => msg.remove(), 2600)
    return
  }
  close()
  if (s.pending && completed(s)) s.pending = null
  if (result.sfx) sound.play(result.sfx)
  if (s.units.length > before && s.units.at(-1)?.owner === s.player) sel = { unit: s.units.at(-1)!.id }
  refresh()
  if (result.battle) world.battle(result.battle)
  info(result.msg)
  autosave()
  check()
  if (!finished && wasPending && !s.pending && needsReminder(s)) panel('crisis')
}
const actions: UIActions = { dispatch, select, close }
function panel(p: Panel, target?: Nation) {
  closePopup()
  if (p === 'journal') {
    unread = false
    autosave()
    document.querySelector('.unread')?.classList.remove('unread')
  }
  showPanel(modal, p, s, sel, actions, target)
  if (!modal.open) modal.showModal()
}
function nextTurn() {
  if (finished) {
    act('results')
    return
  }
  if (s.pending) {
    panel('council')
    return
  }
  close()
  const previous = s.log[0]
  endTurn(s, (event) => world.battle(event))
  const news = s.log[0] !== previous
  unread = unread || news
  refresh()
  info(
    news
      ? s.log[0].text
      : `${s.turn}. tur · ${['İlkbahar', 'Yaz', 'Sonbahar', 'Kış'][(s.turn - 1) % 4]} · ${weathers[s.weather]}`,
  )
  autosave()
  check()
  if (s.pending && !finished) panel('council')
  else if (!finished && needsReminder(s)) panel('crisis')
}
function pick(id: number) {
  if (popup) {
    closePopup()
    return
  }
  if (id < 0) {
    select({})
    return
  }
  const u = unit(),
    target = s.units.find((x) => x.tile === id),
    c = s.cities.find((x) => x.tile === id)
  if (u?.owner === s.player && u.tile !== id && !finished) {
    if (target?.owner === s.player) {
      select({ unit: target.id })
      return
    }
    if (!u.moves && c?.owner === s.player) {
      select({ city: c.id })
      return
    }
    const side = target?.owner ?? c?.owner
    if (side && side !== s.player && side !== 'raider' && relation(s, s.player, side) !== 'war') {
      panel('diplomacy', side)
      return
    }
    const order = () => dispatch(() => command(s, u, id))
    const battle = side && side !== s.player ? forecast(s, u, id) : null
    if (battle) {
      showBattle(modal, s, battle, order, close)
      modal.showModal()
    } else order()
  } else if (c && (!target || target === u)) select({ city: c.id })
  else if (target) select({ unit: target.id })
  else select({ tile: id })
}
function hover(id: number) {
  const u = unit()
  if (u && u.owner === s.player && u.moves > 0) sync(id >= 0 ? pathfind(s, u, id) : [])
}
const item = (a: string, i: Icon, t: string, on?: boolean, extra = '') =>
  `<button data-do="${a}" class="item ${on ? 'active' : ''}">${icon(i, 19)}${t}${on ? icon('Check', 17) : extra}</button>`
function pop(key: string) {
  let title = '',
    content = ''
  popup = key
  switch (key) {
    case 'settings':
    case 'audio':
      title = key === 'audio' ? 'Çevre sesleri' : 'Ayarlar'
      content =
        `<label for="volume">Ses düzeyi <span id="level">%${Math.round(volume * 100)}</span><input type="range" min="0" max="100" value="${volume * 100}" id="volume"></label>` +
        item('mute', volume ? 'VolumeX' : 'Volume2', volume ? 'Sessize al' : 'Sesi aç')
      if (key === 'settings')
        content +=
          `<div class="pair">Kamera eğimi<button title="Daha yatay" data-do="down">${icon('ChevronDown')}</button><button title="Daha dik" data-do="up">${icon('ChevronUp')}</button></div>` +
          item('grid', 'Grid2x2', 'Altıgen ızgara', grid) +
          item('help', 'BookOpen', 'Nasıl oynanır?') +
          item('save', 'Save', 'Oyunu kaydet') +
          item('records', 'ScrollText', 'Kayıtlı oyunlar') +
          item('menu', 'Menu', 'Oyun menüsü') +
          '<p>Mesopotamia · v1.1.0</p>'
      break
    case 'layers':
      title = 'Harita katmanları'
      content =
        (Object.entries(layers) as [Layer, [string, Icon]][])
          .map(([id, [name, glyph]]) => item('layer-' + id, glyph, name, layer === id))
          .join('') +
        item('grid', 'Grid2x2', 'Altıgen ızgara', grid) +
        item('nodes', 'Pickaxe', 'Kaynaklar', nodes)
      break
    case 'cities':
      title = 'Şehirler'
      content =
        myCities()
          .map((c) =>
            item(
              'city-' + c.id,
              c.capital ? 'Crown' : 'Castle',
              c.name,
              false,
              `<small>Nüfus ${c.pop}</small>`,
            ),
          )
          .join('') || '<p>Şehriniz kalmadı.</p>'
      break
    case 'units':
      title = 'Birlikler'
      content =
        myUnits()
          .map((u) =>
            item(
              'unit-' + u.id,
              typeIcon[u.kind],
              troops[u.kind].name,
              false,
              `<small>${u.moves} / ${troops[u.kind].moves}</small>`,
            ),
          )
          .join('') || '<p>Birlik eğitmek için şehir seçin.</p>'
      break
  }
  floating.innerHTML = `<aside class="popup ${key}"><h2>${title}</h2><button class="closer" aria-label="Menüyü kapat" data-do="dismiss">${icon('X', 16)}</button>${content}</aside>`
}
function setVolume(v: number) {
  volume = v
  if (v) lastVolume = v
  sound.volume(v)
  remember(VOLUME, String(v))
  const top = hud.querySelector('[data-do="audio"]')!
  if (top) top.innerHTML = icon(v ? 'Volume2' : 'VolumeX', 22)
}
function act(a: string) {
  const [key, id] = a.split('-')
  if (['settings', 'audio', 'layers', 'units', 'cities'].includes(key)) {
    if (popup === key) closePopup()
    else pop(key)
    return
  }
  if (key === 'grid' || key === 'nodes') {
    if (key === 'grid') {
      grid = !grid
      remember('clay-crown.grid', grid ? 'on' : 'off')
    } else nodes = !nodes
    refresh(false)
    autosave()
    pop(popup)
    return
  }
  if (key === 'up' || key === 'down') {
    world.tilt(key === 'up' ? 1 : -1)
    return
  }
  if (key === 'mute') {
    setVolume(volume ? 0 : lastVolume)
    pop(popup)
    return
  }
  closePopup()
  if (finished && ['build', 'train', 'end', 'diplomacy', 'talk', 'canal', 'fortify'].includes(key)) {
    act('results')
    return
  }
  switch (key) {
    case 'pin': {
      const c = s.cities.find((x) => x.id === id)!
      if (unit()?.owner === s.player && c.owner !== s.player) pick(c.tile)
      else select({ city: id }, true)
      break
    }
    case 'army': {
      const u = s.units.find((x) => x.id === id)!
      if (unit()?.owner === s.player && u.owner !== s.player) pick(u.tile)
      else select({ unit: id })
      break
    }
    case 'dismiss':
      break
    case 'close':
      select({})
      break
    case 'city':
      select({ city: id }, true)
      break
    case 'unit':
      select({ unit: id }, true)
      break
    case 'results':
      if (finished) {
        showOutcome(modal, s, actions)
        if (!modal.open) modal.showModal()
      }
      break
    case 'crisis':
      if (s.scenario === 'collapse') panel('crisis')
      break
    case 'fortify': {
      const u = unit()
      if (u) dispatch(() => fortify(s, u))
      break
    }
    case 'palace':
    case 'academy':
    case 'standings':
    case 'laws':
    case 'sky':
    case 'build':
    case 'train':
    case 'diplomacy':
    case 'journal':
    case 'help':
      panel(key)
      break
    case 'nations':
      enterMenu('setup')
      break
    case 'menu':
      enterMenu('pause')
      break
    case 'save':
    case 'records':
      enterMenu(key)
      break
    case 'talk':
      panel('diplomacy', id as Nation)
      break
    case 'layer':
      layer = id as Layer
      refresh()
      autosave()
      break
    case 'canal':
      if (city()?.owner === s.player) dispatch(() => toggleCanal(s, city()!))
      break
    case 'end':
      nextTurn()
      break
    case 'next': {
      const troops = myUnits()
      const active = troops.filter((u) => u.moves)
      const list = active.length ? active : troops
      if (!list.length) {
        info('Birlik eğitmek için önce bir şehir seçin.')
        break
      }
      const next = list[(list.findIndex((u) => u.id === sel.unit) + 1) % list.length]
      select({ unit: next.id }, true)
      break
    }
    case 'plus':
    case 'minus':
      world.zoom(key === 'plus' ? 1 : -1)
      break
    case 'home':
      if (capital()) select({ city: capital().id }, true)
      break
    case 'locate':
      world.focus(selectedTile())
      break
  }
}
document.addEventListener('pointerdown', () => sound.start())
document.addEventListener('click', (e) => {
  const target = e.target as Element,
    button = target.closest<HTMLElement>('[data-do]')
  if (button) act(button.dataset.do!)
  else if (target === modal) close()
  else if (!target.closest('.popup')) closePopup()
})
document.addEventListener('input', (e) => {
  const target = e.target as HTMLInputElement
  if (target.id === 'volume') {
    setVolume(Number(target.value) / 100)
    el('level').textContent = '%' + target.value
    const mute = floating.querySelector('[data-do="mute"]')!
    mute.innerHTML = icon(volume ? 'VolumeX' : 'Volume2', 19) + (volume ? 'Sessize al' : 'Sesi aç')
  }
})
window.addEventListener('keydown', (e) => {
  if (e.altKey || e.ctrlKey || e.metaKey || modal.open) return
  sound.start()
  if (menu.visible) {
    if (e.key === 'Escape') {
      e.preventDefault()
      menu.back()
    }
    return
  }
  if (e.target instanceof HTMLInputElement && e.code !== 'Escape') return
  if (e.key === 'Escape') {
    if (popup) closePopup()
    else enterMenu('pause')
    return
  }
  if (e.code === 'Enter' && e.target instanceof HTMLButtonElement && e.target.matches(':focus-visible'))
    return
  const k: Record<string, string> = {
    KeyM: 'palace',
    KeyV: 'crisis',
    KeyR: 'academy',
    KeyF: 'sky',
    KeyK: 'save',
    KeyY: 'records',
    KeyT: 'diplomacy',
    KeyC: 'cities',
    KeyB: 'units',
    KeyH: 'help',
    KeyG: 'journal',
    KeyL: 'layers',
    Enter: 'end',
    Home: 'home',
    Equal: 'plus',
    Minus: 'minus',
    NumpadAdd: 'plus',
    NumpadSubtract: 'minus',
  }
  if (k[e.code] && !e.repeat) {
    e.preventDefault()
    act(k[e.code])
  }
})
const storage = browserStorage(),
  archive = new Archive(map, storage)
let autoId = '',
  title = '',
  lastWrite = 0,
  saveTimer = 0,
  starting = false,
  warned = false
const screen = el('shell')
const background = [hud, pins, canvas, el('float'), el('notice')]
function stored(key: string) {
  try {
    return storage?.getItem(key)
  } catch {
    return null
  }
}
function remember(key: string, v: string) {
  try {
    storage?.setItem(key, v)
  } catch {
    /* Storage can be blocked in private browsing. */
  }
}
function active() {
  return snapshot(
    s,
    { camera: world.pose(), layer, selection: sel, nodes, grid, unread },
    autoId,
    title,
    'auto',
  )
}
function autosave() {
  clearTimeout(saveTimer)
  if (!autoId || !world || starting) return
  // Another tab may have advanced or removed this campaign in the meantime.
  const other = archive.get(autoId)
  if (lastWrite && other?.savedAt !== lastWrite) {
    autoId = uid()
    info('Kayıt başka bir sekmede değişti. Bu sefer ayrı kaydedildi.')
  }
  const data = active()
  const ok = archive.write(data)
  lastWrite = data.savedAt
  if (!ok && !warned) {
    warned = true
    info('Kalıcı kayıt yapılamadı. Menüden kaydınızı JSON olarak indirin.')
  }
}
function deferSave() {
  if (!autoId || menu.visible || starting) return
  clearTimeout(saveTimer)
  saveTimer = window.setTimeout(autosave, 400)
}
function blockGame(block: boolean) {
  background.forEach((e) => (e.inert = block))
  world?.pause(block)
}
function enterMenu(page: Screen) {
  close()
  info('')
  if (!menu.visible && autoId) autosave()
  blockGame(true)
  menu.enter(page, !!autoId)
}
function resume() {
  menu.hide()
  blockGame(false)
  refresh()
}
function home() {
  autoId = ''
  clearTimeout(saveTimer)
  blockGame(true)
  menu.enter('home', false)
}
function launch(config?: { nation: Nation; rules: Rules; title: string }, save?: GameSave) {
  if (starting) return
  if (!canvas.getContext('webgl2', { antialias: true, powerPreference: 'high-performance' })) {
    menu.failed('WebGL 2 kullanılamıyor. Tarayıcıda donanım hızlandırmayı etkinleştirin.')
    return
  }
  starting = true
  menu.loading()
  requestAnimationFrame(() =>
    requestAnimationFrame(() => {
      world ??= createWorld(canvas, map, pick, hover, frame)
      finished = warned = false
      lastWrite = 0
      if (save) {
        s = { ...save.game, map }
        title = save.title
        if (save.kind === 'auto') {
          autoId = save.id
          lastWrite = save.savedAt
        } else autoId = uid()
        const view = save.view
        sel = view.selection
        unread = view.unread
        grid = view.grid
        nodes = view.nodes
        layer = view.layer
        world.restore(view.camera)
      } else if (config) {
        s = newGame(map, config.nation, config.rules)
        deploy(s)
        title = config.title
        autoId = uid()
        sel = { city: capital().id }
        layer = 'normal'
        nodes = false
        unread = false
        grid = stored('clay-crown.grid') !== 'off'
        const t = map.tiles[capital().tile]
        world.restore({ x: t.x, z: t.z, span: 12.8, tilt: 0.916 })
      }
      starting = false
      resume()
      info(save ? 'Kayıt yüklendi.' : s.log[0].text)
      autosave()
      check()
      if (s.pending && !finished) panel('council')
      else if (!save && s.scenario === 'collapse') panel('crisis')
    }),
  )
}
const menu: GameMenu = new GameMenu(screen, archive, {
  begin: (nation, rules, title) => launch({ nation, rules, title }),
  load: (save) => launch(undefined, save),
  resume,
  leave: home,
  active,
  help: () => panel('help'),
  volume: () => volume,
  setVolume,
  grid: () => grid,
  toggleGrid: () => {
    grid = !grid
    remember('clay-crown.grid', grid ? 'on' : 'off')
    autosave()
  },
})
const initial = stored(VOLUME)
if (initial && Number(initial) >= 0 && Number(initial) <= 1) setVolume(Number(initial))
grid = stored('clay-crown.grid') !== 'off'
home()
window.addEventListener('pagehide', () => {
  if (!menu.visible) autosave()
})
document.addEventListener('visibilitychange', () => {
  if (document.hidden && !menu.visible) autosave()
})
setInterval(() => {
  if (menu.visible && !document.hidden)
    sound.update(s, autoId ? world.camera() : { x: 33.77, z: 19.5, zoom: 0.56, width: 24, height: 16 })
}, 270)

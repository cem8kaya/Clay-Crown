import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Archive, parseSave, snapshot, uid, SLOT, completed, type View } from '../src/session/archive'
import { build, newGame, profiles, trade } from '../src/engine'
import { deploy, endTurn } from '../src/simulation'
import { makeMap } from '../src/world/geography'
import type { Nation, Rules } from '../src/types'

const map = makeMap()
function play(nation: Nation = 'babylon', rules?: Rules) {
  const state = newGame(map, nation, rules)
  deploy(state)
  return state
}
const view: View = {
  camera: { x: 15.5, z: 22.5, span: 12.8, tilt: 0.916 },
  layer: 'culture',
  grid: false,
  nodes: true,
  selection: { city: 'c0' },
  unread: true,
}
function record(state = play()) {
  return snapshot(state, view, uid(), 'Nehir Seferi', 'auto')
}
test('Başlangıç zorluğu yalnız oyuncunun stoklarını değiştirir', () => {
  const easy = play('assyria', { difficulty: 'easy', raidPeriod: 4 })
  const standard = play('assyria')
  const hard = play('assyria', { difficulty: 'hard', raidPeriod: 0 })
  assert.deepEqual(
    [easy, standard, hard].map((s) => s.stocks.assyria.barley),
    [180, 120, 90],
  )
  assert.deepEqual(easy.stocks.egypt, hard.stocks.egypt)
  assert.equal(standard.raidPeriod, 6)
  for (const s of [easy, standard, hard]) for (let i = 1; i < 4; i++) endTurn(s)
  assert.ok(easy.units.some((u) => u.owner === 'raider'))
  assert.ok(!standard.units.some((u) => u.owner === 'raider'))
  for (let i = 4; i < 14; i++) endTurn(hard)
  assert.ok(!hard.units.some((u) => u.owner === 'raider'))
})

test('Beş devletin her birinde 48 tur boyunca kayıt ve yükleme kayıpsız', () => {
  for (const nation of Object.keys(profiles) as Nation[]) {
    const state = play(nation)
    for (let i = 0; i < 48; i++) {
      endTurn(state)
      const save = record(state)
      const loaded = parseSave(JSON.stringify(save), map)
      assert.deepEqual(loaded, save)
      assert.ok(!('map' in loaded.game))
    }
  }
})
test('Kanal, ticaret ve hareket hakları yüklemeden sonra aynı tur sonucunu üretir', () => {
  const state = play()
  assert.ok(build(state, state.cities[0], 'canal').ok)
  assert.ok(trade(state, 'babylon', 'assyria', 'clay', 'tin').ok)
  state.units[0].moves = 0
  const save = record(state)
  const loaded = { ...parseSave(JSON.stringify(save), map).game, map }
  endTurn(loaded)
  endTurn(state)
  assert.deepEqual(loaded, state)
})
test('Geçersiz sürüm, bozuk durum ve hatalı başvurular reddedilir', () => {
  const save = record()
  for (const corrupt of [
    { version: 2 },
    { mapId: 'foreign' },
    { id: 'other' },
    { title: '' },
    { view: { ...view, selection: { unit: 'u404' } } },
    { view: { ...view, camera: { ...view.camera, span: 0 } } },
  ]) {
    assert.throws(() => parseSave(JSON.stringify({ ...save, ...corrupt }), map))
  }
  for (const corrupt of [
    { cities: [] },
    { weather: 'typhoon' },
    { turn: -1 },
    { difficulty: 'extreme' },
    { raidPeriod: 1 },
    { cities: [{ ...save.game.cities[0], name: '<img>' }, ...save.game.cities.slice(1)] },
    { units: [save.game.units[0], save.game.units[0]] },
    { units: [{ ...save.game.units[0], tile: 999 }] },
    { stocks: { ...save.game.stocks, babylon: { ...save.game.stocks.babylon, clay: -1 } } },
    { relations: { 'assyria:babylon': 'trade' } },
    { log: [{ turn: 2, text: 'test' }] },
  ]) {
    assert.throws(() => parseSave(JSON.stringify({ ...save, game: { ...save.game, ...corrupt } }), map))
  }
})
test('Ayrı seferler ve içe aktarılan kopya birbirinin üstüne yazılmaz', () => {
  const db = new Map<string, string>()
  const storage = {
    get length() {
      return db.size
    },
    key: (i: number) => Array.from(db.keys())[i] ?? null,
    setItem: (k: string, v: string) => {
      db.set(k, v)
    },
    getItem: (k: string) => db.get(k) ?? null,
    removeItem: (k: string) => {
      db.delete(k)
    },
  }
  const archive = new Archive(map, storage)
  const game = play(),
    auto = record(game)
  assert.ok(archive.write(auto))
  const manual = archive.import(JSON.stringify(auto)).save
  assert.notEqual(manual.id, auto.id)
  assert.equal(manual.kind, 'manual')
  endTurn(game)
  assert.ok(archive.write(snapshot(game, view, auto.id, auto.title, 'auto')))
  assert.ok(archive.write(record(play('egypt'))))
  db.set(SLOT + uid(), 'broken')
  db.set('some-other-app', 'unrelated')
  const reload = new Archive(map, storage)
  const list = reload.list()
  assert.equal(list.invalid, 1)
  assert.equal(list.saves.length, 3)
  assert.equal(list.saves[0].game.player, 'egypt')
  assert.equal(reload.get(auto.id)?.game.turn, 2)
  assert.equal(reload.get(manual.id)?.game.turn, 1)
  assert.throws(() => reload.import('not-json'))
  assert.ok(reload.remove(manual.id))
  assert.equal(reload.list().saves.length, 2)
  assert.equal(db.get('some-other-app'), 'unrelated')
})
test('Tarayıcı kotası dolunca JSON yedeği alınabilen geçici kopya korunur', () => {
  const archive = new Archive(map, {
    length: 0,
    key: () => null,
    getItem: () => null,
    removeItem: () => {},
    setItem: () => {
      throw Error('QuotaExceededError')
    },
  })
  const save = record()
  assert.equal(archive.write(save), false)
  assert.equal(archive.list().available, false)
  assert.deepEqual(archive.get(save.id), save)
})
test('Sonuçlanmış oyunlar devam edilebilir seferlerden ayırt edilir', () => {
  const { game } = record()
  assert.equal(completed(game), '')
  game.cities.forEach((c) => (c.owner = 'egypt'))
  assert.equal(completed(game), 'Yenilgi')
  game.player = 'egypt'
  assert.equal(completed(game), 'Zafer')
})

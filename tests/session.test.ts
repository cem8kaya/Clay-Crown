import { sendAid } from '../src/engine/collapse'
import { decide } from '../src/engine/decisions'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { emptySchools } from '../src/types/knowledge'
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
    const state = play(nation, { difficulty: 'normal', raidPeriod: 6, cultureVictory: false })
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
    { version: 6 },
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

test('Eski kayıt dönüştürülürken mevcut tur için geriye dönük karar yaratılmaz', () => {
  const state = play('assyria')
  endTurn(state)
  endTurn(state)
  const original = record(state)
  const {
    treaties,
    truces,
    stele,
    pending,
    schools,
    culturalWinner,
    cultureVictory,
    scenario,
    strategy,
    aid,
    ...previous
  } = original.game
  assert.equal(pending?.kind, 'flood')
  const migrated = parseSave(JSON.stringify({ ...original, version: 1, game: previous }), map)
  assert.equal(migrated.version, 5)
  assert.deepEqual(migrated.game, {
    ...previous,
    cultureVictory: false,
    scenario: 'classic',
    strategy: 'legacy',
    aiDistricts: false,
    aid: [null, null, null],
    culturalWinner: null,
    schools: emptySchools(),
    treaties: [],
    truces: [],
    stele: false,
    pending: null,
  })
  assert.deepEqual(migrated.view, original.view)
})
test('Çelişen antlaşmalar, süresi geçen ateşkes ve yanlış şehre ait karar kabul edilmez', () => {
  const s = play()
  endTurn(s)
  endTurn(s)
  const original = record(s)
  const alliance = { kind: 'alliance', a: 'babylon', b: 'assyria', turn: 1 }
  const vassal = { ...alliance, kind: 'vassal' }
  const marriage = { ...alliance, kind: 'marriage' }
  const truce = { a: 'babylon', b: 'assyria', until: 9 }
  for (const corrupt of [
    { pending: { kind: 'flood', city: 'c1' } },
    { pending: { kind: 'drought', city: 'c0' } },
    { stele: true },
    { treaties: null },
    { treaties: [{ ...alliance, turn: 4 }] },
    { treaties: [alliance, vassal] },
    { treaties: [alliance], truces: [truce] },
    { treaties: [alliance], relations: { 'assyria:babylon': 'war' } },
    { treaties: [marriage, { ...marriage, b: 'elam' }] },
    { treaties: [vassal, { ...vassal, a: 'assyria', b: 'egypt' }] },
    { truces: [{ ...truce, until: 3 }] },
    { truces: [{ ...truce, until: 10 }] },
  ])
    assert.throws(() =>
      parseSave(JSON.stringify({ ...original, game: { ...s, map: undefined, ...corrupt } }), map),
    )
})
test('Hukuk steli yalnız oyuncunun şehirlerine her tur iki ek sadakat sağlar', () => {
  const a = play()
  const b = play()
  for (const s of [a, b]) {
    s.turn = 12
    for (const c of s.cities) c.loyalty = 60
  }
  b.stele = true
  endTurn(a)
  endTurn(b)
  for (const [i, c] of a.cities.entries()) {
    assert.equal(b.cities[i].loyalty - c.loyalty, c.owner === a.player ? 2 : 0)
  }
  assert.equal(parseSave(JSON.stringify(record(b)), map).game.stele, true)
})

test('İkinci sürümdeki Susa seferi önceki kurallar ve diplomasiyle devam eder', () => {
  const raw = readFileSync('docs/Susa.json', 'utf8')
  const s = parseSave(raw, map)
  assert.equal(s.version, 5)
  assert.deepEqual(s.game, {
    ...JSON.parse(raw).game,
    cultureVictory: false,
    scenario: 'classic',
    strategy: 'legacy',
    aiDistricts: false,
    aid: [null, null, null],
    culturalWinner: null,
    schools: emptySchools(),
  })
  assert.equal(completed(s.game), '')
})
test('Babil örnek seferi son turu ve zaferi kayıpsız yükler', () => {
  const s = { ...parseSave(readFileSync('docs/Babil.json', 'utf8'), map).game, map }
  assert.equal(s.turn, 22)
  assert.equal(completed(s), '')
  endTurn(s)
  assert.equal(s.turn, 23)
  assert.equal(completed(s), 'Kültürel zafer')
  const saved = parseSave(JSON.stringify(record(s)), map)
  assert.equal(saved.game.culturalWinner, 'babylon')
  assert.equal(saved.game.schools.babylon.prestige, 360)
  endTurn(s)
  assert.deepEqual(s, { ...saved.game, map })
  for (const changes of [
    { cultureVictory: false },
    { culturalWinner: 'egypt' },
    { cities: s.cities.map((c) => ({ ...c, owner: s.player })) },
    { pending: { kind: 'stele', city: 'c0' } },
  ]) {
    assert.throws(() => parseSave(JSON.stringify({ ...saved, game: { ...saved.game, ...changes } }), map))
  }
})
test('Geçersiz bilgi hedefi, önkoşul, ilerleme veya yasa bilgisi reddedilir', () => {
  for (const patch of [
    { goal: 'copper' },
    { known: ['iron'] },
    { known: ['bronze', 'bronze'] },
    { known: ['bronze'], goal: 'bronze' },
    { progress: { siege: 3 } },
    { progress: { writing: 16 } },
    { progress: { writing: 0 } },
    { known: ['writing'], progress: { writing: 3 } },
    { law: 'courts', lawTurn: 1 },
    { known: ['writing', 'code'], law: 'courts', lawTurn: 2 },
    { law: 'tariffs' },
  ]) {
    const saved = record()
    Object.assign(saved.game.schools.babylon, patch)
    assert.throws(() => parseSave(JSON.stringify(saved), map))
  }
})
test('Bir rakibin kültürel zaferi yüklenen seferde de yenilgi olarak görünür', () => {
  const saved = parseSave(readFileSync('docs/Babil.json', 'utf8'), map)
  const s = { ...saved.game, map }
  endTurn(s)
  s.player = 'assyria'
  const { game } = parseSave(JSON.stringify(record(s)), map)
  assert.equal(completed(game), 'Kültürel yenilgi')
})

test('Nil Deltası örnek kaydı tek kararla hem yenilgiye hem zafere gider', () => {
  const raw = readFileSync('docs/Nil.json', 'utf8')
  for (const help of [true, false]) {
    const saved = parseSave(raw, map)
    const s = { ...saved.game, map }
    assert.equal(s.turn, 14)
    assert.equal(s.scenario, 'collapse')
    assert.deepEqual(s.aid, ['grain', null, null])
    if (help) assert.ok(sendAid(s, 'arms').ok)
    for (let i = 14; i < 19 && !completed(s); i++) {
      endTurn(s)
      if (s.pending) assert.ok(decide(s, 0).ok)
    }
    assert.equal(s.turn, help ? 19 : 15)
    assert.equal(completed(s), help ? 'Çöküşten kurtuldunuz' : 'İkmal hattı çöktü')
    assert.equal(completed(parseSave(JSON.stringify(record(s)), map).game), completed(s))
  }
})

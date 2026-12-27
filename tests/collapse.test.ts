import { test } from 'node:test'
import assert from 'node:assert/strict'
import { newGame, profiles } from '../src/engine'
import { crisisOutcome, sendAid, deliveries, yearOf, waves, needsReminder } from '../src/engine/collapse'
import { decide } from '../src/engine/decisions'
import { deploy, endTurn } from '../src/simulation'
import { completed, parseSave, snapshot, uid } from '../src/session/archive'
import { makeMap } from '../src/world/geography'
import type { Nation, State } from '../src/types'
import { research } from '../src/engine/knowledge'
const map = makeMap()
function play(n: Nation = 'babylon') {
  const s = newGame(map, n, {
    difficulty: 'normal',
    raidPeriod: 6,
    scenario: 'collapse',
    cultureVictory: true,
  })
  deploy(s)
  return s
}
function turn(s: State) {
  endTurn(s)
  if (s.pending) assert.ok(decide(s, 0).ok)
}
function save(s: State) {
  return snapshot(
    s,
    {
      camera: { x: 33.775, z: 19.5, tilt: 0.916, span: 12.8 },
      selection: {},
      grid: false,
      nodes: false,
      unread: true,
      layer: 'normal',
    },
    uid(),
    'Kıyı nöbeti',
    'auto',
  )
}
test('Geç Tunç Çağı kendi takvimi ve araştırmalarıyla başlar, klasik senaryo ayrı kalır', () => {
  const s = play()
  assert.equal(yearOf(s), 1200)
  assert.equal(yearOf(s, 5), 1199)
  assert.equal(s.raidPeriod, 0)
  assert.equal(s.cultureVictory, false)
  for (const school of Object.values(s.schools)) assert.deepEqual(school.known, ['bronze', 'writing'])
  const old = newGame(map, 'babylon')
  assert.equal(yearOf(old), 1792)
  assert.equal(sendAid(old, 'arms').ok, false)
  assert.equal(old.strategy, 'rulers')
  assert.equal(crisisOutcome(old), '')
})
test('Her dönem yalnız bir kez yardım yapılabilir, kaynak ve onarım miktarları sınırlıdır', () => {
  const s = play(),
    stock = s.stocks.babylon
  s.cities[0].hp = 68
  stock.tin = 5
  const before = structuredClone(s)
  assert.equal(sendAid(s, 'arms').ok, false)
  assert.deepEqual(s, before)
  stock.tin = 6
  assert.ok(sendAid(s, 'arms').ok)
  assert.equal(s.cities[0].hp, 93)
  assert.equal(s.cities[5].hp, 100)
  assert.equal(stock.tin, 0)
  assert.equal(stock.copper, 18)
  assert.equal(sendAid(s, 'grain').ok, false)
  assert.equal(deliveries(s), 1)
  for (let i = 1; i < 5; i++) turn(s)
  s.units[0].hp = 47
  assert.ok(sendAid(s, 'silver').ok)
  assert.equal(s.units[0].hp, 77)
})
test('Kıyı yardımı çıkarmayı küçültür, ticaret kaybını önler ve T5 kaydı aynı sonuçla yüklenir', () => {
  const a = play(),
    b = play()
  for (let i = 1; i < 5; i++) {
    if (i === 4) {
      assert.ok(needsReminder(a))
      assert.ok(sendAid(a, 'grain').ok)
      assert.equal(needsReminder(a), false)
    }
    turn(a)
    turn(b)
  }
  assert.equal(a.units.filter((u) => u.owner === 'raider').length, 2)
  assert.equal(b.units.filter((u) => u.owner === 'raider').length, 3)
  assert.equal(a.stocks.babylon.tin - b.stocks.babylon.tin, 5)
  assert.equal(a.stocks.babylon.silver - b.stocks.babylon.silver, 10)
  const loaded = { ...parseSave(JSON.stringify(save(a)), map).game, map }
  assert.deepEqual(loaded, a)
  turn(a)
  turn(loaded)
  assert.deepEqual(loaded, a)
})
test('İki kez ikmal kaçarsa veya son şehir kaybedilirse oyun sona erer', () => {
  const s = play()
  for (let i = 1; i < 10; i++) turn(s)
  assert.equal(s.turn, 10)
  assert.equal(completed(s), 'İkmal hattı çöktü')
  assert.equal(s.pending, null)
  const done = structuredClone(s)
  assert.equal(sendAid(s, 'silver').ok, false)
  assert.equal(research(s, 'iron').ok, false)
  endTurn(s)
  assert.deepEqual(s, done)
  const other = play()
  for (const c of other.cities) c.owner = 'elam'
  assert.equal(completed(other), 'Hanedanın sonu')
})
test('Beş devletle 18 mevsim tamamlanabilir, çıkarmalar kıyıda ve boş hücrelerde gerçekleşir', () => {
  for (const n of Object.keys(profiles) as Nation[]) {
    const s = play(n)
    for (let i = 1; i <= 18; i++) {
      if (i === 1 || i === 5 || i === 10)
        assert.ok(sendAid(s, i === 1 ? 'grain' : i === 5 ? 'arms' : 'silver').ok)
      assert.equal(completed(s), '')
      const serial = s.serial
      turn(s)
      assert.equal(s.turn, i + 1)
      const landed = s.units.filter((u) => u.owner === 'raider' && Number(u.id.slice(1)) >= serial)
      const wave = waves.find((w) => w.turn === s.turn)
      assert.equal(landed.length, wave ? wave.units.length - 1 : 0)
      for (const u of landed) {
        const t = map.tiles[u.tile]
        assert.notEqual(t.biome, 'sea')
        assert.ok(t.neighbors.some((id) => map.tiles[id].biome === 'sea'))
        assert.ok(!s.cities.some((c) => c.tile === t.id))
      }
      assert.equal(new Set(s.units.map((u) => u.tile)).size, s.units.length)
      assert.deepEqual(parseSave(JSON.stringify(save(s)), map).game, save(s).game)
    }
    assert.equal(completed(s), 'Çöküşten kurtuldunuz')
    assert.equal(s.pending, null)
  }
})
test('İki sevkiyat yeterlidir, kaçırılan tek kıyı 18. mevsimin sonunu engellemez', () => {
  const s = play()
  for (let t = 1; t < 19; t++) {
    if (t === 5 || t === 10) assert.ok(sendAid(s, 'grain').ok)
    turn(s)
  }
  assert.equal(deliveries(s), 2)
  assert.equal(completed(s), 'Çöküşten kurtuldunuz')
})
test('Yanlış senaryo ve henüz açılamayan sevkiyatlar kayıtta reddedilir', () => {
  const saved = save(play())
  for (const patch of [
    { scenario: 'missing' },
    { aid: [null, 'arms', null] },
    { aid: ['gold', null, null] },
    { aid: [] },
    { strategy: 'legacy' },
    { raidPeriod: 4 },
    { turn: 20 },
    { turn: 11 },
    { cultureVictory: true },
  ]) {
    assert.throws(() => parseSave(JSON.stringify({ ...saved, game: { ...saved.game, ...patch } }), map))
  }
})

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { newGame, production, income, economy } from '../src/engine'
import { advanceProjects, commission, cancelProject, refund } from '../src/engine/districts'
import { archives, science, renown } from '../src/engine/knowledge'
import { sendAid } from '../src/engine/collapse'
import { parseSave, snapshot, uid } from '../src/session/archive'
import { command, forecast, fortify, deploy, endTurn } from '../src/simulation'
import { makeMap } from '../src/world/geography'
import type { State } from '../src/types'

const map = makeMap()
function campaign() {
  const s = newGame(map, 'babylon')
  deploy(s)
  return s
}
function siege() {
  const save = parseSave(readFileSync(new URL('../docs/Kusatma.json', import.meta.url), 'utf8'), map)
  const s: State = { ...save.game, map }
  const u = s.units.find((x) => x.id === save.view.selection.unit)!
  return { s, u, c: s.cities[4], view: save.view }
}
test('Ödeme peşindir, şehir başına tek bölge yapılır ve yarım kaynaklar aşağı yuvarlanır', () => {
  const s = campaign(),
    c = s.cities[0],
    cash = s.stocks.babylon
  const before = { ...cash }
  assert.ok(!commission(s, s.cities[1], 'bazaar').ok)
  assert.deepEqual(cash, before)
  assert.ok(commission(s, c, 'bazaar').ok)
  assert.deepEqual(cash, { ...before, clay: 62, wood: 44, barley: 95 })
  assert.ok(!commission(s, c, 'gardens').ok)
  advanceProjects(s)
  assert.deepEqual(refund('bazaar'), { clay: 14, wood: 8, barley: 12 })
  assert.ok(cancelProject(s, c).ok)
  assert.ok(!cancelProject(s, c).ok)
  assert.deepEqual(cash, { ...before, clay: 76, wood: 52, barley: 107 })
  cash.copper = 9
  assert.ok(!commission(s, c, 'barracks').ok)
  assert.equal(c.project, undefined)
  assert.equal(cash.wood, 52)
})
test('Teraslar iki tam turdan sonra ürün verir ve sulamanın tuz etkisini azaltır', () => {
  const s = campaign(),
    c = s.cities[0]
  c.buildings.push('canal')
  c.irrigating = true
  const before = income(s, s.player)
  assert.ok(commission(s, c, 'gardens').ok)
  assert.deepEqual(income(s, s.player), before)
  const expected = s.stocks.babylon.barley + before.barley
  endTurn(s)
  assert.equal(s.stocks.babylon.barley, expected)
  assert.equal(c.project?.remaining, 1)
  endTurn(s)
  assert.equal(c.district, 'gardens')
  assert.equal(c.project, undefined)
  assert.ok(!commission(s, c, 'library').ok)
  assert.ok(!cancelProject(s, c).ok)
  const control = structuredClone(s)
  delete control.cities[0].district
  economy(s)
  economy(control)
  assert.equal(c.salt, control.cities[0].salt - 3)
  assert.equal(s.stocks.babylon.barley, control.stocks.babylon.barley + 7)
})
test('Özel bölgelerin bakım ve üretimi şehir ile hazineye birlikte yansır', () => {
  const s = campaign(),
    c = s.cities[0],
    net = income(s, 'babylon'),
    base = production(s, c)
  c.district = 'bazaar'
  assert.deepEqual(production(s, c), { ...base, silver: base.silver + 5, barley: base.barley - 2 })
  assert.deepEqual(income(s, 'babylon'), { ...net, silver: net.silver + 5, barley: net.barley - 2 })
  c.district = 'barracks'
  assert.equal(income(s, 'babylon').silver, net.silver - 1)
  const study = science(s, 'babylon'),
    fame = renown(s, 'babylon')
  c.district = 'library'
  assert.equal(income(s, 'babylon').silver, net.silver - 2)
  assert.equal(science(s, 'babylon'), study + 4)
  assert.equal(renown(s, 'babylon'), fame + 2)
  assert.equal(archives(s, 'babylon'), 0)
})
test('Susa örneğindeki son saldırı tahmini aynen gerçekleşir, fetih yarım ve bitmiş projeleri korur', () => {
  for (const complete of [false, true]) {
    const { s, u, c } = siege()
    if (complete) c.district = 'bazaar'
    else c.project = { kind: 'bazaar', remaining: 1 }
    const projected = forecast(s, u, c.tile)
    assert.equal(projected?.hit, 9)
    assert.equal(projected?.outcome, 'capture')
    const result = command(s, u, c.tile)
    assert.deepEqual(result.battle, projected)
    assert.equal(c.owner, 'babylon')
    assert.equal(c.hp, 50)
    assert.equal(c.loyalty, 65)
    assert.ok(!commission(s, c, 'barracks').ok)
    advanceProjects(s)
    assert.equal(c.district, 'bazaar')
  }
})
test('Rakipler erken yatırım yapmaz, savunma ve iaşeyi önceler, acil durum stoklarını korur', () => {
  const s = campaign()
  s.turn = 3
  advanceProjects(s)
  assert.ok(!s.cities.some((c) => c.project))
  s.turn = 7
  s.cities[1].hp = 52
  s.stocks.assyria.wood = 20
  advanceProjects(s)
  assert.equal(s.cities[1].project?.kind, undefined)
  s.stocks.assyria.wood = 21
  advanceProjects(s)
  assert.equal(s.cities[1].project?.kind, 'barracks')
  assert.equal(s.stocks.assyria.wood, 9)
  s.turn = 8
  s.stocks.elam.barley = 30
  advanceProjects(s)
  assert.equal(s.cities[4].project?.kind, 'gardens')
  assert.ok(!s.cities[10].project)
  assert.ok(!s.cities[0].project)
})
test('5. biçimde mevzi ve inşaat yüklenir, eksik ve çelişkili kayıtlar reddedilir', () => {
  const s = campaign()
  assert.ok(commission(s, s.cities[0], 'library').ok)
  endTurn(s)
  assert.ok(fortify(s, s.units[0]).ok)
  const view = { ...siege().view, selection: { city: 'c0' } }
  const original = structuredClone(snapshot(s, view, uid(), 'Arşiv', 'auto'))
  const save = parseSave(JSON.stringify(original), map)
  assert.deepEqual(save, original)
  const restored = { ...structuredClone(save.game), map }
  endTurn(restored)
  endTurn(s)
  assert.deepEqual(restored, s)
  for (const patch of [
    { kind: 'unknown', remaining: 1 },
    { kind: 'library', remaining: 0 },
    { kind: 'library', remaining: 5 },
    { kind: 'library', remaining: 1.5 },
  ]) {
    const broken = structuredClone(save)
    Object.assign(broken.game.cities[0].project!, patch)
    assert.throws(() => parseSave(JSON.stringify(broken), map))
  }
  const broken = structuredClone(original)
  broken.game.cities[0].district = 'gardens'
  assert.throws(() => parseSave(JSON.stringify(broken), map))
  const fresh = campaign()
  const invalid = snapshot(fresh, view, uid(), 'Hatalı', 'auto')
  invalid.game.units[0].fortified = true
  assert.throws(() => parseSave(JSON.stringify(invalid), map))
})
test('Eski Nil kaydında rakipler yeni projeler başlatmaz, oyuncu bölge kurabilir', () => {
  const file = readFileSync(new URL('../docs/Nil.json', import.meta.url), 'utf8')
  const save = parseSave(file, map)
  assert.equal(save.version, 5)
  const s = { ...save.game, map }
  assert.equal(s.aiDistricts, false)
  const egypt = s.cities.find((c) => c.owner === s.player)!
  assert.ok(commission(s, egypt, 'gardens').ok)
  assert.ok(sendAid(s, 'arms').ok)
  for (let i = 0; i < 4; i++) endTurn(s)
  assert.ok(!s.cities.some((c) => c.owner !== s.player && (c.district || c.project)))
  assert.equal(egypt.district, 'gardens')
})

test('Sefere nokta konduğunda inşaat ve mevzi emirleri stokları ve birlikleri değiştirmez', () => {
  const s = campaign()
  assert.ok(commission(s, s.cities[0], 'gardens').ok)
  for (const c of s.cities) c.owner = s.player
  const before = structuredClone(s)
  assert.ok(!cancelProject(s, s.cities[0]).ok)
  assert.ok(!commission(s, s.cities[5], 'bazaar').ok)
  assert.ok(!fortify(s, s.units[0]).ok)
  assert.deepEqual(s, before)
})

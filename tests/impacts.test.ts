import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build, economy, income, influence, newGame, production, toggleCanal } from '../src/engine'
import { archives, enact, research } from '../src/engine/knowledge'
import {
  attackPower,
  command,
  defensePower,
  deploy,
  diplomacy,
  endTurn,
  recruit,
  troops,
  weatherAt,
} from '../src/simulation'
import type { Law, Tech } from '../src/types'
import { threshold } from '../src/types/knowledge'
import { makeMap } from '../src/world/geography'

const map = makeMap()
function play(...known: Tech[]) {
  const s = newGame(map, 'babylon')
  deploy(s)
  s.schools.babylon.known = known
  return s
}

test('Drenaj yalnız sulanan tarlalarda tuz birikimini azaltır', () => {
  const s = play('drainage')
  const c = s.cities[0]
  const initial = c.salt
  assert.ok(build(s, c, 'canal').ok)
  economy(s)
  assert.equal(c.salt, initial + 2)
  s.weather = 'rain'
  economy(s)
  assert.equal(c.salt, initial)
  s.weather = 'clear'
  assert.ok(toggleCanal(s, c).ok)
  economy(s)
  assert.equal(c.salt, initial - 8)
})

test('Takvim gerçek hava döngüsünü kullanır, fırtına kaybını önler ve her şehirde 3 ek arpa üretir', () => {
  const s = play('drainage', 'astronomy')
  const c = s.cities[0]
  const normal = production(s, c).barley
  s.weather = 'sand'
  assert.ok(production(s, c).barley < normal)
  s.schools.babylon.known.push('calendar')
  assert.equal(production(s, c).barley, normal + 3)
  s.weather = 'clear'
  assert.equal(production(s, c).barley, normal + 3)
  for (const turn of [7, 8, 9, 63]) {
    s.turn = turn - 1
    endTurn(s)
    assert.equal(s.weather, weatherAt(turn))
  }
  assert.equal(weatherAt(7), 'rain')
  assert.equal(weatherAt(8), 'clear')
  assert.equal(weatherAt(63), 'sand')
})

test('Yasa maliyeti ve yararı şehir başına bir kez uygulanır, hukuk steli ek sadakatini korur', () => {
  function run(law: Law | null) {
    const s = play('writing', 'code')
    const city = s.cities[0]
    city.loyalty = 60
    s.turn = 13
    s.stele = true
    if (law) assert.ok(enact(s, law).ok)
    const expected = income(s, s.player)
    const { barley, silver } = s.stocks.babylon
    economy(s)
    assert.equal(s.stocks.babylon.barley, barley + expected.barley)
    assert.equal(s.stocks.babylon.silver, silver + expected.silver)
    return { loyalty: city.loyalty, barley: expected.barley, silver: expected.silver }
  }
  const { loyalty, barley, silver } = run(null)
  assert.equal(loyalty, 65)
  assert.deepEqual(run('courts'), { loyalty: loyalty + 3, barley, silver: silver - 2 })
  assert.deepEqual(run('granaries'), { loyalty, barley: barley + 8, silver: silver - 2 })
  assert.deepEqual(run('tariffs'), { loyalty: loyalty - 2, barley, silver: silver + 4 })
})

test('Tunç dökümhanesi ve tapınak bonusu yapıya ve sahibine bağlıdır', () => {
  const s = play()
  const c = s.cities[0],
    t = map.tiles[c.tile]
  assert.ok(build(s, c, 'foundry').ok)
  assert.ok(build(s, c, 'temple').ok)
  const tin = production(s, c).tin
  const support = influence(s, t).babylon!
  s.schools.babylon.known.push('bronze', 'writing', 'code', 'epic')
  assert.equal(production(s, c).tin, tin + 1)
  assert.equal(influence(s, t).babylon, support + 3)
  c.owner = 'egypt'
  assert.equal(production(s, c).tin, tin)
})

test('Tunç ve demir orduya yansır, istilacılar ve rakipler yabancı araştırmalardan yararlanmaz', () => {
  const s = play('bronze', 'siege', 'iron')
  assert.equal(attackPower(s, 'babylon', 'spear'), troops.spear.attack + 10)
  assert.equal(defensePower(s, 'babylon', 'spear'), troops.spear.defense + 4)
  assert.equal(attackPower(s, 'raider', 'spear'), troops.spear.attack)
  assert.equal(defensePower(s, 'raider', 'spear'), troops.spear.defense)
  assert.equal(attackPower(s, 'assyria', 'spear'), troops.spear.attack)

  function battle(weapon: Tech[], armor: Tech[]) {
    const state = play(...weapon)
    state.schools.elam.known = armor
    const a = state.units.find((u) => u.owner === 'babylon')!
    const b = state.units.find((u) => u.owner === 'elam')!
    b.tile = map.tiles[a.tile].neighbors.find(
      (id) =>
        map.tiles[id].biome !== 'sea' &&
        !state.units.some((u) => u.tile === id) &&
        !state.cities.some((c) => c.tile === id),
    )!
    assert.ok(diplomacy(state, 'babylon', 'elam', 'war').ok)
    assert.ok(command(state, a, b.tile).ok)
    return 100 - b.hp
  }
  const base = battle([], [])
  assert.equal(battle(['bronze'], []), base + 4)
  assert.equal(battle(['bronze', 'siege', 'iron'], []), base + 10)
  assert.equal(battle([], ['bronze', 'siege', 'iron']), base - 2)
})

test('Kuşatma mühendisliğinin ek hasarı sur indiriminden önce hesaba katılır', () => {
  for (const wall of [false, true]) {
    const s = play('bronze', 'siege')
    const target = s.cities[4]
    if (wall) assert.ok(build(s, target, 'wall').ok)
    assert.ok(recruit(s, s.cities[0], 'chariot').ok)
    assert.ok(diplomacy(s, 'babylon', 'elam', 'war').ok)
    assert.ok(command(s, s.units.at(-1)!, target.tile).ok)
    assert.equal(100 - target.hp, Math.round((36 + 12) * (wall ? 0.57 : 1)))
  }
})

test('Bilgi tur başına bir kez işlenir, kültür odaklı rakip iki şehirde arşiv kurar', () => {
  const s = newGame(map, 'egypt')
  deploy(s)
  assert.ok(research(s, 'calendar').ok)
  endTurn(s)
  assert.equal(s.schools.egypt.progress.drainage, 4)
  for (let i = 0; i < 5; i++) endTurn(s)
  assert.ok(archives(s, 'babylon') >= 2)
})

test('Kültürel zafer turunda taşkın kararı açılmaz', () => {
  const s = play('writing', 'code', 'epic')
  for (const c of s.cities.filter((c) => c.owner === s.player)) assert.ok(build(s, c, 'archive').ok)
  s.turn = 2
  s.schools.babylon.prestige = threshold - 1
  endTurn(s)
  assert.equal(s.turn, 3)
  assert.equal(s.culturalWinner, s.player)
  assert.equal(s.pending, null)
})

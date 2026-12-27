import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as T from 'three'
import type { BattleEvent } from '../src/types'
import { tileId } from '../src/types/hex'
import { makeMap } from '../src/world/geography'
import { battleEffects } from '../src/world/effects'

const map = makeMap()
const event: BattleEvent = {
  from: tileId(18, 13),
  to: tileId(20, 13),
  kind: 'archer',
  attacker: 'babylon',
  defender: 'assyria',
  target: 'spear',
  hit: 36,
  reply: 0,
  attackerHP: 100,
  defenderHP: 91,
  outcome: 'hit',
  modifiers: [],
}

test('Ok yağmuru zeminin üstünde kavis çizer ve hasardan sonra etkiler temizlenir', () => {
  const live = new T.Group()
  const fx = battleEffects(live, map)
  fx.play(event)
  fx.animate(0.21)
  const burst = live.children[0]
  const arrows = burst.children.find((e) => e instanceof T.InstancedMesh)!
  const dust = burst.children.find((e) => e instanceof T.Points)!
  assert.equal(dust.visible, false)
  assert.ok(arrows.count >= 5)
  const start = map.tiles[event.from],
    target = map.tiles[event.to]
  const world = new T.Matrix4()
  arrows.getMatrixAt(0, world)
  const point = new T.Vector3().setFromMatrixPosition(world)
  assert.ok(point.y > (target.y + start.y) / 2 + 1 && point.x > start.x && point.x < target.x)
  fx.animate(0.13)
  fx.animate(0.13)
  assert.equal(dust.visible, true)
  for (let i = 0; i < 9; i++) fx.animate(0.13)
  assert.equal(live.children.length, 0)
})

test('Eşzamanlı kuşatma ve karşı darbeler ayrı işlenir, sıfırlama diğer modelleri korur', () => {
  const live = new T.Group(),
    town = new T.Group()
  live.add(town)
  const fx = battleEffects(live, map)
  fx.play({ ...event, from: tileId(19, 13), kind: 'ram', target: 'city', reply: 7 })
  fx.play({ ...event, to: tileId(19, 13), kind: 'chariot', outcome: 'rout' })
  for (let i = 0; i < 5; i++) fx.animate(0.13)
  let clouds = 0,
    disposed = 0
  live.traverseVisible((o) => {
    if (o instanceof T.Points) {
      clouds++
      o.material.map.addEventListener('dispose', () => disposed++)
    }
  })
  assert.equal(clouds, 3)
  fx.reset()
  assert.equal(disposed, 3)
  assert.deepEqual(live.children, [town])
})

test('Hareketi azalt tercihi açıkken parçacık ve mermi çizilmez', (t) => {
  Object.defineProperty(globalThis, 'matchMedia', { configurable: true, value: () => ({ matches: true }) })
  t.after(() => {
    Reflect.deleteProperty(globalThis, 'matchMedia')
  })
  const live = new T.Group(),
    fx = battleEffects(live, map)
  fx.play(event)
  fx.animate(0.26)
  live.traverse((o) => assert.ok(!(o instanceof T.InstancedMesh) && !(o instanceof T.Points)))
  fx.reset()
})

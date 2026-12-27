import type { Building, City, Doctrine, Nation, Resource, State, Troop, Unit } from '../types'
import { distance } from '../types/hex'
import { defenders } from './treaties'

interface Policy extends Doctrine {
  projects: Building[]
  muster: Troop[]
  export: Resource
  reach: number
  guard: number
}

export const policies: Record<Nation, Policy> = {
  babylon: {
    title: 'Yazıcılar',
    summary: 'Arşivler ve tapınaklarla nüfuzunu yayar. Okçularıyla şehirlerini korur.',
    projects: ['archive', 'temple', 'ziggurat'],
    muster: ['archer', 'spear', 'archer', 'chariot'],
    export: 'clay',
    reach: 5,
    guard: 3,
  },
  assyria: {
    title: 'Fatihler',
    summary: 'Dökümhanelere yatırım yapar. Koçbaşlarıyla zayıf komşularını kuşatır.',
    projects: ['foundry', 'archive', 'granary'],
    muster: ['chariot', 'ram', 'archer', 'spear'],
    export: 'wood',
    reach: 10,
    guard: 1,
  },
  hatti: {
    title: 'Savaş arabaları',
    summary: 'Sınırlarına sur örer. Savaş arabalarıyla düşman okçularını avlar.',
    projects: ['wall', 'foundry', 'granary'],
    muster: ['chariot', 'chariot', 'archer', 'spear'],
    export: 'tin',
    reach: 7,
    guard: 2,
  },
  egypt: {
    title: 'Nil’in ambarları',
    summary: 'Kanallar ve ambarlar kurar. Okçularını kıyı savunmasında tutar.',
    projects: ['canal', 'granary', 'temple'],
    muster: ['archer', 'archer', 'spear', 'chariot'],
    export: 'barley',
    reach: 4,
    guard: 4,
  },
  elam: {
    title: 'Bakır tüccarları',
    summary: 'Karum pazarları kurar. Bakır ticareti yaptığı hanedanlarla evlilik arar.',
    projects: ['market', 'archive', 'foundry'],
    muster: ['spear', 'archer', 'spear', 'chariot'],
    export: 'copper',
    reach: 6,
    guard: 3,
  },
}

// Fill the first missing role, including repeated roles. Replacing losses
// matters more than following a fixed rotation based on the army's size.
export function muster(n: Nation, army: Unit[], war: boolean, raiders: boolean): Troop {
  const available = army.map((u) => u.kind)
  if (!available.length) return 'spear'
  if (raiders && !available.includes('archer')) return 'archer'
  if (war && !raiders && available.length >= (n === 'assyria' ? 2 : 3) && !available.includes('ram'))
    return 'ram'
  for (const kind of policies[n].muster) {
    if (kind === 'ram' && (!war || raiders)) continue
    const i = available.indexOf(kind)
    if (i < 0) return kind
    available.splice(i, 1)
  }
  return 'spear'
}

export function raidThreat(s: State, towns: City[]): boolean {
  return s.units.some(
    (u) =>
      u.owner === 'raider' &&
      towns.some(
        (c) => distance(s.map.tiles[u.tile], s.map.tiles[c.tile]) <= (s.scenario === 'collapse' ? 7 : 5),
      ),
  )
}

// War is less appealing with empty granaries, occupied borders or a target
// backed by a stronger ally. No hidden production or combat bonuses.
export function campaignScore(s: State, n: Nation, target: Nation, separation: number) {
  const towns = s.cities.filter((c) => c.owner === n)
  const strength = (owner: Nation) =>
    s.units.reduce((total, u) => total + (u.owner === owner ? u.hp : 0), 0)
  const army = strength(n)
  if (!army || s.stocks[n].barley < 20 || raidThreat(s, towns)) return -Infinity
  const opposition = defenders(s, n, target).reduce(
    (total, ally) => total + strength(ally),
    strength(target),
  )
  const margin = Math.min(2, (army - opposition) / 60)
  return policies[n].reach - separation + margin - (s.scenario === 'collapse' ? 3 : 0)
}

export function tradeScore(s: State, a: Nation, b: Nation, separation: number) {
  const demand = (n: Nation, supplier: Nation) => {
    const good = policies[supplier].export
    if (s.stocks[supplier][good] < 6) return -Infinity
    return (s.stocks[n][good] < 20 ? 5 : 0) + (n === 'elam' ? 6 : 0)
  }
  return demand(a, b) + demand(b, a) + separation / 3
}

// Subtract bonuses from tactical distance, so a vulnerable city, a useful
// counter or an invader close to home can trump simple proximity.
export function objectiveBonus(
  s: State,
  n: Nation,
  u: Unit,
  target: Unit | City,
  counter: Troop | undefined,
  towns: City[],
) {
  if ('kind' in target) {
    const threat = towns.some((c) => distance(s.map.tiles[c.tile], s.map.tiles[target.tile]) <= 3)
    const defense = threat ? policies[n].guard : 0
    const match = counter === target.kind ? (n === 'hatti' && u.kind === 'chariot' ? 3 : 1.5) : 0
    const emergency = target.owner === 'raider' && s.scenario === 'collapse' ? 5 : 0
    return defense + match + emergency + (target.hp <= 25 ? 1 : 0)
  }
  return (n === 'assyria' ? 1.5 : 0) + (target.hp <= 30 ? 2 : 0)
}

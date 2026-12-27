import { crisisOutcome } from './collapse'
import type { Law, Nation, Result, School, State, Tech } from '../types'
import { log } from '../types/hex'
import { laws, threshold, topics } from '../types/knowledge'
import { profiles } from './index'

// Ordered explicitly so tied winners do not depend on key order in an imported save.
const nations: Nation[] = ['babylon', 'assyria', 'hatti', 'egypt', 'elam']
const priorities: Record<Nation, { goals: Tech[]; law: Law }> = {
  babylon: { goals: ['epic', 'calendar', 'iron'], law: 'courts' },
  assyria: { goals: ['siege', 'epic', 'iron', 'calendar'], law: 'tariffs' },
  hatti: { goals: ['iron', 'calendar', 'epic'], law: 'granaries' },
  egypt: { goals: ['calendar', 'epic', 'iron'], law: 'granaries' },
  elam: { goals: ['writing', 'bronze', 'epic', 'iron', 'calendar'], law: 'courts' },
}

export function archives(s: State, n: Nation): number {
  return s.cities.filter((c) => c.owner === n && c.buildings.includes('archive')).length
}

export function science(s: State, n: Nation): number {
  const count = s.cities.filter((c) => c.owner === n).length
  if (!count) return 0
  const known = s.schools[n].known
  return (
    2 +
    count +
    s.cities.filter((c) => c.owner === n && c.district === 'library').length * 4 +
    archives(s, n) * (known.includes('writing') ? 4 : 2) +
    (known.includes('astronomy') ? 2 : 0)
  )
}

export function renown(s: State, n: Nation): number {
  let points = 0
  for (const city of s.cities) {
    if (city.owner !== n) continue
    points++
    if (city.district === 'library') points += 2
    if (city.buildings.includes('ziggurat')) points += 2
    if (city.buildings.includes('temple')) points += 2
    if (city.buildings.includes('archive')) points += 3
  }
  return points && s.schools[n].known.includes('epic') ? points + 4 : points
}

function path(school: School, goal: Tech | null): Tech[] {
  const route: Tech[] = []
  for (let id = goal; id && !school.known.includes(id); id = topics[id].requires) route.unshift(id)
  return route
}

export function current(s: State, n: Nation): Tech | null {
  const school = s.schools[n]
  return path(school, school.goal)[0] ?? null
}

// Only the unspent part of a turn transfers to the next step on the same path.
// New science bonuses start on the following turn. Assume today's city holdings.
export function turns(s: State, n: Nation, goal: Tech): number {
  const school = s.schools[n]
  let rate = science(s, n),
    duration = 0,
    carry = 0
  if (!rate) return 0
  for (const id of path(school, goal)) {
    const need = topics[id].cost - (school.progress[id] ?? 0)
    const rounds = Math.max(0, Math.ceil((need - carry) / rate))
    duration += rounds
    carry += rounds * rate - need
    if (id === 'writing') rate += 2 * archives(s, n)
    if (id === 'astronomy') rate += 2
  }
  return duration
}

function fail(msg: string): Result {
  return { ok: false, msg }
}
function report(s: State, msg: string): Result {
  log(s, msg)
  return { ok: true, msg }
}
function finished(s: State) {
  if (s.scenario === 'collapse') return !!crisisOutcome(s)
  return (
    Boolean(s.culturalWinner) ||
    !s.cities.some((c) => c.owner === s.player) ||
    s.cities.every((c) => c.owner === s.player)
  )
}

export function research(s: State, goal: Tech | null): Result {
  const school = s.schools[s.player]
  if (finished(s)) return fail('Sefer sona erdi.')
  if (goal !== null && !Object.hasOwn(topics, goal)) return fail('Bu araştırma bulunamadı.')
  if (goal !== null && school.known.includes(goal)) return fail('Bu araştırmayı tamamladınız.')
  if (school.goal === goal) return fail(goal ? 'Bu hedef zaten seçili.' : 'Etkin araştırma yok.')
  school.goal = goal
  if (!goal) return report(s, 'Araştırma durduruldu. Biriken bilgi korundu.')
  const first = current(s, s.player)!
  return report(
    s,
    'Araştırma hedefi · ' + topics[goal].name + (first !== goal ? ' · Önce ' + topics[first].name : ''),
  )
}

export function enact(s: State, law: Law | null): Result {
  const school = s.schools[s.player]
  if (finished(s)) return fail('Sefer sona erdi.')
  if (!school.known.includes('code')) return fail('Önce Yazılı hukuk araştırmasını tamamlayın.')
  if (law !== null && !Object.hasOwn(laws, law)) return fail('Bu yasa bulunamadı.')
  if (school.law === law) return fail(law ? 'Bu yasa zaten yürürlükte.' : 'Yürürlükte yasa yok.')
  const ready = school.lawTurn + 4
  if (school.lawTurn && s.turn < ready) return fail('Yasayı ' + ready + '. turda değiştirebilirsiniz.')
  const previous = school.law
  school.law = law
  school.lawTurn = s.turn
  return report(
    s,
    law ? laws[law].name + ' yürürlüğe girdi.' : laws[previous!].name + ' yürürlükten kaldırıldı.',
  )
}

function study(s: State, n: Nation, budget: number) {
  const school = s.schools[n]
  for (const id of path(school, school.goal)) {
    if (!budget) break
    const done = school.progress[id] ?? 0
    const need = topics[id].cost - done
    if (budget < need) {
      school.progress[id] = done + budget
      break
    }
    budget -= need
    delete school.progress[id]
    school.known.push(id)
    if (id === school.goal) school.goal = null
    if (n === s.player) {
      const next = current(s, n)
      log(s, topics[id].name + ' tamamlandı.' + (next ? ' Sırada ' + topics[next].name + ' var.' : ''))
    }
  }
}

// Resolve all five schools before comparing their scores. Military outcomes
// take precedence and a past cultural victory is never reassigned.
export function advance(s: State): void {
  if (finished(s)) return
  let winner: Nation | null = null
  for (const n of nations) {
    const rate = science(s, n)
    if (!rate) continue
    const school = s.schools[n]
    if (n !== s.player && !school.goal) {
      school.goal = priorities[n].goals.find((id) => !school.known.includes(id)) ?? null
    }
    school.prestige += renown(s, n)
    study(s, n, rate)
    if (n !== s.player && !school.lawTurn && school.known.includes('code')) {
      school.law = priorities[n].law
      school.lawTurn = s.turn
    }
    if (
      s.cultureVictory &&
      school.prestige >= threshold &&
      school.known.includes('epic') &&
      archives(s, n) >= 2 &&
      (!winner || school.prestige > s.schools[winner].prestige)
    )
      winner = n
  }
  if (winner) {
    s.culturalWinner = winner
    s.pending = null
    log(s, profiles[winner].name + ' ' + s.schools[winner].prestige + ' itibarla kültürel zafer kazandı.')
  }
}

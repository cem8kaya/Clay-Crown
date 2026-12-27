import type { City, Cost, District, Nation, Resource, Result, State, Stock } from '../types'
import { log, relation } from '../types/hex'
import { canAfford, pay } from './index'
import { crisisOutcome } from './collapse'

interface Plan {
  name: string
  duration: number
  cost: Cost
  benefit: string
  effect: string
}
export const districts: Record<District, Plan> = {
  gardens: {
    name: 'Teras bahçeleri',
    duration: 2,
    cost: { clay: 24, wood: 18, silver: 12 },
    benefit: '+7 arpa',
    effect: 'Her tur 7 arpa kazanır, topraktaki tuzu 3 puan azaltır.',
  },
  bazaar: {
    name: 'Büyük çarşı',
    duration: 3,
    cost: { clay: 28, wood: 16, barley: 25 },
    benefit: '+5 gümüş',
    effect: 'Her tur 2 arpa karşılığında 5 gümüş kazandırır.',
  },
  barracks: {
    name: 'İç kale',
    duration: 2,
    cost: { clay: 35, copper: 10, wood: 12 },
    benefit: '−6 kuşatma hasarı',
    effect: 'Sur korumasından sonra kuşatma hasarını 6 puan azaltır. Bakımı tur başına 1 gümüş tutar.',
  },
  library: {
    name: 'Kraliyet arşivi',
    duration: 4,
    cost: { clay: 30, wood: 24, silver: 22 },
    benefit: '+4 bilgi · +2 itibar',
    effect:
      'Her tur 4 bilgi ve 2 itibar kazandırır, 2 gümüş harcar. Kültürel zafer için ayrıca iki kil tablet arşivi gerekir.',
  },
}
export const districtIds = Object.keys(districts) as District[]

function ended(s: State) {
  return s.scenario === 'collapse'
    ? !!crisisOutcome(s)
    : !!s.culturalWinner ||
        !s.cities.some((c) => c.owner === s.player) ||
        s.cities.every((c) => c.owner === s.player)
}
function fail(msg: string): Result {
  return { ok: false, msg }
}
function start(s: State, c: City, kind: District) {
  const plan = districts[kind]
  pay(s.stocks[c.owner], plan.cost)
  c.project = { kind, remaining: plan.duration }
}
export function commission(s: State, c: City, kind: District): Result {
  if (ended(s) || !s.cities.includes(c) || c.owner !== s.player)
    return fail('Bu şehirde emir veremezsiniz.')
  if (!Object.hasOwn(districts, kind)) return fail('Böyle bir bölge yok.')
  if (c.district || c.project) return fail('Şehirde yalnız bir özel bölge kurulabilir.')
  const plan = districts[kind]
  if (!canAfford(s.stocks[s.player], plan.cost)) return fail('İnşaat için yeterli kaynak yok.')
  start(s, c, kind)
  const msg =
    c.name + ' · ' + plan.name + ' inşaatı başladı. ' + (s.turn + plan.duration) + '. turda tamamlanacak.'
  log(s, msg)
  return { ok: true, msg, sfx: 'build' }
}
export function refund(kind: District): Cost {
  return Object.fromEntries(Object.entries(districts[kind].cost).map(([k, v]) => [k, Math.floor(v / 2)]))
}
export function cancelProject(s: State, c: City): Result {
  if (ended(s) || !s.cities.includes(c) || c.owner !== s.player || !c.project)
    return fail('İptal edilebilir proje yok.')
  const kind = c.project.kind
  const returned = refund(kind)
  for (const key of Object.keys(returned) as Resource[]) s.stocks[s.player][key] += returned[key]!
  delete c.project
  const msg = c.name + ' · ' + districts[kind].name + ' inşaatı durduruldu. Kaynakların yarısı geri alındı.'
  log(s, msg)
  return { ok: true, msg }
}
export function districtYield(city: City, out: Stock) {
  if (city.district === 'gardens') out.barley += 7
  if (city.district === 'bazaar') {
    out.silver += 5
    out.barley -= 2
  }
  if (city.district === 'barracks') out.silver--
  if (city.district === 'library') out.silver -= 2
}
const preference: Record<Nation, District> = {
  babylon: 'library',
  assyria: 'barracks',
  hatti: 'barracks',
  egypt: 'gardens',
  elam: 'bazaar',
}
export function advanceProjects(s: State) {
  for (const city of s.cities) {
    if (!city.project || --city.project.remaining > 0) continue
    city.district = city.project.kind
    delete city.project
    if (city.owner === s.player) log(s, city.name + ' · ' + districts[city.district].name + ' tamamlandı.')
  }
  // An AI ruler keeps an emergency stock for recruitment and funds one site at a time.
  if (!s.aiDistricts || s.turn < 6 || ended(s)) return
  for (const [i, n] of (Object.keys(preference) as Nation[]).entries()) {
    if (n === s.player || (s.turn + i) % 4 !== 0) continue
    const towns = s.cities.filter((c) => c.owner === n)
    if (towns.some((c) => c.project)) continue
    const sites = towns.filter((c) => !c.district).sort((a, b) => a.hp - b.hp || b.pop - a.pop)
    if (!sites.length) continue
    const c = sites[0],
      stock = s.stocks[n]
    const threat = c.hp < 88 || s.cities.some((x) => relation(s, n, x.owner) === 'war')
    const kind = threat
      ? 'barracks'
      : stock.barley < 60 || c.salt >= 38
        ? 'gardens'
        : stock.silver < 30
          ? 'bazaar'
          : preference[n]
    const cost = districts[kind].cost
    if (
      canAfford(stock, cost) &&
      stock.wood >= (cost.wood ?? 0) + 9 &&
      stock.silver >= (cost.silver ?? 0) + 12
    )
      start(s, c, kind)
  }
}

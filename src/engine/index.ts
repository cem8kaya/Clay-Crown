import { advanceProjects, districtYield } from './districts'
import { emptySchools, hasTech } from '../types/knowledge'
import type {
  Building,
  City,
  Cost,
  Info,
  MapData,
  Nation,
  Profile,
  Resource,
  Rules,
  Result,
  Route,
  State,
  Stock,
  Tile,
} from '../types'
import { distance, key, log, relation, starts, tileId } from '../types/hex'

export const profiles: Record<Nation, Profile> = {
  babylon: {
    name: 'Babil',
    ruler: 'Hammurabi',
    color: '#1f5185',
    bonus: 'Her şehir +2 kültür ve +2 kil üretir.',
  },
  assyria: {
    name: 'Asur',
    ruler: 'Şamşi-Adad',
    color: '#892f25',
    bonus: 'Her şehir +1 bakır ve +1 kereste üretir.',
  },
  hatti: {
    name: 'Hitit',
    ruler: 'Hattuşili',
    color: '#ba5826',
    bonus: 'Her şehir +1 kalay ve +2 kereste üretir.',
  },
  egypt: {
    name: 'Mısır',
    ruler: 'Senusret',
    color: '#b78521',
    bonus: 'Her şehir +4 arpa ve +1 gümüş üretir.',
  },
  elam: {
    name: 'Elam',
    ruler: 'Şilhaha',
    color: '#116761',
    bonus: 'Her şehir +2 bakır ve +1 gümüş üretir.',
  },
}
export const resources: Record<Resource, string> = {
  barley: 'Arpa',
  clay: 'Kil',
  copper: 'Bakır',
  tin: 'Kalay',
  wood: 'Kereste',
  silver: 'Gümüş',
}
export const buildings: Record<Building, Info> = {
  canal: {
    name: 'Sulama Kanalı',
    desc: 'Açıkken +9 arpa, tur başına +6 tuz. Toprağı dinlendirmek için kapatın.',
    cost: { clay: 18, wood: 8, silver: 5 },
  },
  granary: {
    name: 'Tahıl Ambarı',
    desc: '+4 arpa. Nüfus sınırı 12’den 16’ya çıkar.',
    cost: { clay: 16, wood: 10 },
  },
  wall: {
    name: 'Kerpiç Sur',
    desc: 'Kuşatma sırasında şehrin aldığı hasarı azaltır.',
    cost: { clay: 32, wood: 12, silver: 8 },
  },
  foundry: {
    name: 'Tunç Dökümhanesi',
    desc: '+2 bakır ve +1 kalay üretir.',
    cost: { clay: 24, wood: 14, copper: 8, silver: 10 },
  },
  market: {
    name: 'Karum Pazarı',
    desc: '+3 gümüş ve şehre uğrayan her kervandan +2 gümüş.',
    cost: { clay: 22, wood: 10, silver: 14 },
  },
  temple: {
    name: 'Tapınak',
    desc: '+5 kültür, her tur +2 itibar.',
    cost: { clay: 22, wood: 10, silver: 16 },
  },
  archive: {
    name: 'Kil Tablet Arşivi',
    desc: '+7 kültür, her tur +2 bilgi ve +3 itibar.',
    cost: { clay: 30, wood: 10, silver: 14 },
  },
  ziggurat: {
    name: 'Ziggurat',
    desc: '+9 kültür, her tur +2 itibar.',
    cost: { clay: 48, wood: 16, silver: 26 },
  },
}

export function buildingDescription(s: State, n: Nation, b: Building): string {
  if (b === 'canal' && hasTech(s, n, 'drainage'))
    return 'Drenajla sulama açıkken +9 arpa ve tur başına +2 tuz.'
  if (b === 'foundry' && hasTech(s, n, 'bronze')) return 'Tunç metalürjisiyle +2 bakır ve +2 kalay.'
  if (b === 'archive' && hasTech(s, n, 'writing'))
    return 'Yazıcı okullarıyla +7 kültür, her tur +4 bilgi ve +3 itibar.'
  if (b === 'temple' && hasTech(s, n, 'epic')) return 'Destan geleneğiyle +8 kültür, her tur +2 itibar.'
  return buildings[b].desc
}

const nations = Object.keys(profiles) as Nation[]
const goods = Object.keys(resources) as Resource[]
function table(make: () => Stock): Record<Nation, Stock> {
  return Object.fromEntries(nations.map((n) => [n, make()])) as Record<Nation, Stock>
}
export function newGame(
  map: MapData,
  player: Nation,
  rules: Rules = { difficulty: 'normal', raidPeriod: 6 },
): State {
  const cities = starts.map(([name, owner, q, r], i): City => {
    const capital = i < nations.length
    return {
      id: 'c' + i,
      name,
      owner,
      capital,
      tile: tileId(q, r),
      pop: capital ? 8 : 4,
      hp: 100,
      loyalty: capital ? 100 : 85,
      salt: capital ? 12 : 6,
      irrigating: false,
      buildings: capital ? ['ziggurat'] : [],
    }
  })
  const stocks = table(() => ({ barley: 120, clay: 90, copper: 36, tin: 18, wood: 60, silver: 80 }))
  const multiplier = { easy: 1.5, normal: 1, hard: 0.75 }[rules.difficulty]
  for (const good of goods) stocks[player][good] = Math.round(stocks[player][good] * multiplier)
  const collapse = rules.scenario === 'collapse'
  const s: State = {
    scenario: rules.scenario ?? 'classic',
    aid: [null, null, null],
    aiDistricts: collapse || rules.strategy !== 'legacy',
    strategy: collapse ? 'rulers' : (rules.strategy ?? 'rulers'),
    cultureVictory: !collapse && (rules.cultureVictory ?? true),
    difficulty: rules.difficulty,
    raidPeriod: collapse ? 0 : rules.raidPeriod,
    map,
    player,
    cities,
    stocks,
    turn: 1,
    weather: 'clear',
    serial: 1,
    units: [],
    schools: emptySchools(),
    culturalWinner: null,
    treaties: [],
    truces: [],
    pending: null,
    stele: false,
    routes: [],
    log: [],
    relations: {},
  }
  if (collapse) {
    for (const school of Object.values(s.schools)) school.known.push('bronze', 'writing')
    log(s, 'MÖ 1200 · Deniz Kavimleri yaklaşıyor. Kilikya için ilk sevkiyatı 5. turdan önce yapın.')
  } else log(s, profiles[player].name + ' tahtına geçtiniz. Halkınız ilk buyruğunuzu bekliyor.')
  return s
}

export function canAfford(stock: Stock, cost: Cost): boolean {
  return goods.every((k) => stock[k] >= (cost[k] ?? 0))
}
export function pay(stock: Stock, cost: Cost): void {
  for (const k of goods) stock[k] -= cost[k] ?? 0
}
function fail(msg: string): Result {
  return { ok: false, msg }
}
function notice(s: State, msg: string, ...participants: Nation[]): Result {
  if (participants.includes(s.player)) log(s, msg)
  return { ok: true, msg }
}
export function build(s: State, c: City, b: Building): Result {
  if (!s.cities.includes(c)) return fail('Şehir bulunamadı.')
  if (c.buildings.includes(b)) return fail('Bu yapı zaten var.')
  const info = buildings[b],
    stock = s.stocks[c.owner]
  if (!canAfford(stock, info.cost)) return fail('İnşaat için yeterli kaynak yok.')
  pay(stock, info.cost)
  c.buildings.push(b)
  if (b === 'canal') c.irrigating = true
  return { ...notice(s, c.name + ' • ' + info.name + ' tamamlandı.', c.owner), sfx: 'build' }
}
export function toggleCanal(s: State, c: City): Result {
  if (!s.cities.includes(c) || !c.buildings.includes('canal')) return fail('Önce sulama kanalı inşa edin.')
  c.irrigating = !c.irrigating
  return notice(
    s,
    c.name + (c.irrigating ? ' • Tarlalar sulanıyor.' : ' • Sulama kesildi. Toprak dinleniyor.'),
    c.owner,
  )
}

// Local net production, before national army upkeep and international trade.
export function production(s: State, c: City): Stock {
  const t = s.map.tiles[c.tile],
    has = (b: Building) => c.buildings.includes(b)
  const out: Stock = {
    barley: 10 + (t.river || t.biome === 'plain' ? 3 : 0) + (c.irrigating ? 9 : 0),
    clay: 3 + Math.floor(c.pop / 4),
    copper: 1,
    tin: c.capital ? 1 : 0,
    wood: 2,
    silver: 1 + Math.floor(c.pop / 3),
  }
  for (const id of [t.id, ...t.neighbors]) {
    const k = s.map.tiles[id].resource
    if (k) out[k] += k === 'barley' || k === 'clay' ? 2 : 1
  }
  switch (c.owner) {
    case 'babylon':
      out.clay += 2
      break
    case 'assyria':
      out.wood++
      out.copper++
      break
    case 'hatti':
      out.wood += 2
      out.tin++
      break
    case 'egypt':
      out.barley += 4
      out.silver++
      break
    case 'elam':
      out.copper += 2
      out.silver++
      break
  }
  if (has('foundry')) {
    out.copper += 2
    out.tin += hasTech(s, c.owner, 'bronze') ? 2 : 1
  }
  if (has('market')) out.silver += 3
  const calendar = hasTech(s, c.owner, 'calendar')
  if (s.weather === 'rain') out.barley += 2
  if (s.weather === 'sand' && !calendar) out.barley -= 3
  out.barley = Math.round(out.barley * (1 - c.salt / 125)) + (has('granary') ? 4 : 0) - c.pop
  if (calendar) out.barley += 3
  const law = s.schools[c.owner].law
  if (law === 'granaries') out.barley += 4
  if (law === 'granaries' || law === 'courts') out.silver--
  if (law === 'tariffs') out.silver += 2
  districtYield(c, out)
  return out
}

const shipment = 3
function port(s: State, n: Nation): City | undefined {
  return s.cities.find((c) => c.owner === n && c.capital) ?? s.cities.find((c) => c.owner === n)
}
export function trade(s: State, a: Nation, b: Nation, give: Resource, get: Resource): Result {
  const from = port(s, a),
    to = port(s, b)
  if (a === b || !from || !to) return fail('İki farklı ülkeye ait şehirler gerekli.')
  if (relation(s, a, b) === 'war') return fail('Önce barış yapılmalı.')
  if (relation(s, a, b) === 'trade') return fail('Bu devletle Karum antlaşmanız zaten var.')
  if (give === get) return fail('Takas için farklı kaynaklar seçin.')
  if (s.stocks[a][give] < shipment || s.stocks[b][get] < shipment)
    return fail('Taraflardan birinin takas için yeterli stoğu yok.')
  s.relations[key(a, b)] = 'trade'
  s.routes.push({ a, b, give, get, from: from.id, to: to.id, active: true })
  return notice(s, from.name + ' ile ' + to.name + ' arasında Karum yolu açıldı.', a, b)
}
export function cancelTrade(s: State, a: Nation, b: Nation): Result {
  if (relation(s, a, b) !== 'trade') return fail('Bu devletle Karum antlaşması yok.')
  s.routes = s.routes.filter((r) => key(r.a, r.b) !== key(a, b))
  s.relations[key(a, b)] = 'peace'
  return notice(
    s,
    profiles[a].name + ' ile ' + profiles[b].name + ' arasındaki Karum antlaşması sona erdi.',
    a,
    b,
  )
}

// Use the same ledger for the HUD and settlement. A caravan carrying several
// goods either pays both sides in full or waits, with no partial debit.
export const armyRations = 2
function ledger(s: State) {
  const net = table(() => ({ barley: 0, clay: 0, copper: 0, tin: 0, wood: 0, silver: 0 }))
  for (const c of s.cities) {
    const out = production(s, c)
    for (const k of goods) net[c.owner][k] += out[k]
  }
  for (const u of s.units) if (u.owner !== 'raider') net[u.owner].barley -= armyRations
  const paid = new Set<Route>()
  for (const route of s.routes) {
    const { a, b, give, get } = route
    const from = port(s, a),
      to = port(s, b)
    if (!from || !to || relation(s, a, b) !== 'trade') continue
    if (s.stocks[a][give] + net[a][give] < shipment || s.stocks[b][get] + net[b][get] < shipment) continue
    net[a][give] -= shipment
    net[b][give] += shipment
    net[b][get] -= shipment
    net[a][get] += shipment
    net[a].silver += from.buildings.includes('market') ? 4 : 2
    net[b].silver += to.buildings.includes('market') ? 4 : 2
    paid.add(route)
  }
  // Settle dynastic income, then take only spendable silver as tribute.
  // The HUD and actual settlement share this exact calculation.
  for (const t of s.treaties) {
    if (t.kind !== 'marriage') continue
    net[t.a].silver += 2
    net[t.b].silver += 2
  }
  for (const t of s.treaties) {
    if (t.kind !== 'vassal') continue
    const amount = Math.min(4, Math.max(0, s.stocks[t.b].silver + net[t.b].silver))
    net[t.b].silver -= amount
    net[t.a].silver += amount
  }
  return { net, paid }
}
export function income(s: State, n: Nation): Stock {
  return ledger(s).net[n]
}

function culture(s: State, c: City) {
  return (
    3 +
    Math.floor(c.pop / 2) +
    (c.owner === 'babylon' ? 2 : 0) +
    (c.buildings.includes('ziggurat') ? 9 : 0) +
    (c.buildings.includes('temple') ? (hasTech(s, c.owner, 'epic') ? 8 : 5) : 0) +
    (c.buildings.includes('archive') ? 7 : 0)
  )
}
export function influence(s: State, t: Tile): Partial<Record<Nation, number>> {
  const scores: Partial<Record<Nation, number>> = {}
  for (const c of s.cities) {
    const d = distance(t, s.map.tiles[c.tile]),
      strength = culture(s, c) - 2 * d
    if (d <= 8 && strength > 0) scores[c.owner] = (scores[c.owner] ?? 0) + strength
  }
  return scores
}
function shiftLoyalty(s: State) {
  // Compute every city's pressure before transferring ownership.
  const changes: Array<[City, Nation]> = []
  for (const c of s.cities) {
    const score = influence(s, s.map.tiles[c.tile])
    const leader = nations.reduce((l, n) => ((score[n] ?? 0) > (score[l] ?? 0) ? n : l), c.owner)
    const pressure = (score[leader] ?? 0) - (score[c.owner] ?? 0)
    const law = s.schools[c.owner].law
    const decree =
      (s.stele && c.owner === s.player ? 2 : 0) + (law === 'courts' ? 3 : law === 'tariffs' ? -2 : 0)
    const guarded = s.units.some((u) => u.tile === c.tile && u.owner === c.owner)
    if (pressure > 0) {
      const loss = Math.min(15, pressure + 3)
      const change = decree - (guarded ? Math.ceil(loss / 2) : loss)
      c.loyalty = Math.min(100, Math.max(guarded ? 1 : 0, c.loyalty + change))
      if (c.loyalty === 0) changes.push([c, leader])
      else if (c.owner === s.player && c.loyalty <= 50 && c.loyalty - change > 50)
        log(s, c.name + ' halkı ' + profiles[leader].name + ' kültürünün etkisi altında.')
    } else {
      c.loyalty = Math.min(100, c.loyalty + 3 + decree)
    }
  }
  for (const [c, leader] of changes) {
    c.owner = leader
    c.loyalty = 65
    log(s, c.name + ' halkı kültürel bağları nedeniyle ' + profiles[leader].name + ' yönetimine katıldı.')
  }
}

export function economy(s: State): void {
  const { net, paid } = ledger(s)
  const starving = new Set<Nation>()
  for (const n of nations) {
    if (s.stocks[n].barley + net[n].barley < 0) {
      starving.add(n)
      if (n === s.player) log(s, 'Ambarlar boşaldı. Halk açlık çekiyor.')
    }
    for (const k of goods) s.stocks[n][k] = Math.max(0, s.stocks[n][k] + net[n][k])
  }
  for (const c of s.cities) {
    const oldSalt = c.salt
    const irrigationSalt = hasTech(s, c.owner, 'drainage') ? 2 : 6
    const saltChange =
      (c.irrigating ? irrigationSalt : -8) + (s.weather === 'rain' ? -4 : s.weather === 'sand' ? 2 : 0)
    c.salt = Math.max(0, Math.min(100, c.salt + saltChange - (c.district === 'gardens' ? 3 : 0)))
    if (c.owner === s.player && oldSalt < 50 && c.salt >= 50)
      log(s, c.name + ' tarlaları tuzlanıyor. Kanalı kapatarak toprağı dinlendirin.')
    if (starving.has(c.owner)) {
      c.pop = Math.max(1, c.pop - 1)
      c.loyalty = Math.max(1, c.loyalty - 8)
    } else if (
      s.turn % 4 === 0 &&
      s.stocks[c.owner].barley >= 20 &&
      c.pop < (c.buildings.includes('granary') ? 16 : 12)
    ) {
      c.pop++
      if (c.owner === s.player) log(s, c.name + ' nüfusu ' + c.pop + ' oldu.')
    }
  }
  shiftLoyalty(s)
  advanceProjects(s)
  for (const route of [...s.routes]) {
    const { a, b } = route,
      from = port(s, a),
      to = port(s, b)
    if (!from || !to) {
      cancelTrade(s, a, b)
      continue
    }
    route.from = from.id
    route.to = to.id
    const active = paid.has(route)
    if (route.active !== active)
      notice(
        s,
        from.name + ' – ' + to.name + (active ? ' kervanı yeniden yola çıktı.' : ' kervanı stok bekliyor.'),
        a,
        b,
      )
    route.active = active
  }
}

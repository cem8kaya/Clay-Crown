import type { Nation, Offer, Proposal, Result, State, TreatyKind } from '../types'
import { key, log, relation } from '../types/hex'
import { profiles } from '../engine'

const terms = {
  alliance: {
    label: 'Savunma ittifakı',
    terms:
      '12 gümüş ödeyin. Taraflardan biri saldırıya uğrarsa diğeri savaşa katılır. Saldırgana verilmiş bir saldırmazlık sözü varsa bu söz önceliklidir.',
    cost: 12,
  },
  marriage: {
    label: 'Hanedan evliliği',
    terms:
      'Düğün için 20 gümüş ödeyin. İki ülke de tur başına 2 gümüş kazanır. Hanedanlar birbirine savaş açamaz.',
    cost: 20,
  },
  vassal: {
    label: 'Vasallık',
    terms:
      'Savaş sona erer. Vasalınız her tur size hazinesinden en fazla 4 gümüş öder. İki devlet birbirini saldırılara karşı korur.',
    cost: 0,
  },
  tribute: {
    label: 'Haraç',
    terms: 'Tek seferde 20 gümüş alın. Savaş sona erer ve altı tur süren bir mütareke başlar.',
    cost: 0,
  },
}
const alive = (s: State, n: Nation) => s.cities.some((c) => c.owner === n)
const army = (s: State, n: Nation) => s.units.reduce((sum, u) => sum + (u.owner === n ? u.hp : 0), 0)
const involves = (t: { a: Nation; b: Nation }, n: Nation) => t.a === n || t.b === n

// Diplomatic ties are independent of the Karum. They are symmetric for
// non-aggression, including when the aggressor is a third party's ally.
export function warBlock(s: State, a: Nation, b: Nation): string {
  if (a === b || !alive(s, a) || !alive(s, b)) return 'İki faal devlet gerekli.'
  const pair = key(a, b)
  const truce = s.truces.find((t) => key(t.a, t.b) === pair && t.until > s.turn)
  if (truce) return 'Mütareke ' + truce.until + '. turun başında sona erecek.'
  const t = s.treaties.find((t) => key(t.a, t.b) === pair)
  return t ? terms[t.kind].label + ' yürürlükte. Önce antlaşmayı feshedin.' : ''
}

// Only direct defensive commitments are called. Never recursively invoke
// diplomacy here: a defender is not an aggressor against a fourth country.
export function defenders(s: State, attacker: Nation, target: Nation): Nation[] {
  const allies: Nation[] = []
  for (const t of s.treaties) {
    if (t.kind === 'marriage' || !involves(t, target)) continue
    const ally = t.a === target ? t.b : t.a
    if (!warBlock(s, attacker, ally) && relation(s, attacker, ally) !== 'war') allies.push(ally)
  }
  return allies
}

function condition(s: State, a: Nation, b: Nation, kind: Proposal): string {
  const blocked = warBlock(s, a, b)
  if (blocked) return blocked
  const status = relation(s, a, b)
  if (kind === 'alliance' || kind === 'marriage') {
    if (status === 'war') return 'Önce barış yapın.'
    if (kind === 'marriage') {
      if (s.treaties.some((t) => t.kind === 'marriage' && (involves(t, a) || involves(t, b))))
        return 'Her hanedan yalnız bir evlilik bağı kurabilir.'
      if (status !== 'trade') return 'Önce Karum kurun.'
    }
    if (s.stocks[a].silver < terms[kind].cost) return 'Hazinenizde yeterli gümüş yok.'
    return ''
  }
  if (status !== 'war') return 'Yalnız savaş sırasında talep edilebilir.'
  if (kind === 'vassal' && s.treaties.some((t) => t.kind === 'vassal' && (t.b === a || involves(t, b))))
    return 'Vasallar başka bir devleti kendilerine bağlayamaz veya iki hükümdara hizmet edemez.'
  const own = army(s, a),
    enemy = army(s, b)
  if (own <= enemy) return 'Ordunuzun toplam can puanı rakibinkini aşmalı (' + own + ' / ' + enemy + ').'
  if (!s.cities.some((c) => c.owner === b && c.hp < 100))
    return 'En az bir düşman şehrinin dayanıklılığı 100’ün altında olmalı.'
  if (kind === 'tribute' && s.stocks[b].silver < 20) return 'Karşı tarafın hazinesinde 20 gümüş yok.'
  return ''
}

export function offer(s: State, a: Nation, b: Nation, kind: Proposal): Offer {
  const { label, terms: description } = terms[kind]
  return { label, terms: description, disabled: condition(s, a, b, kind) || undefined }
}

export function sign(s: State, a: Nation, b: Nation, kind: Proposal): Result {
  const reason = condition(s, a, b, kind)
  if (reason) return { ok: false, msg: reason }
  const left = profiles[a].name,
    right = profiles[b].name
  s.stocks[a].silver -= terms[kind].cost
  if (kind === 'tribute' || kind === 'vassal') s.relations[key(a, b)] = 'peace'
  let msg: string
  if (kind === 'tribute') {
    s.stocks[b].silver -= 20
    s.stocks[a].silver += 20
    s.truces.push({ a, b, until: s.turn + 6 })
    msg = right + ', ' + left + ' hazinesine 20 gümüş haraç ödedi. Altı turluk mütareke başladı.'
  } else {
    s.treaties.push({ kind, a, b, turn: s.turn })
    msg =
      kind === 'vassal'
        ? right + ', ' + left + ' egemenliğini kabul etti. Savaş sona erdi.'
        : left +
          ' ve ' +
          right +
          ' arasında ' +
          (kind === 'alliance' ? 'savunma ittifakı kuruldu.' : 'hanedan evliliği gerçekleşti.')
  }
  log(s, msg)
  return { ok: true, msg }
}

export function revoke(s: State, a: Nation, b: Nation, kind: TreatyKind): Result {
  const i = s.treaties.findIndex((t) => t.kind === kind && key(t.a, t.b) === key(a, b))
  if (i < 0) return { ok: false, msg: 'Bu antlaşma yürürlükte değil.' }
  s.treaties.splice(i, 1)
  const msg =
    profiles[a].name +
    ' ve ' +
    profiles[b].name +
    ' arasındaki ' +
    terms[kind].label.toLocaleLowerCase('tr') +
    ' sona erdi.'
  log(s, msg)
  return { ok: true, msg }
}

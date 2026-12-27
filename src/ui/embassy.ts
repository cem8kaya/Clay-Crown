import { portrait } from './art'
import { rulerName } from '../engine/collapse'
import type { Nation, Proposal, Resource, Result, Route, State, Treaty, UIActions } from '../types'
import { key, relation } from '../types/hex'
import { cancelTrade, profiles, resources, trade } from '../engine'
import { diplomacy, doctrines } from '../simulation'
import { defenders, offer, revoke, sign, warBlock } from '../simulation/treaties'
import { gem, icon, seal, type Icon } from './icons'
import './embassy.css'

type Subject = Proposal | 'trade' | 'war' | 'peace'
interface Article {
  subject: Subject
  label: string
  terms: string
  disabled?: string
  signed?: string
  action: () => Result
}
const pictograms: Record<Subject, Icon> = {
  alliance: 'ShieldCheck',
  marriage: 'Heart',
  trade: 'Route',
  tribute: 'Coins',
  vassal: 'Crown',
  war: 'Swords',
  peace: 'Handshake',
}
const nations = Object.keys(profiles) as Nation[]
const goods = Object.keys(resources) as Resource[]
const crest = (n: Nation) => `<span class="mp-crest" style="--realm:${profiles[n].color}">${seal(n)}</span>`
const badge = (glyph: Icon, text: string) => `<span class="mp-pill">${icon(glyph, 16)} ${text}</span>`

// Symbolic tablet heading. DUB (tablet) and LUGAL (king) frame the
// topic sign. The agreement itself is always presented in Turkish.
const signs: Record<Subject, [string, string]> = {
  alliance: ['𒆳', 'KUR · ülke'],
  marriage: ['𒂍', 'É · ev'],
  trade: ['𒆜', 'KASKAL · yolculuk'],
  tribute: ['𒆬𒌓', 'KÙ.BABBAR · gümüş'],
  vassal: ['𒂗', 'EN · bey'],
  war: ['𒀉', 'Á · güç'],
  peace: ['𒌷', 'URU · şehir'],
}

function inscription(subject: Subject) {
  const [sign, reading] = signs[subject]
  const gloss = 'Çivi yazısı · DUB (tablet) · LUGAL (kral) · ' + reading
  return `<div role="img" class="env-inscription" title="${gloss}" aria-label="${gloss}"><span>𒁾</span><span>𒈗</span><span>${sign}</span><span>𒈗</span><span>𒁾</span></div>`
}

function obligations(t: Treaty) {
  switch (t.kind) {
    case 'marriage':
      return 'İki hanedan da her tur 2 gümüş kazanır. Evlilik sürdükçe birbirlerine savaş açamazlar.'
    case 'alliance':
      return 'Taraflardan biri saldırıya uğrarsa diğeri yardıma gelir. Saldırganla imzalanmış antlaşmalar ve mütarekeler önceliklidir.'
    case 'vassal':
      return `${profiles[t.b].name}, ${profiles[t.a].name} hazinesine gücü yettiğince her tur 4 gümüş öder. İki devlet birbirini savunur.`
  }
}

function exchange(s: State, rival: Nation, route?: Route) {
  const field = (id: 'give' | 'get', source: Nation, selected: Resource) => `<label>
    ${id === 'give' ? 'Gönderilen' : 'Alınan'} · 3 / tur
    <span class="mp-select"><span>${gem(selected)}</span>
      <select id="mp-${id}" ${route ? 'disabled' : ''}>
        ${goods.map((g) => `<option value="${g}" ${g === selected ? 'selected' : ''}>${resources[g]} (${s.stocks[source][g]})</option>`).join('')}
      </select></span>
    </label>`
  return `<div class="mp-fields">
    ${field('give', s.player, route ? (route.a === s.player ? route.give : route.get) : 'clay')}
    ${icon('Route', 20)}
    ${field('get', rival, route ? (route.a === s.player ? route.get : route.give) : 'tin')}
  </div>`
}

export function showEmbassy(root: HTMLElement, s: State, actions: UIActions, target?: Nation) {
  const me = s.player
  const rivals = nations.filter((n) => n !== me)
  const cities = (n: Nation) => s.cities.filter((c) => c.owner === n)
  const armies = (n: Nation) => s.units.filter((u) => u.owner === n)
  const partner = (n: Nation) => (t: { a: Nation; b: Nation }) => key(t.a, t.b) === key(me, n)
  const status = (n: Nation) => {
    if (!cities(n).length) return 'Yıkıldı'
    const pact = s.treaties.find(partner(n))
    if (pact)
      return { marriage: 'Evlilik', alliance: 'Müttefik', vassal: pact.b === n ? 'Vasal' : 'Hami' }[
        pact.kind
      ]
    if (s.truces.some(partner(n))) return 'Mütareke'
    return { trade: 'Karum', peace: 'Barış', war: 'Savaş' }[relation(s, me, n)]
  }
  const treasury = s.stocks[me].silver
  const field = (id: string) => root.querySelector<HTMLSelectElement>('#mp-' + id)!
  root.setAttribute('aria-label', 'Diplomasi ve ticaret')

  function render(n: Nation, selected?: Subject, ending = false) {
    const rival = profiles[n]
    const atWar = relation(s, me, n) === 'war'
    const match = partner(n)
    const pact = s.treaties.find(match),
      route = s.routes.find(match),
      truce = s.truces.find(match)
    const terms = (subject: Proposal): Article => {
      const proposal = offer(s, me, n, subject)
      if (pact?.kind === subject)
        return {
          subject,
          label: proposal.label,
          terms: obligations(pact),
          signed: `${pact.turn}. turda mühürlendi`,
          action: () => revoke(s, me, n, pact.kind),
        }
      if (truce && subject === 'tribute')
        return {
          subject,
          label: 'Mütareke',
          terms: `Haraç ödendi. ${truce.until}. turun başına kadar iki taraf da silah bırakacak.`,
          disabled: 'Mütareke süresi dolmadan bozulamaz.',
          action: () => ({ ok: false, msg: 'Mütareke sürüyor.' }),
        }
      return { subject, ...proposal, action: () => sign(s, me, n, subject) }
    }
    const allies = defenders(s, me, n).map((a) => profiles[a].name)
    const declaration: Article = atWar
      ? {
          subject: 'peace',
          label: 'Barış teklifi',
          terms: `${rival.name} ile savaşı sona erdirin. Sınırlar değişmez. Kervanlar yeniden yola çıkabilir ve yeni antlaşmalar imzalanabilir.`,
          action: () => diplomacy(s, me, n, 'peace'),
        }
      : {
          subject: 'war',
          label: 'Savaş ilanı',
          disabled: warBlock(s, me, n),
          terms: `${rival.name} ile savaşa gireceksiniz. ${route ? 'Karum yolunuz kapanacak. ' : ''}${allies.length ? 'Savunmaya katılacak devletler · ' + allies.join(', ') : 'İki ordu artık karşı tarafın şehirlerine ve birliklerine saldırabilir.'}`,
          action: () => diplomacy(s, me, n, 'war'),
        }
    const karum: Article = {
      subject: 'trade',
      label: 'Karum ticareti',
      terms:
        'Her seferde iki taraf da 2 gümüş kazanır. Ticaret şehrinde pazar varsa o taraf 4 gümüş kazanır.',
      disabled: atWar ? 'Karum kurmak için önce barış yapın.' : '',
      signed: route ? (route.active ? 'Kervan yolda' : 'Kervan stok bekliyor') : '',
      action: () =>
        route
          ? cancelTrade(s, me, n)
          : trade(s, me, n, field('give').value as Resource, field('get').value as Resource),
    }
    const options = [
      terms('alliance'),
      terms('marriage'),
      karum,
      terms('tribute'),
      terms('vassal'),
      declaration,
    ]
    const active =
      selected ?? pact?.kind ?? (atWar ? 'peace' : truce ? 'tribute' : route ? 'trade' : 'alliance')
    const current = options.find((item) => item.subject === active)!
    const names = `${profiles[me].name} ve ${rival.name}`
    const heading = ending ? 'Antlaşmanın feshi' : current.label
    const caption = ending
      ? 'Fesih kararı'
      : current.signed ||
        (active === 'war'
          ? 'Sefer buyruğu'
          : truce && active === 'tribute'
            ? 'Yürürlükte'
            : 'Antlaşma taslağı')
    const details = ending
      ? `${names} arasındaki “${current.label}” antlaşması sona erecek. Bu kararı onaylıyor musunuz?`
      : current.terms
    const submit = ending
      ? 'Feshi onayla'
      : current.signed
        ? 'Antlaşmayı feshet'
        : active === 'war'
          ? 'Savaş ilan et'
          : active === 'peace'
            ? 'Barış yap'
            : active === 'trade'
              ? 'Karum kur'
              : 'Tableti mühürle'
    const danger = ending || active === 'war'
    const tablet = `<article class="env-tablet">
      <div class="env-stamps">${crest(me)}<div>${inscription(active)}<span>${names}</span></div>${crest(n)}</div>
      <div class="env-body" aria-live="polite">
        <small>${caption}</small><h3>${heading}</h3>
        <p>${details}</p>
        ${active === 'trade' && !ending && !atWar ? exchange(s, n, route) : ''}
      </div>
      ${
        current.disabled
          ? `<div class="env-rule">${icon('Info', 18)}<span>${current.disabled}</span></div>`
          : `<div class="mp-actions">
          ${danger ? `<button class="mp-btn mp-flat" data-abort>Vazgeç</button>` : ''}
          <button data-seal class="mp-btn ${danger ? 'mp-danger' : current.signed ? 'mp-flat' : ''}">${icon(ending || current.signed ? 'X' : danger ? 'Swords' : 'Check', 18)}${submit}</button>
        </div>`
      }
    </article>`
    const offset = root.querySelector('.mp-diplomacy .mp-body')?.scrollTop ?? 0
    root.innerHTML = `<section class="mp-panel mp-diplomacy">
      <header class="mp-head"><div class="mp-mark">${icon('Scale', 27)}</div>
        <div><small>${profiles[me].name} · ${s.turn}. tur</small><h2>Diplomasi ve ticaret</h2></div>
        <div class="env-funds" title="Hazineniz">${gem('silver')} ${treasury} gümüş</div>
        <button class="mp-close" aria-label="Kapat">${icon('X', 19)}</button>
      </header>
      <div class="mp-body">
        <nav class="mp-rivals" aria-label="Devletler">${rivals
          .map(
            (v) => `<button data-realm="${v}" aria-pressed="${n === v}">
          ${portrait(s.scenario, v)}<span>${profiles[v].name}<small>${status(v)}</small></span>
        </button>`,
          )
          .join('')}</nav>
        <div class="mp-contact"><h3>${rulerName(s.scenario, n, rival.ruler)} · ${rival.name}</h3>${badge('Castle', cities(n).length + ' şehir')} ${badge('Swords', armies(n).length + ' birlik')}</div>
 ${s.strategy === 'rulers' && cities(n).length ? `<div class="env-doctrine"><b>${doctrines[n].title}</b> · ${doctrines[n].summary}</div>` : ''}
        ${
          cities(n).length
            ? `<div class="env-desk">
          <nav class="env-options" aria-label="Diplomasi seçenekleri">
            ${options
              .map(
                (o) => `<button data-embassy="${o.subject}" aria-pressed="${o === current}">
              ${icon(pictograms[o.subject], 20)}<span>${o.label}</span>
              ${o.signed ? `<span class="env-signed" aria-label="Yürürlükte">${icon('Check', 17)}</span>` : icon(o.disabled ? 'Hourglass' : 'ChevronRight', 16)}
            </button>`,
              )
              .join('')}
          </nav>
          ${tablet}
        </div>`
            : '<p>Bu devlet tüm şehirlerini yitirdi.</p>'
        }
      </div>
    </section>`
    root.querySelector<HTMLButtonElement>('.mp-close')!.onclick = () => actions.close()
    root.querySelectorAll<HTMLButtonElement>('[data-realm]').forEach((btn) => {
      btn.onclick = () => render(btn.dataset.realm as Nation)
    })
    root.querySelectorAll<HTMLButtonElement>('[data-embassy]').forEach((btn) => {
      btn.onclick = () => render(n, btn.dataset.embassy as Subject)
    })
    const cancel = root.querySelector<HTMLButtonElement>('[data-abort]')
    if (cancel) cancel.onclick = () => render(n, ending ? active : undefined)
    const confirm = root.querySelector<HTMLButtonElement>('[data-seal]')
    if (confirm)
      confirm.onclick = () => {
        if (current.signed && !ending) render(n, active, true)
        else actions.dispatch(current.action)
      }
    root.querySelectorAll<HTMLSelectElement>('.mp-fields select').forEach((el) => {
      el.onchange = () => {
        el.previousElementSibling!.innerHTML = gem(el.value as Resource)
        const other = field(el.id === 'mp-give' ? 'get' : 'give')
        if (other.value === el.value) {
          other.value = goods.find((g) => g !== el.value)!
          other.previousElementSibling!.innerHTML = gem(other.value as Resource)
        }
      }
    })
    if (root.matches('dialog[open]')) {
      const focus = ending
        ? '[data-abort]'
        : selected
          ? '[data-embassy][aria-pressed="true"]'
          : '[data-realm][aria-pressed="true"]'
      root.querySelector('.mp-body')!.scrollTop = offset
      root.querySelector<HTMLButtonElement>(focus)?.focus({ preventScroll: true })
    }
  }
  render(target && target !== me ? target : (rivals.find((v) => cities(v).length) ?? rivals[0]))
}

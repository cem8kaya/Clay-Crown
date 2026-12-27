import type { City, Cost, District, Resource, State, UIActions } from '../types'
import { armyRations, profiles, resources, canAfford, production, income } from '../engine'
import { commission, cancelProject, refund, districts, districtIds } from '../engine/districts'
import { rulerName } from '../engine/collapse'
import { completed } from '../session/archive'
import { icon, gem } from './icons'
import { portrait, scene } from './art'
import './palace.css'

const goods = Object.keys(resources) as Resource[]
const signed = (x: number) => (x > 0 ? '+' + x : x === 0 ? '–' : String(x))
function status(c: City) {
  if (c.hp < 60) return 'Kuşatma tehlikesi'
  if (c.loyalty <= 50) return 'Sadakat düşük'
  if (c.salt >= 50) return 'Toprak tuzlanıyor'
  return ''
}
export function showPalace(root: HTMLElement, s: State, selected: string | undefined, actions: UIActions) {
  const me = s.player,
    nation = profiles[me],
    cash = s.stocks[me],
    balance = income(s, me)
  const cities = s.cities.filter((c) => c.owner === me)
  const units = s.units.filter((u) => u.owner === me).length
  const ruler = rulerName(s.scenario, me, nation.ruler)
  const ended = !!completed(s)
  let active = cities.find((c) => c.id === selected) ?? cities[0],
    choice: District = 'gardens',
    confirm = false
  const heading = nation.name + ' Sarayı'
  root.setAttribute('aria-label', heading)
  root.innerHTML = `<section class="court court-${me}">
 <header>${portrait(s.scenario, me)}<div><small>${icon('Crown', 15)} ${ruler} · ${s.turn}. tur</small>
 <h2>${heading}</h2></div>
 <div class="court-summary"><span>${icon('Landmark', 17)} ${cities.length} şehir</span>
 <span>${icon('Users', 17)} ${cities.reduce((n, c) => n + c.pop, 0)} nüfus</span>
 <span>${gem('silver')} ${cash.silver} gümüş</span></div>
 <button class="mp-close" aria-label="Kapat">${icon('X', 18)}</button>
 </header><nav><button data-towns>${icon('Castle', 18)} Şehirler</button><button data-ledger>${icon('Coins', 18)} Hazine</button></nav>
 <div class="court-body"></div></section>`
  const body = root.querySelector<HTMLElement>('.court-body')!
  const towns = root.querySelector<HTMLButtonElement>('[data-towns]')!,
    treasury = root.querySelector<HTMLButtonElement>('[data-ledger]')!
  root.querySelector<HTMLButtonElement>('.mp-close')!.onclick = actions.close
  const on = (selector: string, fn: (b: HTMLButtonElement) => void) => {
    body.querySelectorAll<HTMLButtonElement>(selector).forEach((b) => (b.onclick = () => fn(b)))
  }
  function tab(ledger: boolean) {
    towns.setAttribute('aria-pressed', String(!ledger))
    treasury.setAttribute('aria-pressed', String(ledger))
    confirm = false
    body.scrollTop = 0
  }
  function price(cost: Cost, credit = false) {
    return goods
      .filter((k) => cost[k])
      .map(
        (k) =>
          `<span title="${resources[k]}" class="${!credit && cash[k] < cost[k]! ? 'debt' : ''}">${gem(k)} ${credit ? '+' + cost[k] : cost[k] + ' / ' + cash[k]}</span>`,
      )
      .join('')
  }
  function site(c: City) {
    const kind = c.project?.kind ?? c.district
    if (kind) {
      const plan = districts[kind],
        project = c.project
      return `<article class="court-work">${scene(kind)}
   <div><small>${project ? 'İNŞAAT SÜRÜYOR' : 'TAMAMLANDI'}</small>
   <h3>${plan.name}</h3><p>${plan.effect}</p>
   ${
     project
       ? `<progress max="${plan.duration}" value="${plan.duration - project.remaining}"></progress>
   <b>${project.remaining} tur kaldı · ${s.turn + project.remaining}. turda bitecek</b>`
       : `<b>${icon('Check', 17)} Şehrin kalıcı uzmanlığı</b>`
   }</div></article>
   ${
     project && !ended
       ? `<div class="court-order"><div><small>${confirm ? 'İptalde yalnızca bu miktarlar iade edilir' : 'İptal halinde iade'}</small>
   <div class="court-price">${price(refund(kind), true)}</div></div>
   ${confirm ? '<button class="mp-btn mp-flat" data-keep>Vazgeç</button>' : ''}
   <button class="mp-btn ${confirm ? 'mp-danger' : 'mp-flat'}" data-cancel>${confirm ? 'İptali onayla' : 'İnşaatı iptal et'}</button></div>`
       : ''
   }`
    }
    const plan = districts[choice],
      enough = canAfford(cash, plan.cost)
    return `<div class="court-caption"><h4>Özel bölge</h4><span>Her şehirde tek bölge kurulur. Bitince kalıcıdır.</span></div>
  <div class="court-options">${districtIds
    .map(
      (k) => `<button data-site="${k}" aria-pressed="${choice === k}">
    ${scene(k)}<span>${districts[k].name}</span><small>${districts[k].benefit}</small>
    ${choice === k ? icon('Check', 19) : ''}</button>`,
    )
    .join('')}</div>
  <div class="court-effect"><b>${icon('Hourglass', 16)} ${plan.duration} tur</b><span>${plan.effect}</span></div>
  <div class="court-order"><div><small>Maliyet / Mevcut</small><div class="court-price">${price(plan.cost)}</div></div>
  <button data-build-site class="mp-btn" ${!enough || ended ? 'disabled' : ''}>${icon('Hammer', 17)} ${ended ? 'Sefer sona erdi' : enough ? 'İnşaata başla' : 'Kaynak yetersiz'}</button></div>`
  }
  function drawSite(focus = false) {
    if (!active) return
    body.querySelector('.court-site')!.innerHTML = site(active)
    on('[data-site]', (b) => {
      choice = b.dataset.site as District
      drawSite(true)
    })
    on('[data-build-site]', () => actions.dispatch(() => commission(s, active, choice)))
    on('[data-cancel]', () => {
      if (confirm) actions.dispatch(() => cancelProject(s, active))
      else {
        confirm = true
        drawSite()
      }
    })
    on('[data-keep]', () => {
      confirm = false
      drawSite()
    })
    if (focus)
      body
        .querySelector<HTMLButtonElement>('[data-site][aria-pressed=true]')
        ?.focus({ preventScroll: true })
  }
  function cityLinks() {
    on('[data-town]', (b) => {
      active = cities.find((c) => c.id === b.dataset.town)!
      cityTab()
      const el = body.querySelector<HTMLButtonElement>('[aria-current=true]')!
      el.focus({ preventScroll: true })
      el.scrollIntoView({ block: 'nearest', inline: 'nearest' })
    })
  }
  const hunger = cash.barley + balance.barley < 0
  function cityTab() {
    tab(false)
    const c = active
    if (!c) {
      body.innerHTML = '<div class="court-empty">Yönetiminizde şehir kalmadı.</div>'
      return
    }
    const out = production(s, c)
    const warning = hunger ? 'Arpa tükeniyor. Orduyu ve ambarları kontrol edin.' : status(c)
    body.innerHTML = `<div class="court-layout"><aside>${cities
      .map((x) => {
        const k = x.district ?? x.project?.kind
        return `<button data-town="${x.id}" aria-current="${c === x}">
   <b>${icon(x.capital ? 'Crown' : 'Castle', 16)} ${x.name} ${status(x) ? icon('CircleAlert', 16) : ''}</b>
   <span>${x.pop} nüfus · ${x.hp} savunma</span>
   <small>${k ? districts[k].name + (x.project ? ' · ' + x.project.remaining + ' tur' : '') : 'Bölge kurulabilir'}</small></button>`
      })
      .join('')}</aside><section class="court-detail">
  <div class="court-town"><h3>${c.name}</h3>
   <div><span>${gem('loyalty')} %${c.loyalty} sadakat</span><span>${gem('salt')} %${c.salt} tuz</span></div>
   <button data-center>${icon('MapPin', 16)} Haritada göster</button></div>
  ${warning ? `<div class="court-alert">${icon('CircleAlert', 17)} ${warning}</div>` : ''}
  <div class="court-yield"><small>Tur başına</small>${goods.map((k) => `<span title="${resources[k]}" class="${out[k] < 0 ? 'debt' : ''}">${gem(k)} ${signed(out[k])}</span>`).join('')}</div>
  <div class="court-site"></div></section></div>`
    drawSite()
    cityLinks()
    on('[data-center]', () => actions.select({ city: c.id }, true))
  }
  function ledgerTab() {
    tab(true)
    const external = { ...balance }
    external.barley += units * armyRations
    function row(name: string, cost: Cost, style = '', stock = false) {
      return `<tr class="${style}"><th scope="row">${name}</th>${goods
        .map((k) => {
          const value = cost[k] ?? 0
          return `<td class="${value < 0 ? 'debt' : ''}">${stock ? value : signed(value)}</td>`
        })
        .join('')}</tr>`
    }
    const local = cities
      .map((c) => {
        const out = production(s, c)
        for (const k of goods) external[k] -= out[k]
        return row(`<button data-town="${c.id}">${c.name} ${icon('ChevronRight', 14)}</button>`, out)
      })
      .join('')
    const next = { ...cash }
    for (const k of goods) next[k] = Math.max(0, cash[k] + balance[k])
    body.innerHTML = `<section class="court-budget">
    <h3>Hazine defteri</h3>
    <p>${units} birlik her tur ${units * armyRations} arpa tüketiyor. Şehir gelirlerine halkın tüketimi ve yapıların bakımı dahildir.</p>
    ${hunger ? '<div class="court-alert">Arpa açığı nüfusu ve sadakati düşürecek.</div>' : ''}
    <div class="court-table"><table><thead>
    <tr><th>${s.turn}. tur</th>${goods.map((k) => `<th>${gem(k)} ${resources[k]}</th>`).join('')}</tr></thead>
    <tbody>${local}${row('Ordu', { barley: -units * armyRations })}${row('Dış ilişkiler', external)}${row('Net değişim', balance, 'net')}
    ${row('Mevcut stok', cash, '', true)}${row('Tahmini stok', next, 'projected', true)}</tbody></table></div>
    <p>Dış ilişkiler ticaret, evlilik ve haraç gelirlerini ve ödemelerini kapsar. Tahmin mevcut koşullara dayanır.</p></section>`
    cityLinks()
  }
  towns.onclick = cityTab
  treasury.onclick = ledgerTab
  cityTab()
}

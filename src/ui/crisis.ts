import type { Aid, Resource, State, UIActions } from '../types'
import { canAfford, resources } from '../engine'
import {
  crisisOutcome,
  deliveries,
  finalTurn,
  nextWave,
  relief,
  sendAid,
  waves,
  yearOf,
} from '../engine/collapse'
import { icon, type Icon } from './icons'
import './crisis.css'

const glyph: Record<Aid, Icon> = { grain: 'Wheat', arms: 'Swords', silver: 'Coins' }

export function crisisButton(s: State) {
  const i = nextWave(s),
    w = waves[i],
    ended = crisisOutcome(s)
  const sent = s.aid[i],
    remaining = w ? w.turn - s.turn : 0
  const text = ended ? 'Sefer sonucu' : !w ? 'Son savunma' : w.coast
  const help = ended
    ? 'Sonucu gör'
    : !w
      ? finalTurn - s.turn + ' tur kaldı'
      : sent
        ? 'Yardım yolda'
        : remaining === 1
          ? 'Son fırsat'
          : remaining + ' tur kaldı'
  return `<button class="sea-status dark ${!sent && w && !ended ? 'open' : ''}" data-do="${ended ? 'results' : 'crisis'}" aria-label="Deniz Kavimleri · ${text} · ${help}" title="Deniz Kavimleri · V">
 ${icon('Sailboat', 25)}<span>${text}<small>${help}</small></span></button>`
}

export function showCrisis(root: HTMLElement, s: State, actions: UIActions) {
  const current = nextWave(s),
    next = waves[current],
    kind = s.aid[current]
  const count = deliveries(s),
    stock = s.stocks[s.player]
  const cards = waves
    .map((w, i) => {
      const arrived = s.turn >= w.turn,
        sent = s.aid[i]
      const state = sent
        ? relief[sent].name
        : arrived
          ? 'Yardım gitmedi'
          : current === i
            ? 'Yardım bekliyor'
            : 'Sırada'
      return `<button class="sea-wave ${current === i ? 'active' : ''}" data-coast="${w.tile}" title="Haritada göster">
   <small>${w.turn}. tur · ${w.units.length - Number(!!sent)} birlik</small><strong>${w.coast} ${icon('MapPin', 15)}</strong>
   <span>${icon(sent ? 'Check' : arrived ? 'X' : current === i ? 'Sailboat' : 'Hourglass', 15)} ${state}</span></button>`
    })
    .join('')
  function option(k: Aid) {
    const { name, cost, effect } = relief[k],
      enabled = canAfford(stock, cost)
    const costs = (Object.keys(cost) as Resource[])
      .map(
        (r) =>
          `<span class="${stock[r] < cost[r]! ? 'short' : ''}">${cost[r]} ${resources[r].toLocaleLowerCase('tr')}</span>`,
      )
      .join(' + ')
    return `<button class="sea-option" data-aid="${k}" ${enabled ? '' : 'disabled'}>
    <i>${icon(glyph[k], 22)}</i><strong>${name}</strong><span>${costs}</span><small>${effect}</small>
    <b>${enabled ? 'Gönder' : 'Kaynak yetersiz'} ${enabled ? icon('ChevronRight', 15) : ''}</b>
  </button>`
  }
  const open = next && !kind && !crisisOutcome(s)
  const info = open
    ? `<h3>${next.coast} için bir yardım seçin</h3>
 <p>${s.turn === next.turn - 1 ? '<strong>Son fırsat.</strong> ' : ''}${next.turn}. tur başlamadan yardım gönderirseniz bir düşman birliğini durdurur, stoklarınızı korursunuz.</p>
 <div class="sea-row sea-options">${(Object.keys(relief) as Aid[]).map(option).join('')}</div>`
    : `<div class="sea-report">${icon(kind ? 'Check' : 'Shield', 26)}<div><h3>${kind ? next.coast + ' için yardım yolda' : 'Son savunma'}</h3>
 <p>${kind ? relief[kind].name + ' gönderildi. ' + next.turn + '. turdaki çıkarma bir birlik eksik olacak.' : 'Çıkarmalar sona erdi. 19. turun başına kadar en az bir şehrinizi koruyun.'}</p></div></div>`
  root.setAttribute('aria-label', 'Deniz Kavimleri')
  root.innerHTML = `<section class="sea-panel">
  <header><small>MÖ ${yearOf(s)} · ${s.turn}. TUR</small><h2>Deniz Kavimleri</h2><div>Geç Tunç Çağı Çöküşü</div>
  <button class="mp-close" data-return aria-label="Haritaya dön">${icon('X', 20)}</button></header>
  <div class="sea-body">
    <div class="sea-goal">${icon('Shield', 25)}<div><strong>18 mevsim boyunca en az bir şehri koruyun.</strong>
      <p>Üç kıyıdan en az ikisine yardım gönderin. İki kıyı yardımsız kalırsa sefer sona erer.</p></div>
      <b>${count} / 3<small>Sevkiyat</small></b></div>
    <div class="sea-row">${cards}</div>
    <div class="sea-choice">${info}</div>
    <footer><span>${open ? 'Yardım gitmezse en fazla 30 arpa, 5 kalay ve 10 gümüş kaybedersiniz.' : 'Bir kıyıyı haritada görmek için adına dokunun.'}</span>
    <button class="mp-btn" data-return>Haritaya dön</button></footer>
  </div></section>`
  root.querySelectorAll<HTMLButtonElement>('[data-return]').forEach((b) => (b.onclick = actions.close))
  root
    .querySelectorAll<HTMLButtonElement>('[data-aid]')
    .forEach((b) => (b.onclick = () => actions.dispatch(() => sendAid(s, b.dataset.aid as Aid))))
  root
    .querySelectorAll<HTMLButtonElement>('[data-coast]')
    .forEach((b) => (b.onclick = () => actions.select({ tile: Number(b.dataset.coast) }, true)))
}

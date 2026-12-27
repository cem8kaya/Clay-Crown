import type { BattleEvent, State, Side, Troop } from '../types'
import { profiles } from '../engine'
import { troops } from '../simulation'
import { scene } from './art'
import { icon } from './icons'
import './battle.css'

function fighter(
  s: State,
  side: Side,
  kind: Troop | 'city',
  hp: number,
  loss: number,
  city: string,
  defender = false,
) {
  const label =
    side === 'raider'
      ? s.scenario === 'collapse'
        ? 'Deniz Kavimleri'
        : 'İstilacılar'
      : profiles[side].name
  const left = hp - loss
  return `<div class="battle-side ${defender ? 'enemy' : ''}">
   ${scene(kind === 'city' ? 'barracks' : kind)}
   <div class="battle-name"><small>${label}</small><h3>${kind === 'city' ? city : troops[kind].name}</h3></div>
   <div class="battle-loss"><span>${icon(kind === 'city' ? 'Castle' : 'Heart', 16)} ${hp} ${icon('ChevronRight', 16)} <strong>${left}</strong></span>
   <b class="${loss ? '' : 'unhurt'}">${loss ? '−' + loss : icon('ShieldCheck', 17) + ' Kayıp yok'}</b></div>
   <div class="battle-bar"><i style="width:${hp}%"></i><i style="width:${left}%"></i></div>
 </div>`
}

export function showBattle(
  root: HTMLElement,
  s: State,
  e: BattleEvent,
  confirm: () => void,
  close: () => void,
) {
  const city = s.cities.find((c) => c.tile === e.to)
  const danger = e.reply >= e.attackerHP
  const result = danger
    ? 'Birliğiniz dağılacak.'
    : e.outcome === 'capture'
      ? 'Şehir ele geçirilecek.'
      : e.outcome === 'rout'
        ? 'Savunma birliği dağılacak.'
        : !e.hit
          ? 'Şehri almak için bitişik bir hücreye yaklaşın.'
          : e.reply
            ? 'Düşman karşılık verecek.'
            : 'Düşman karşılık veremeyecek.'
  const title = e.target === 'city' ? city!.name + ' kuşatması' : 'Muharebe öncesi'
  root.setAttribute('aria-label', title)
  root.innerHTML = `<section class="battle">
   <header><div><small>${s.turn}. TUR · SALDIRI EMRİ</small><h2>${title}</h2></div>
   <button class="mp-close" aria-label="Vazgeç" data-withdraw>${icon('X', 18)}</button></header>
   <div class="battle-line">
   ${fighter(s, e.attacker, e.kind, e.attackerHP, e.reply, '')}
   <div class="crossed">${icon('Swords', 25)}</div>
   ${fighter(s, e.defender, e.target, e.defenderHP, e.hit, city?.name ?? '', true)}</div>
   <div class="battle-guide ${danger ? 'critical' : ''}"><strong>${result}</strong>
    <span>${e.outcome === 'capture' ? 'Fetihten sonra 50 savunma · 65 sadakat' : e.modifiers.length ? e.modifiers.join(' · ') : e.target === 'city' ? 'Sursuz şehir · Yakın saldırı' : 'Açık arazide yakın dövüş'} </span></div>
   <footer><button data-withdraw class="mp-btn mp-flat">Vazgeç</button>
   <button data-strike class="mp-btn mp-danger" ${!e.hit ? 'disabled' : ''}>${icon('Swords', 19)}${e.outcome === 'capture' ? 'Şehri fethet' : 'Saldır'}</button></footer>
 </section>`
  root.querySelectorAll<HTMLButtonElement>('[data-withdraw]').forEach((b) => (b.onclick = close))
  root.querySelector<HTMLButtonElement>('[data-strike]')!.onclick = confirm
}

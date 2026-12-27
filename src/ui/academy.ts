import { completed } from '../session/archive'
import type { Nation, State, Tech, UIActions } from '../types'
import { branches, topics, threshold } from '../types/knowledge'
import { profiles } from '../engine'
import { archives, current, renown, research, turns } from '../engine/knowledge'
import { icon, seal, type Icon } from './icons'
import { schoolFrame } from './schoolFrame'

const motifs: Record<Tech, Icon> = {
  bronze: 'Flame',
  siege: 'Castle',
  iron: 'Sword',
  drainage: 'Waves',
  astronomy: 'Compass',
  calendar: 'Wheat',
  writing: 'BookOpen',
  code: 'Scale',
  epic: 'Scroll',
}
const nations = Object.keys(profiles) as Nation[]
const lock = `<svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><rect x="3" y="7" width="10" height="8" rx="1"/><path d="M5 7V5a3 3 0 0 1 6 0v2M8 10v2"/></svg>`
const stamp = (n: Nation) => `<span class="ak-seal" style="--realm:${profiles[n].color}">${seal(n)}</span>`

function standings(s: State) {
  const list = nations
    .map((n) => ({
      n,
      points: s.schools[n].prestige,
      active: s.cities.some((c) => c.owner === n),
    }))
    .sort((a, b) => Number(b.active) - Number(a.active) || b.points - a.points)
  return `<div class="ak-rank">
    <div class="ak-aim">${icon('Trophy', 26)}<div><h3>Kültürel zafer</h3>
    <p>${s.scenario === 'collapse' ? 'Çöküş senaryosunda sevkiyatlar ve şehirlerinizi korumak zaferi belirler.' : !s.cultureVictory ? 'Bu seferde yalnız fetih zaferi açık.' : s.culturalWinner ? profiles[s.culturalWinner].name + ' kültürel zafere ulaştı.' : `${threshold} itibar kazanın, iki şehirde arşiv kurun ve Destan geleneğini tamamlayın.`}</p></div>
    <button data-view-epic>${icon('Scroll', 16)} Destanı incele</button></div>
    <table><thead><tr><th>Devlet</th><th>İtibar</th><th>Arşiv</th><th>Destan</th></tr></thead>
    <tbody>${list
      .map(({ n, points, active }) => {
        const count = archives(s, n)
        const hasEpic = s.schools[n].known.includes('epic')
        return `<tr style="--nation:${profiles[n].color}" class="${n === s.player ? 'ak-own' : ''} ${active ? '' : 'ak-gone'}">
        <th scope="row"><span>${stamp(n)}${profiles[n].name}${n === s.player ? '<small>Siz</small>' : ''}</span></th>
        <td><div class="ak-points">${points}<small>${active ? '+' + renown(s, n) + ' / tur' : 'Yıkıldı'}</small></div>
         <div class="ak-meter"><i style="width:${Math.min(100, (points * 100) / threshold)}%"></i></div></td>
        <td class="${count >= 2 ? 'ak-met' : ''}">${count} / 2</td>
        <td>${hasEpic ? `<span class="ak-met" aria-label="Tamamlandı">${icon('Check', 22)}</span>` : '—'}</td>
      </tr>`
      })
      .join('')}</tbody></table>
    <p class="ak-source">${icon('Landmark', 17)}<span>Her tur şehir başına 1, ziggurat ve tapınak başına 2, arşiv başına 3 itibar kazanırsınız. Destan geleneği 4 itibar daha verir.</span></p>
  </div>`
}

export function showAcademy(
  root: HTMLElement,
  s: State,
  actions: UIActions,
  initial: 'tree' | 'culture' = 'tree',
) {
  const me = s.player,
    school = s.schools[me]
  const studying = current(s, me)
  const done = (id: Tech) => school.known.includes(id)
  let selected = school.goal ?? branches.flat().find((id) => !done(id)) ?? 'epic'
  const queued = new Set<Tech>()
  for (let id = school.goal; id && !done(id); id = topics[id].requires) queued.add(id)

  function tile(id: Tech) {
    const t = topics[id]
    const points = school.progress[id] ?? 0
    const locked = t.requires && !done(t.requires)
    const status = done(id)
      ? 'done'
      : id === studying
        ? 'current'
        : queued.has(id)
          ? 'queued'
          : locked
            ? 'locked'
            : 'ready'
    const labels = {
      done: 'Tamamlandı',
      current: 'Araştırılıyor',
      queued: school.goal === id ? 'Hedef' : 'Sırada',
      locked: 'Ön koşul var',
      ready: 'Hazır',
    }
    const badge =
      status === 'done'
        ? icon('Check', 16)
        : status === 'current'
          ? icon('Hourglass', 14)
          : status === 'locked'
            ? lock
            : status === 'queued'
              ? icon('Target', 15)
              : icon('BookOpen', 15)
    const summary = done(id)
      ? 'Tamamlandı'
      : status === 'queued'
        ? labels.queued
        : (points || studying === id ? points + '/' : '') + t.cost + ' bilgi'
    return `<button class="ak-node" data-tech="${id}" data-state="${status}" aria-pressed="${selected === id}"
      aria-label="${t.name} · ${labels[status]} · ${done(id) ? t.cost : points}/${t.cost} bilgi">
      <span class="ak-medal">${icon(motifs[id], 24)}</span>
      <span class="ak-text"><strong>${t.name}</strong><small>${badge}${summary}</small></span>
      ${points ? `<span class="ak-meter"><i style="width:${(points * 100) / t.cost}%"></i></span>` : ''}
    </button>`
  }

  function detail() {
    const t = topics[selected]
    const missing: string[] = []
    for (let id = t.requires; id && !done(id); id = topics[id].requires) missing.unshift(topics[id].name)
    const active = selected === school.goal
    const path = missing.length ? 'Önce ' + missing.join(' → ') : ''
    const start = school.goal ? 'Hedefi değiştir' : missing.length ? 'Hedef belirle' : 'Araştır'
    const finished = completed(s)
    const button = done(selected)
      ? `<span class="ak-achieved">${icon('Check', 18)} Tamamlandı</span>`
      : finished
        ? ''
        : active
          ? `<button data-stop>${icon('X', 16)} Durdur</button>`
          : `<button data-research>${start}${icon('ChevronsRight', 19)}</button>`
    return `<div class="ak-detail" aria-live="polite">
      <div><h3>${t.name}</h3><p>${t.effect}</p>
      ${path ? `<small>${path}</small>` : ''}</div>
      <div class="ak-act">
       ${done(selected) || finished ? '' : `<span class="ak-time">${icon('Hourglass', 15)} ${turns(s, me, selected)} tur</span>`}
       ${button}
      </div>
    </div>`
  }

  function tree() {
    const headline = studying
      ? `Araştırılıyor · ${topics[studying].name}`
      : school.known.length === branches.flat().length
        ? 'Tüm araştırmalar tamamlandı.'
        : 'Bir hedef seçin. Gerekli konular sırayla araştırılır.'
    return `<div class="ak-lead"><span>${headline}</span><span>${school.known.length} / ${branches.flat().length} tamamlandı</span></div>
     <div class="ak-tree">
      ${branches.map((row) => `<div class="ak-branch">${row.map(tile).join('')}</div>`).join('')}
     </div>
     ${detail()}
     <p class="ak-source">${icon('Library', 17)}<span>Her tur 2 temel bilgi, her şehirden 1 ve her arşivden ${done('writing') ? 4 : 2} bilgi kazanırsınız.${done('astronomy') ? ' Astronomi 2 bilgi daha verir.' : ''} Hedef değişince birikiminiz korunur.</span></p>`
  }

  function render(page: 'tree' | 'culture', focus?: string) {
    const top = focus?.startsWith('[data-tech=') ? (root.querySelector('.ak-body')?.scrollTop ?? 0) : 0
    const viewTree = page === 'tree'
    schoolFrame(root, s, actions, page, viewTree ? tree() : standings(s))
    root.querySelectorAll<HTMLButtonElement>('[data-academy]').forEach((btn) => {
      btn.onclick = () =>
        render(
          btn.dataset.academy === 'tree' ? 'tree' : 'culture',
          '[data-academy=' + btn.dataset.academy + ']',
        )
    })
    root.querySelectorAll<HTMLButtonElement>('[data-tech],[data-view-epic]').forEach((btn) => {
      btn.onclick = () => {
        selected = (btn.dataset.tech ?? 'epic') as Tech
        render('tree', '[data-tech=' + selected + ']')
      }
    })
    const start = root.querySelector<HTMLButtonElement>('[data-research]')
    const stop = root.querySelector<HTMLButtonElement>('[data-stop]')
    if (start) start.onclick = () => actions.dispatch(() => research(s, selected))
    if (stop) stop.onclick = () => actions.dispatch(() => research(s, null))
    if (focus) {
      root.querySelector<HTMLElement>('.ak-body')!.scrollTop = top
      root.querySelector<HTMLButtonElement>(focus)?.focus({ preventScroll: true })
    }
  }
  render(initial)
}

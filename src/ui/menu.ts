import './menu.css'
import { portrait, motes } from './art'
import { yearOf, rulerName, deliveries } from '../engine/collapse'
import { icon, type Icon, seal, star } from './icons'
import { profiles } from '../engine'
import { starts } from '../types/hex'
import type { Nation, Rules } from '../types'
import { Archive, uid, type GameSave, levels, periods, maxBytes, completed } from '../session/archive'

export type Screen = 'home' | 'pause' | 'setup' | 'records' | 'settings' | 'save' | 'delete' | 'loading'
export interface MenuActions {
  begin(n: Nation, rules: Rules, title: string): void
  load(save: GameSave): void
  resume(): void
  leave(): void
  help(): void
  active(): GameSave
  volume(): number
  setVolume(v: number): void
  grid(): boolean
  toggleGrid(): void
}
const all = Object.keys(profiles) as Nation[]
const esc = (s: string) =>
  s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')
const rule = '<div class="em-rule" aria-hidden="true"><i></i><b></b><i></i></div>'
const emblem = `<svg class="em-emblem" viewBox="0 0 200 65" aria-hidden="true">
<defs><g id="fan">
 <path d="M78 25Q54 16 2 12Q6 16 13 18L73 29ZM73 31L11 20L20 26L73 35ZM73 37L20 28L29 34L75 41ZM75 43L30 36L40 42L80 48ZM81 50L42 44L55 50L87 54Z"/>
 <path d="M83 13Q59 10 7 10L.5 8Q64 8 85 11M79 22L6 11L40 13L81 18ZM86 52L73 58L84 58L91 54L89 60L99 63L99 53Z"/>
</g></defs>
<g fill="currentColor"><use href="#fan"/><use href="#fan" transform="translate(200) scale(-1 1)"/></g>
<circle cx="100" cy="29" r="27.5" fill="#142235" stroke="currentColor" stroke-width="1"/>
<circle cx="100" cy="29" r="25" fill="none" stroke="currentColor" stroke-width="2" stroke-dasharray="1 2.2"/>
<g transform="translate(76 5)" fill="currentColor">${star}</g></svg>`
const corners = '<i class="em-corner"></i>'.repeat(4)
function crest(n: Nation) {
  return `<span class="em-crest" style="--realm:${profiles[n].color}">${seal(n)}</span>`
}
const action = (key: string, label: string, glyph: Icon, main = false, desc = '') =>
  `<button data-menu="${key}" class="em-action ${main ? 'em-major' : ''}">${icon(glyph, 22)}<span>${label}${desc ? `<small>${desc}</small>` : ''}</span>${main ? icon('ChevronRight', 20) : ''}</button>`
function date(game: GameSave['game']) {
  const year = yearOf(game)
  return year > 0 ? 'MÖ ' + year : 'MS ' + (1 - year)
}
function titleInfo(s: GameSave) {
  return `${profiles[s.game.player].name} · ${date(s.game)}${s.game.scenario === 'collapse' ? ' · Çöküş' : ''} · ${s.game.turn}. tur`
}
const stamp = new Intl.DateTimeFormat('tr-TR', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
})
const fileButton = `<label class="em-btn em-import">${icon('Upload', 17)}JSON içe aktar<input type="file" accept=".json,application/json" aria-label="JSON içe aktar"></label>`
const warning = 'Tarayıcı kaydı kullanılamıyor. İlerlemenizi korumak için JSON dosyasını indirin.'
const newName = (n: Nation, scenario: Rules['scenario']) =>
  profiles[n].name + (scenario === 'collapse' ? ' · Deniz Kavimleri' : ' Seferi')

export class GameMenu {
  private screen: Screen = 'home'
  private inGame = false
  private backupVolume = 0.55
  private nation: Nation = 'babylon'
  private options: Rules = { difficulty: 'normal', raidPeriod: 6, cultureVictory: true }
  private name = ''
  private pending?: GameSave
  private message = ''
  private latest?: GameSave
  constructor(
    private root: HTMLElement,
    private archive: Archive,
    private a: MenuActions,
  ) {
    root.addEventListener('click', (e) => {
      const button = (e.target as Element).closest<HTMLElement>('[data-menu]')
      if (button) this.go(button.dataset.menu!, button.dataset.id)
    })
    root.addEventListener('submit', (e) => {
      e.preventDefault()
      const title = String(new FormData(e.target as HTMLFormElement).get('title') ?? '').trim()
      if (this.screen === 'setup')
        this.a.begin(
          this.nation,
          this.options,
          title.slice(0, 40) || newName(this.nation, this.options.scenario),
        )
      if (this.screen === 'save') {
        if (!title) {
          this.say('Kayıt için bir ad girin.')
          return
        }
        const save = this.a.active()
        save.id = uid()
        save.kind = 'manual'
        save.title = title.slice(0, 48)
        const ok = this.archive.write(save)
        this.open('records', ok ? 'Oyun kaydedildi.' : warning)
      }
    })
    root.addEventListener('input', (e) => {
      const input = e.target as HTMLInputElement
      if (input.type === 'range') {
        this.a.setVolume(Number(input.value) / 100)
        this.root.querySelector('output')!.textContent = '%' + input.value
        const btn = this.root.querySelector('[data-menu="sound"]')!
        btn.innerHTML = this.soundLabel()
      }
      if (input.name === 'title' && this.screen === 'setup') this.name = input.value
    })
    root.addEventListener('change', (e) => {
      const el = e.target as HTMLInputElement
      if (el.type === 'file' && el.files?.length) {
        void this.import(el.files[0])
        el.value = ''
      }
    })
  }
  get visible() {
    return !this.root.hidden
  }
  enter(screen: Screen, playing: boolean) {
    this.inGame = playing
    this.root.hidden = false
    this.open(screen)
  }
  hide() {
    this.root.hidden = true
    this.root.replaceChildren()
  }
  loading() {
    this.open('loading')
  }
  failed(text: string) {
    this.open(this.inGame ? 'pause' : 'home', text)
  }
  back() {
    if (this.screen === 'loading' || this.screen === 'home') return
    if (this.screen === 'pause') {
      this.a.resume()
      return
    }
    if (this.screen === 'delete') {
      this.open('records')
      return
    }
    this.open(this.inGame ? 'pause' : 'home')
  }
  private say(msg: string) {
    const notice = this.root.querySelector('[role=status]')
    if (notice) {
      notice.textContent = msg
      notice.getAnimations().forEach((a) => {
        a.currentTime = 0
        a.play()
      })
    }
  }
  private async import(file: File) {
    if (file.size > maxBytes) {
      this.say('Dosya boyutu 512 KB sınırını aşıyor.')
      return
    }
    try {
      const raw = await file.text()
      if (!this.visible || this.screen !== 'records') return
      const { persisted } = this.archive.import(raw)
      this.open('records', persisted ? 'Kayıt eklendi. Başlamak için Yükle’yi seçin.' : warning)
    } catch (err) {
      this.say(
        err instanceof Error && err.message.startsWith('Kayıt')
          ? err.message
          : 'Geçersiz JSON dosyası. Mevcut kayıtlarınız korundu.',
      )
    }
  }
  private download(save: GameSave) {
    const link = document.createElement('a')
    link.download = `Mesopotamia-${save.game.player}-tur-${save.game.turn}.json`
    link.href = URL.createObjectURL(new Blob([JSON.stringify(save)], { type: 'application/json' }))
    link.click()
    setTimeout(() => URL.revokeObjectURL(link.href), 5000)
  }
  private go(key: string, id?: string) {
    if (this.screen === 'loading') return
    switch (key) {
      case 'return':
        this.a.resume()
        break
      case 'home':
        this.a.leave()
        break
      case 'back':
        this.back()
        break
      case 'help':
        this.a.help()
        break
      case 'continue':
        if (this.latest) this.go('load', this.latest.id)
        break
      case 'setup':
      case 'settings':
      case 'records':
      case 'save':
        this.open(key)
        break
      case 'scenario':
        this.options.scenario = id === 'collapse' ? 'collapse' : 'classic'
        this.reselect(key, id)
        break
      case 'nation':
        this.nation = id as Nation
        this.reselect(key, id)
        break
      case 'difficulty':
        this.options.difficulty = id as Rules['difficulty']
        this.reselect(key, id)
        break
      case 'victory':
        this.options.cultureVictory = !this.options.cultureVictory
        this.render()
        this.root.querySelector<HTMLElement>('[data-menu=victory]')?.focus({ preventScroll: true })
        break
      case 'period':
        this.options.raidPeriod = Number(id) as Rules['raidPeriod']
        this.reselect(key, id)
        break
      case 'grid':
        this.a.toggleGrid()
        this.render()
        break
      case 'sound': {
        const v = this.a.volume()
        if (v) this.backupVolume = v
        this.a.setVolume(v ? 0 : this.backupVolume)
        this.render()
        break
      }
      case 'confirm': {
        if (this.pending) {
          const ok = this.archive.remove(this.pending.id)
          this.pending = undefined
          this.open('records', ok ? 'Kayıt silindi.' : 'Kayıt silinemedi.')
        }
        break
      }
      case 'download':
      case 'delete':
      case 'load': {
        const s = this.archive.get(id!)
        if (!s) {
          this.open('records', 'Kayıt bulunamadı.')
          return
        }
        if (key === 'load') this.a.load(s)
        if (key === 'download') this.download(s)
        if (key === 'delete') {
          this.pending = s
          this.open('delete')
        }
        break
      }
    }
  }
  private reselect(key: string, id?: string) {
    this.render()
    this.root
      .querySelector<HTMLElement>(`[data-menu="${key}"][data-id="${id}"]`)
      ?.focus({ preventScroll: true })
  }
  private open(page: Screen, message = '') {
    if (page === 'setup') {
      this.nation = this.inGame ? this.a.active().game.player : 'babylon'
      this.options = { difficulty: 'normal', raidPeriod: 6, cultureVictory: true }
      this.name = ''
    }
    this.screen = page
    this.message = message
    this.render(true)
    this.root.scrollTop = 0
    this.root.focus({ preventScroll: true })
    if (page === 'save') this.root.querySelector<HTMLInputElement>('input')?.select()
  }
  private soundLabel() {
    return this.a.volume() ? icon('Volume2') + ' Sessize al' : icon('VolumeX') + ' Sesi aç'
  }
  private home() {
    const { saves, available, invalid } = this.archive.list()
    this.latest =
      saves.find((s) => s.kind === 'auto' && !completed(s.game)) ?? saves.find((s) => !completed(s.game))
    if (!available && !this.message) this.message = warning
    if (invalid && !this.message) this.message = 'Okunamayan kayıtlar atlandı.'
    return `${motes()}<div class="em-outline" aria-hidden="true">${corners}</div>
  <section class="em-home"><div class="em-heading" lang="en">${emblem}<h1>Mesopotamia</h1><div class="em-sub">Cradle of Empires</div></div>
  <nav aria-label="Ana menü" class="em-actions">
   ${this.latest ? action('continue', 'Devam Et', 'Play', true, titleInfo(this.latest)) : ''}
   ${action('setup', 'Yeni Oyun', 'Swords', !this.latest)}
   ${action('records', 'Kayıtlı Oyunlar', 'ScrollText')}
   ${action('settings', 'Ayarlar', 'Settings')}
   ${action('help', 'Nasıl Oynanır?', 'BookOpen')}
   ${rule}
  </nav></section>
  <footer><span>v1.1.0</span><button class="em-audio" data-menu="sound" title="${this.a.volume() ? 'Sessize al' : 'Sesi aç'}" aria-label="${this.a.volume() ? 'Sessize al' : 'Sesi aç'}">${icon(this.a.volume() ? 'Volume2' : 'VolumeX', 22)}</button></footer>`
  }
  private page(title: string, content: string, cl = '') {
    return `<section class="em-page ${cl}">${corners}<header><button class="em-back" data-menu="back" aria-label="Geri">${icon('ArrowLeft', 21)}</button><h2>${title}</h2></header>${content}</section>`
  }
  private pause() {
    const save = this.a.active()
    const ended = completed(save.game)
    return `<section class="em-page em-pause">${corners}${emblem}<h2>${ended || 'Oyun Menüsü'}</h2>
  <p><strong>${esc(save.title)}</strong><br>${titleInfo(save)} · ${levels[save.game.difficulty]}</p>
  <small>${save.game.scenario === 'collapse' ? `Deniz Kavimleri · ${deliveries(save.game)} sevkiyat · 18 mevsim` : `Akınlar · ${periods[save.game.raidPeriod]} · ${save.game.cultureVictory ? 'Fetih ve kültür' : 'Yalnız fetih'}`}</small>
  <nav class="em-actions">
   ${action('return', ended ? 'Haritaya Dön' : 'Oyuna Dön', 'Play', true)}
   ${action('save', 'Oyunu Kaydet', 'Save')}
   ${action('records', 'Kayıtlı Oyunlar', 'ScrollText')}
   ${action('settings', 'Ayarlar', 'Settings')}
   ${action('setup', 'Yeni Oyun', 'Swords')}
   ${action('home', 'Ana Menü', 'House')}
  </nav>
  <small>${this.archive.list().available ? 'Otomatik kayıt açık' : warning}</small></section>`
  }
  private setup() {
    const n = this.nation,
      p = profiles[n],
      r = this.options,
      crisis = r.scenario === 'collapse'
    const places = starts.filter((t) => t[1] === n)
    const group = (key: string, opts: Record<string, string>, chosen: string) =>
      `<div class="em-group">${Object.entries(opts)
        .map(
          ([v, label]) =>
            `<button type="button" aria-pressed="${chosen === v}" data-menu="${key}" data-id="${v}">${label}</button>`,
        )
        .join('')}</div>`
    return this.page(
      'Yeni Oyun',
      `<form class="em-setup">
  <div class="em-scenarios" role="group" aria-label="Senaryo">
   <button type="button" data-menu="scenario" data-id="classic" aria-pressed="${!crisis}">
     <small>MÖ 1792 · Klasik</small><strong>İmparatorluklar</strong>${!crisis ? icon('Check', 19) : ''}</button>
   <button type="button" data-menu="scenario" data-id="collapse" aria-pressed="${crisis}">
     <small>MÖ 1200 · Çöküş</small><strong>Deniz Kavimleri</strong>${crisis ? icon('Check', 19) : ''}</button>
  </div>
  <div class="em-choices"><h3>Medeniyet</h3>
  <div class="em-civs">${all.map((v) => `<button type="button" aria-pressed="${n === v}" data-menu="nation" data-id="${v}">${portrait(r.scenario, v)}<span>${profiles[v].name}<small>${rulerName(r.scenario, v, profiles[v].ruler)}</small></span>${n === v ? icon('Check', 18) : ''}</button>`).join('')}</div></div>
  <div class="em-options">
    <div class="em-landscape region-c${all.indexOf(n)}"><h3>${places[0][0]}</h3><span>${icon('Crown', 15)} Başkent · ${places.length} şehir</span></div>
    <p class="em-bonus">${icon('Sun', 18)}${p.bonus}</p>
    <label class="em-label">Sefer adı<input type="text" name="title" maxlength="40" autocomplete="off" placeholder="${newName(n, r.scenario)}" value="${esc(this.name)}"></label>
    <h3>Zorluk</h3>${group('difficulty', levels, r.difficulty)}
    <p class="em-detail">${{ easy: 'Başlangıç kaynaklarınız %50 daha fazla.', normal: 'Tüm devletler eşit stokla başlar.', hard: 'Başlangıç kaynaklarınız %25 daha az.' }[r.difficulty]}</p>
    ${crisis ? `<div class="em-goal">${icon('Sailboat', 24)}<div><strong>Geç Tunç Çağı Çöküşü</strong><br>18 mevsim dayanın. En az bir şehri koruyun ve üç kıyıdan en az ikisine yardım gönderin.</div></div>` : `<h3>İstilacı akınları</h3>${group('period', periods, String(r.raidPeriod))}`}
  </div>
  <div class="em-foot">${crisis ? '<small>Çıkarmalar 5, 10 ve 15. turlarda başlar.</small>' : `<button type="button" data-menu="victory" class="em-victory" aria-pressed="${r.cultureVictory}"><i>${r.cultureVictory ? icon('Check', 16) : ''}</i><span>Kültürel zafer<small>${r.cultureVictory ? 'Fetih veya itibarla kazan.' : 'Yalnız fetihle kazan.'}</small></span></button>`}<button type="submit" class="em-btn primary">Oyunu Başlat ${icon('ChevronsRight', 22)}</button></div>
  </form>`,
      'em-wide',
    )
  }
  private records() {
    const { saves, invalid, available } = this.archive.list()
    const active = this.inGame ? this.a.active().id : ''
    const row = (s: GameSave) => {
      const end = completed(s.game)
      const tools = `<button data-menu="download" data-id="${s.id}" aria-label="JSON indir" title="JSON indir">${icon('Download', 18)}</button>
    ${s.id === active ? '' : `<button data-menu="delete" data-id="${s.id}" aria-label="Kaydı sil" title="Kaydı sil">${icon('Trash2', 18)}</button>`}`
      return `<article class="em-record">${crest(s.game.player)}
   <div><h3>${esc(s.title)}</h3><p>${titleInfo(s)} · ${levels[s.game.difficulty]}${end ? ' · ' + end : ''}</p>
   <small>${s.kind === 'auto' ? 'Otomatik' : 'Elle kayıt'} · ${stamp.format(s.savedAt)}</small></div>
   <div class="em-tools">${tools}<button class="em-btn" data-menu="${s.id === active ? 'return' : 'load'}" data-id="${s.id}">${s.id === active ? 'Açık oyun' : 'Yükle'}</button></div></article>`
    }
    return this.page(
      'Kayıtlı Oyunlar',
      `<div class="em-library">
   ${saves.length ? saves.map(row).join('') : `<div class="em-empty">${icon('ScrollText', 44)}<h3>Henüz kayıt yok</h3><p>Yeni bir oyun başlatın veya JSON dosyanızı içe aktarın.</p></div>`}
   </div><div class="em-foot"><small>${!available ? warning : invalid ? invalid + ' kayıt okunamadı.' : 'Kayıtlar bu tarayıcıda saklanır. Elle kaydı yüklemek yeni bir sefer açar.'}</small>${fileButton}</div>`,
      'em-wide em-records',
    )
  }
  private save() {
    const save = this.a.active()
    return this.page(
      'Oyunu Kaydet',
      `<form class="em-box">
  <p>${titleInfo(save)}</p>
  <label class="em-label">Kayıt adı<input autocomplete="off" required name="title" maxlength="48" value="${esc(save.title.slice(0, 32))} · Tur ${save.game.turn}"></label>
  <p>Bu turu ayrı bir kayıt olarak saklayabilirsiniz. Otomatik kayıt ilerlemeye devam eder.</p>
  <button class="em-btn primary" type="submit">${icon('Save', 19)} Kaydet</button></form>`,
    )
  }
  private render(enter = false) {
    const offset = this.root.scrollTop
    this.root.classList.toggle('em-enter', enter)
    this.root.dataset.screen = this.screen
    this.root.classList.toggle('em-overlay', this.inGame)
    let body = ''
    switch (this.screen) {
      case 'home':
        body = this.home()
        break
      case 'pause':
        body = this.pause()
        break
      case 'setup':
        body = this.setup()
        break
      case 'save':
        body = this.save()
        break
      case 'records':
        body = this.records()
        break
      case 'settings':
        body = this.page(
          'Ayarlar',
          `<div class="em-box em-settings">
    <label class="em-label">Çevre sesleri <output>%${Math.round(this.a.volume() * 100)}</output>
    <input type="range" min="0" max="100" value="${Math.round(this.a.volume() * 100)}"></label>
    <button class="em-btn" data-menu="sound">${this.soundLabel()}</button>
    <button class="em-btn" data-menu="grid" aria-pressed="${this.a.grid()}">${icon('Grid2x2')} Altıgen ızgara ${this.a.grid() ? 'açık' : 'kapalı'}</button>
    <button class="em-btn" data-menu="help">${icon('BookOpen')}Nasıl Oynanır?</button></div>`,
        )
        break
      case 'delete':
        body = this.page(
          'Kaydı sil',
          `<div class="em-box"><h3>${esc(this.pending!.title)}</h3><p>Bu kayıt kalıcı olarak silinecek. Devam edilsin mi?</p><div class="em-tools"><button data-menu="back" class="em-btn">Vazgeç</button><button class="em-btn primary" data-menu="confirm">Kaydı sil</button></div></div>`,
        )
        break
      case 'loading':
        body = `<div class="em-wait">${emblem}<h2>Harita hazırlanıyor…</h2></div>`
        break
    }
    this.root.innerHTML = body + `<div role="status">${esc(this.message)}</div>`
    if (!enter) this.root.scrollTop = offset
  }
}

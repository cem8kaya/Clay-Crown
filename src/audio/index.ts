import type { CameraInfo, Sfx, Sound, State } from '../types'

const clamp = (x: number, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, x))
const rand = (lo: number, hi: number) => lo + (hi - lo) * Math.random()

// The graph is created on a user gesture only. Independent stereo noise
// channels drive both the broad environmental beds and short acoustic events.
function landscape(ctx: AudioContext) {
  const master = ctx.createGain(),
    limiter = ctx.createDynamicsCompressor()
  master.gain.value = 0
  limiter.threshold.value = -12
  limiter.ratio.value = 5
  limiter.attack.value = 0.004
  limiter.release.value = 0.22
  limiter.connect(master).connect(ctx.destination)
  const texture = ctx.createBuffer(2, Math.ceil(ctx.sampleRate * 5.17), ctx.sampleRate)
  for (let i = 0; i < texture.numberOfChannels; i++) {
    const data = texture.getChannelData(i)
    for (let j = 0; j < data.length; j++) data[j] = Math.random() * 2 - 1
  }

  function noise(hz: number, q: number, pan: number, type: BiquadFilterType = 'bandpass') {
    const source = ctx.createBufferSource(),
      filter = ctx.createBiquadFilter()
    const gain = ctx.createGain(),
      position = ctx.createStereoPanner()
    source.buffer = texture
    source.loop = true
    filter.type = type
    filter.frequency.value = hz
    filter.Q.value = q
    gain.gain.value = 0
    position.pan.value = clamp(pan, -1, 1)
    source.connect(filter).connect(gain).connect(position).connect(limiter)
    return { source, filter, gain, position }
  }
  function bed(hz: number, q: number) {
    const { source, filter, gain, position } = noise(hz, q, 0)
    source.start(0, rand(0, texture.duration))
    return (level: number, pan: number, freq = hz) => {
      gain.gain.setTargetAtTime(level, ctx.currentTime, 0.38)
      position.pan.setTargetAtTime(clamp(pan, -1, 1), ctx.currentTime, 0.28)
      filter.frequency.setTargetAtTime(freq, ctx.currentTime, 0.64)
    }
  }
  const wind = bed(200, 1.35),
    sand = bed(730, 0.64),
    river = bed(590, 0.65)
  const reeds = bed(3340, 1.8),
    rain = bed(2800, 0.7),
    town = bed(320, 1.55)
  const surge = bed(112, 0.9),
    spray = bed(1820, 1.27),
    fire = bed(960, 1.3)

  // A decaying grain models everything from a foot scuff to a raindrop.
  // Resonance and the moving pass band describe the material and its motion.
  function grain(
    delay: number,
    duration: number,
    hz: number,
    to: number,
    q: number,
    peak: number,
    pan: number,
    attack = 0.003,
    type: BiquadFilterType = 'bandpass',
  ) {
    if (peak < 0.001) return
    const { source, filter, gain } = noise(hz, q, pan, type)
    const t = ctx.currentTime + delay
    filter.frequency.setValueAtTime(hz, t)
    filter.frequency.exponentialRampToValueAtTime(to, t + duration)
    gain.gain.setValueAtTime(0, t)
    gain.gain.linearRampToValueAtTime(peak, t + Math.min(duration * 0.4, attack))
    gain.gain.exponentialRampToValueAtTime(0.00001, t + duration)
    source.start(t, rand(0, texture.duration))
    source.stop(t + duration + 0.01)
  }
  function splash(t: number, scale: number, pan: number) {
    grain(t, 0.63, 830, 280, 0.74, 0.39 * scale, pan, 0.045)
    for (let i = 0; i < 9; i++) {
      const f = rand(550, 2150)
      grain(t + rand(0.04, 0.37), rand(0.06, 0.21), f, f * 1.6, 13, 0.46 * scale, pan + rand(-0.16, 0.16))
    }
  }
  function hammer(t: number, scale: number, pan: number) {
    grain(t, 0.18, 280, 118, 2.8, 0.86 * scale, pan)
    grain(t, 0.27, 920, 680, 5, 0.32 * scale, pan)
    grain(t, 0.1, 2800, 1180, 0.8, 0.22 * scale, pan)
  }
  function play(s: Sfx) {
    const p = rand(-0.2, 0.2)
    switch (s) {
      case 'step':
        for (let i = 0; i < 3; i++) {
          const t = i * 0.177 + rand(0, 0.026)
          grain(t, 0.25, 170, 60, 1.3, 0.84, p)
          grain(t + 0.02, 0.19, 1210, 356, 0.75, 0.19, p + 0.08 * i, 0.024)
        }
        break
      case 'wheel':
        grain(0, 0.93, 108, 330, 1.17, 0.65, p, 0.09)
        for (let i = 0; i < 5; i++) {
          const t = i * 0.113 + rand(0, 0.03)
          grain(t, 0.2, 364, 196, 4, 0.64, p - 0.18 + i * 0.08)
          grain(t, 0.29, 1580, 540, 0.85, 0.1, p - 0.18 + i * 0.08)
        }
        grain(0.15, 0.56, 570, 1230, 30, 0.48, p, 0.09)
        break
      case 'splash':
        splash(0, 1, p)
        break
      case 'build':
        hammer(0, 0.83, p)
        hammer(0.239, 0.72, p + 0.09)
        grain(0.25, 0.48, 2430, 360, 0.8, 0.13, p, 0.06)
        break
      case 'arrow':
        grain(0, 0.103, 761, 280, 2.8, 0.43, p)
        grain(0.02, 0.32, 4400, 960, 5.5, 0.39, p - 0.23, 0.078)
        grain(0.1, 0.26, 2600, 460, 0.9, 0.29, p + 0.2, 0.06)
        grain(0.31, 0.28, 336, 104, 1.43, 0.9, p + 0.4)
        break
      case 'battle':
        grain(0, 0.26, 510, 2450, 1, 0.21, p - 0.2, 0.094)
        grain(0.14, 0.39, 184, 64, 1.22, 1.6, p)
        grain(0.14, 0.14, 5100, 1430, 1.12, 0.51, p)
        // Irregular, inharmonic shield resonances, all excited by one hit.
        for (const f of [743, 1721, 2975, 4312]) {
          const r = f * rand(0.94, 1.06)
          grain(0.14, rand(0.37, 0.93), r, r * 0.978, 63, 0.74, p)
        }
        break
    }
  }

  let last = -1,
    gust = 0,
    breeze = 0,
    birds = 0,
    insects = 0,
    forge = 0,
    crackle = 0
  let water = 0,
    storm = 0,
    drops = 0
  function update(s: State, cam: CameraInfo) {
    const t = ctx.currentTime
    if (t - last < 0.085) return
    last = t
    const { x, z } = cam,
      near = 0.12 + 0.88 * clamp(cam.zoom),
      detail = near * near
    const wet = s.weather === 'rain',
      dusty = s.weather === 'sand'
    const pan = (offset: number) => clamp((offset * 1.75) / Math.max(6, cam.width), -0.84, 0.84)
    let city = 0,
      bank = 0,
      desert = 0,
      green = 0,
      sea = 0,
      high = 0,
      cityPan = 0,
      waterPan = 0
    for (const c of s.cities) {
      const tile = s.map.tiles[c.tile],
        dx = tile.x - x,
        dz = tile.z - z
      const amount = clamp(0.65 + c.pop / 19) / (1 + (dx * dx + dz * dz) * 0.19)
      if (amount > city) {
        city = amount
        cityPan = pan(dx)
      }
    }
    // Follow the winding channel rather than jumping between hex centers.
    for (const line of s.map.rivers) {
      for (let i = 0; i < line.points.length; i += 5) {
        const dx = line.points[i][0] - x,
          dz = line.points[i][1] - z
        const amount = Math.min(1, line.width) / (1 + (dx * dx + dz * dz) * 0.23)
        if (amount > bank) {
          bank = amount
          waterPan = pan(dx)
        }
      }
    }
    for (const tile of s.map.tiles) {
      const dx = tile.x - x,
        dz = tile.z - z
      const w = clamp(1 - (dx * dx + dz * dz) / 18)
      if (!w) continue
      if (tile.biome === 'desert') desert = Math.max(desert, w)
      else if (tile.biome === 'sea') sea = Math.max(sea, w)
      else if (tile.biome === 'mountain') high = Math.max(high, w)
      else green = Math.max(green, tile.biome === 'steppe' ? 0.32 * w : w)
    }
    if (t > gust) {
      gust = t + rand(0.43, 2.32)
      breeze = rand(0.13, 1)
    }
    const air = 0.45 + 0.32 * desert + 0.23 * high + (dusty ? 0.9 : wet ? 0.25 : 0)
    const flow = bank * near,
      life = green * near * (dusty ? 0.05 : wet ? 0.48 : 1)
    const busy = city * near
    wind((0.095 + 0.24 * breeze) * air, 0.18 - breeze * 0.28, 137 + 196 * breeze + high * 169)
    sand((dusty ? 0.135 : 0.028 * desert) * (0.42 + breeze), -0.25, 500 + breeze * 580)
    surge((dusty ? 0.51 : 0.12 * high) + 0.36 * sea * near, 0.22)
    river(0.28 * flow + 0.13 * sea * near, waterPan, 430 + 166 * breeze)
    spray(0.083 * flow + 0.049 * sea * near, waterPan)
    reeds(0.034 * life * (0.43 + breeze), waterPan + 0.06, 2700 + breeze * 1600)
    rain(wet ? 0.102 + 0.087 * near : 0, 0, 2240 + 1360 * breeze)
    town(0.195 * busy, cityPan, 270 + 100 * breeze)
    fire(0.054 * busy * detail, cityPan)
    if (t > water && flow > 0.15) {
      water = t + rand(0.48, 2.2)
      splash(0, rand(0.07, 0.27) * flow, waterPan)
    }
    if (t > birds && life > 0.23) {
      birds = t + rand(5, 14)
      // Brief unpitched chirp contours, with no sustained oscillator.
      const hz = rand(2200, 3900),
        p = rand(-0.85, 0.85)
      grain(0, 0.19, hz, hz * 1.38, 83, 0.31 * life, p, 0.042)
      grain(0.082, 0.23, hz * 1.26, hz * 0.72, 79, 0.29 * life, p, 0.026)
    }
    if (t > insects && life > 0.27) {
      insects = t + rand(1.33, 5.6)
      const p = rand(-0.8, 0.8),
        hz = rand(4600, 6700)
      for (let i = 0; i < 7; i++) grain(i * 0.031, 0.047, hz, hz * 0.965, 28, 0.041 * life, p)
    }
    if (t > forge && busy > 0.26) {
      forge = t + rand(3.1, 8.72)
      hammer(rand(0.06, 0.64), busy * 0.165, cityPan)
    }
    if (t > crackle && busy > 0.25) {
      crackle = t + rand(0.17, 0.92)
      grain(0, rand(0.028, 0.13), rand(1200, 4120), 380, 1, rand(0.046, 0.15) * busy, cityPan)
    }
    if (wet && t > storm) {
      storm = t + rand(9, 22)
      grain(0.1, 3.9, 180, 55, 0.8, 1.28, -0.35, 0.28, 'lowpass')
      grain(0.53, 3.5, 145, 38, 0.87, 1.12, 0.41, 0.38, 'lowpass')
    }
    if (wet && t > drops) {
      drops = t + rand(0.08, 0.35)
      grain(0, 0.116, rand(1120, 3520), 680, 5, 0.24 * near, rand(-1, 1))
    }
  }
  function volume(level: number) {
    master.gain.setTargetAtTime(0.81 * clamp(level), ctx.currentTime, 0.027)
  }
  return { volume, play, update }
}

export function createSound(): Sound {
  let level = 0.55,
    ctx: AudioContext | undefined,
    graph: ReturnType<typeof landscape> | undefined
  const apply = () => graph?.volume(document.hidden ? 0 : level)
  function start() {
    if (!window.AudioContext) return
    if (!ctx) {
      ctx = new AudioContext({ latencyHint: 'interactive' })
      graph = landscape(ctx)
      document.addEventListener('visibilitychange', apply)
      apply()
    }
    if (ctx.state !== 'running') void ctx.resume().catch(() => {})
  }
  return {
    start,
    volume(v) {
      level = clamp(v)
      apply()
    },
    play(effect) {
      if (level > 0 && !document.hidden) graph?.play(effect)
    },
    update(state, cam) {
      if (level > 0 && !document.hidden) graph?.update(state, cam)
    },
  }
}

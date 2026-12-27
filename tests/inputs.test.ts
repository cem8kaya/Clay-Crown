import assert from 'node:assert/strict'
import { test } from 'node:test'
import { bindMapInput } from '../src/world/input'

function controls() {
  const win = new EventTarget()
  const captured = new Set<number>()
  const canvas = Object.assign(new EventTarget(), {
    ownerDocument: { defaultView: win },
    style: { touchAction: '', cursor: '' },
    hasPointerCapture: (id: number) => captured.has(id),
    setPointerCapture: (id: number) => captured.add(id),
    releasePointerCapture: (id: number) => captured.delete(id),
  })
  const events: [string, ...number[]][] = []
  let active = true
  const reset = bindMapInput(canvas as unknown as HTMLCanvasElement, {
    enabled: () => active,
    tap: (x, y) => events.push(['tap', x, y]),
    hover: (x, y) => events.push(['hover', x, y]),
    leave: () => events.push(['leave']),
    tilt: (dy) => events.push(['tilt', dy]),
    pan: (x, y) => events.push(['pan', x, y]),
    zoom: (ratio, x, y) => events.push(['zoom', ratio, x, y]),
  })
  function send(type: string, id: number, x = 0, y = 0, props: PointerEventInit & WheelEventInit = {}) {
    const e = Object.assign(new Event(type, { cancelable: true }), {
      pointerId: id,
      pointerType: 'touch',
      clientX: x,
      clientY: y,
      button: 0,
      ...props,
    })
    canvas.dispatchEvent(e)
    return e
  }
  return {
    send,
    events,
    captured,
    win,
    reset,
    style: canvas.style,
    enable: (value: boolean) => {
      active = value
    },
  }
}

test('Hafif kayma dokunmayı korur, sürükleme veya uzak noktada bırakma emir vermez', () => {
  const { send, events, captured, style } = controls()
  assert.equal(style.touchAction, 'none')
  send('pointerdown', 1, 10, 10)
  send('pointermove', 1, 15, 12)
  send('pointerup', 1, 16, 12)
  send('pointerdown', 2, 30, 40)
  send('pointermove', 2, 36, 40)
  send('pointermove', 2, 40, 40)
  send('pointermove', 2, 30, 40)
  send('pointerup', 2, 30, 40)
  send('pointerdown', 3, 30, 40)
  send('pointerup', 3, 80, 40)
  assert.deepEqual(events, [['tap', 16, 12], ['leave'], ['pan', 10, 0], ['pan', -10, 0]])
  assert.equal(captured.size, 0)
  assert.equal(style.cursor, '')
})

test('İki parmağın orta noktasıyla yakınlaşılır ve tek parmakla kaydırma sürer', () => {
  const { send, events } = controls()
  send('pointerdown', 4, 100, 70)
  send('pointerdown', 6, 200, 70)
  send('pointermove', 6, 250, 70)
  send('pointermove', 4, 50, 70)
  send('pointerup', 6, 250, 70)
  send('pointermove', 4, 53, 71)
  send('pointerup', 4, 53, 71)
  assert.deepEqual(events, [
    ['leave'],
    ['pan', 25, 0],
    ['zoom', 1.5, 175, 70],
    ['pan', -25, 0],
    ['zoom', 4 / 3, 150, 70],
    ['pan', 3, 1],
  ])
})

test('Temas çakışması, dokunma iptali ve odak kaybı haritada yanlış seçim oluşturmaz', () => {
  const { send, events, win, captured, enable, reset } = controls()
  send('pointerdown', 5, 20, 20)
  send('pointerdown', 8, 20, 20)
  send('pointermove', 8, 20, 25)
  send('pointercancel', 8)
  send('pointerup', 5, 20, 20)
  for (const end of ['pointercancel', 'lostpointercapture', 'blur', 'pause', 'modal']) {
    send('pointerdown', 1, 30, 40)
    if (end === 'blur') win.dispatchEvent(new Event('blur'))
    else if (end === 'pause') reset()
    else if (end === 'modal') enable(false)
    else send(end, 1, 30, 40)
    send('pointerup', 1, 30, 40)
    enable(true)
    assert.equal(captured.size, 0)
  }
  assert.ok(events.every(([type]) => type === 'pan' || type === 'leave'))
  send('pointerdown', 1, 40, 40)
  send('pointerup', 1, 40, 40)
  assert.deepEqual(events.at(-1), ['tap', 40, 40])
})

test('Fareyle işaretleme, sağ tuşla eğim ve tekerlekle yakınlaştırma korunur', () => {
  const { send, events } = controls()
  const mouse = { pointerType: 'mouse' }
  const right = { ...mouse, button: 2 }
  send('pointermove', 1, 36, 20, mouse)
  send('pointerdown', 1, 36, 20, right)
  send('pointermove', 1, 39, 25, mouse)
  send('pointerup', 1, 39, 25, right)
  send('pointerdown', 1, 2, 2, mouse)
  send('pointermove', 1, 5, 12, { ...mouse, shiftKey: true })
  send('pointerup', 1, 5, 12, mouse)
  assert.ok(send('wheel', 1, 50, 72, { deltaY: -100, deltaMode: 0 }).defaultPrevented)
  send('wheel', 1, 50, 72, { deltaY: 3, deltaMode: 1 })
  assert.deepEqual(events, [
    ['hover', 36, 20],
    ['leave'],
    ['tilt', 5],
    ['leave'],
    ['tilt', 10],
    ['zoom', 1 / 0.845, 50, 72],
    ['zoom', 0.845, 50, 72],
  ])
})

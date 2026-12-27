import type { MapInput } from '../types'

type Contact = {
  x: number
  y: number
  startX: number
  startY: number
  button: number
}

const moved = (p: Contact, e: PointerEvent) =>
  Math.hypot(e.clientX - p.startX, e.clientY - p.startY) >= (e.pointerType === 'touch' ? 9 : 4)

// Near-coincident fingers should not cause a jump to either zoom limit.
const spread = (p: Contact, q: Contact) => Math.max(16, Math.hypot(p.x - q.x, p.y - q.y))

export function bindMapInput(canvas: HTMLCanvasElement, input: MapInput) {
  const contacts = new Map<number, Contact>()
  // Remains true through the last lift, even when a pinch becomes a one-finger pan.
  let dragging = false
  function release(id: number) {
    if (!contacts.delete(id)) return
    if (canvas.hasPointerCapture(id)) canvas.releasePointerCapture(id)
    if (!contacts.size) {
      dragging = false
      canvas.style.cursor = ''
    }
  }
  function reset() {
    for (const id of contacts.keys()) release(id)
    input.leave()
  }
  function drag() {
    if (dragging) return
    dragging = true
    canvas.style.cursor = 'grabbing'
    input.leave()
  }

  canvas.style.touchAction = 'none'
  canvas.addEventListener('contextmenu', (e) => e.preventDefault())
  canvas.addEventListener('pointerdown', (e) => {
    if (!input.enabled()) return reset()
    const { pointerId, clientX: x, clientY: y, button } = e
    canvas.setPointerCapture(pointerId)
    contacts.set(pointerId, { x, y, startX: x, startY: y, button })
    if (contacts.size > 1) drag()
  })
  canvas.addEventListener('pointermove', (e) => {
    if (!input.enabled()) return reset()
    const p = contacts.get(e.pointerId)
    if (!p) {
      if (!contacts.size && e.pointerType !== 'touch') input.hover(e.clientX, e.clientY)
      return
    }
    const dx = e.clientX - p.x,
      dy = e.clientY - p.y
    const other = contacts.size === 2 ? [...contacts.values()].find((q) => q !== p) : undefined
    const before = other ? spread(p, other) : 0
    p.x = e.clientX
    p.y = e.clientY
    if (other) {
      // Each pointer event moves one endpoint of the segment between the fingers.
      input.pan(dx / 2, dy / 2)
      const ratio = spread(p, other) / before
      if (ratio !== 1) input.zoom(ratio, (p.x + other.x) / 2, (p.y + other.y) / 2)
    } else if (contacts.size === 1 && (dragging || moved(p, e))) {
      const x = dragging ? dx : p.x - p.startX
      const y = dragging ? dy : p.y - p.startY
      drag()
      if (p.button === 2 || e.shiftKey) input.tilt(y)
      else input.pan(x, y)
    }
  })
  canvas.addEventListener('pointerup', (e) => {
    if (!input.enabled()) return reset()
    const p = contacts.get(e.pointerId)
    const tap = p && !dragging && p.button === 0 && e.button === 0 && !moved(p, e)
    release(e.pointerId)
    if (tap) input.tap(e.clientX, e.clientY)
  })
  canvas.addEventListener('pointercancel', (e) => release(e.pointerId))
  canvas.addEventListener('lostpointercapture', (e) => release(e.pointerId))
  canvas.addEventListener('pointerleave', () => input.leave())
  canvas.ownerDocument.defaultView?.addEventListener('blur', reset)
  canvas.addEventListener(
    'wheel',
    (e) => {
      if (!input.enabled() || !e.deltaY) return
      e.preventDefault()
      // Normalize wheel notches and continuous trackpad gestures into zoom ratios.
      const scale = e.deltaMode === 1 ? 1 / 3 : e.deltaMode === 2 ? 1 : e.ctrlKey ? 0.06 : 0.01
      const steps = Math.max(-1, Math.min(1, e.deltaY * scale))
      input.zoom(Math.pow(0.845, steps), e.clientX, e.clientY)
    },
    { passive: false },
  )
  return reset
}

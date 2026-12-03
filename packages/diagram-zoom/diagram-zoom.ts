// Zoom, pan, and fullscreen viewing for the build-time Mermaid SVGs that Vocs renders
// through Ondine (`.ondine-diagram`). Framework-free on purpose: the diagrams are
// React-owned static markup, so this only adds sibling controls and transforms the
// existing <svg> in place, never moving React-owned nodes.

const DIAGRAM = '.ondine-diagram'
const MARK = 'data-diagram-zoom'
const STEP = 1.25
const INLINE = { min: 0.5, max: 4 }
const MODAL = { min: 0.2, max: 8, maxFit: 2.5, padding: 32 }

const ICONS = {
  out: '<path d="M5 12h14"/>',
  in: '<path d="M5 12h14"/><path d="M12 5v14"/>',
  expand: '<path d="M15 3h6v6"/><path d="M9 21H3v-6"/><path d="M21 3l-7 7"/><path d="M3 21l7-7"/>',
  fit: '<path d="M3 9V5a2 2 0 0 1 2-2h4"/><path d="M15 3h4a2 2 0 0 1 2 2v4"/><path d="M21 15v4a2 2 0 0 1-2 2h-4"/><path d="M9 21H5a2 2 0 0 1-2-2v-4"/>',
  close: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
} as const

type Action = keyof typeof ICONS | 'reset'

export type View = { scale: number; x: number; y: number }

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))

/** Scales `view` by `factor` while keeping the point (px, py) fixed on screen. */
export function zoomAt(
  view: View,
  factor: number,
  px: number,
  py: number,
  min: number,
  max: number,
) {
  const scale = clamp(view.scale * factor, min, max)
  const k = scale / view.scale
  return { scale, x: px - (px - view.x) * k, y: py - (py - view.y) * k }
}

const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

function wheelDelta(event: WheelEvent) {
  const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? 400 : 1
  return event.deltaY * unit
}

function button(action: Action, label: string, title = label) {
  const el = document.createElement('button')
  el.type = 'button'
  el.dataset.action = action
  el.setAttribute('aria-label', label)
  el.title = title
  if (action === 'reset') {
    el.className = 'nixcafe-diagram-level'
    el.textContent = '100%'
  } else {
    el.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[action]}</svg>`
  }
  return el
}

function toolbar(actions: [Action, string, string?][]) {
  const bar = document.createElement('div')
  bar.className = 'nixcafe-diagram-toolbar'
  bar.setAttribute('role', 'toolbar')
  bar.setAttribute('aria-label', 'Diagram controls')
  for (const [action, label, title] of actions) bar.append(button(action, label, title))
  return bar
}

/** Transform state plus pointer and wheel handling for one viewport/target pair. */
class PanZoom {
  view: View = { scale: 1, x: 0, y: 0 }
  private drag: { id: number; x: number; y: number; view: View } | undefined
  moved = 0

  constructor(
    private viewport: HTMLElement,
    private target: HTMLElement | SVGElement,
    private options: {
      min: number
      max: number
      wheel: 'always' | 'modifier'
      canPan: () => boolean
      onChange: (view: View) => void
    },
  ) {
    target.style.transformOrigin = '0 0'
  }

  /** The target's untransformed top-left corner, read from the live (possibly animating) matrix. */
  private origin() {
    const rect = this.target.getBoundingClientRect()
    const current = getComputedStyle(this.target).transform
    const matrix = new DOMMatrixReadOnly(current === 'none' ? undefined : current)
    return { left: rect.left - matrix.e, top: rect.top - matrix.f }
  }

  set(view: View, animate = false) {
    this.view = view
    this.target.style.transition = animate && !reducedMotion() ? 'transform 180ms ease-out' : ''
    this.target.style.transform =
      view.scale === 1 && view.x === 0 && view.y === 0
        ? ''
        : `translate(${view.x}px, ${view.y}px) scale(${view.scale})`
    this.options.onChange(view)
  }

  zoom(factor: number, clientX?: number, clientY?: number, animate = false) {
    const box = this.viewport.getBoundingClientRect()
    const origin = this.origin()
    const px = (clientX ?? box.left + box.width / 2) - origin.left
    const py = (clientY ?? box.top + box.height / 2) - origin.top
    this.set(zoomAt(this.view, factor, px, py, this.options.min, this.options.max), animate)
  }

  attach() {
    const { viewport } = this
    const onWheel = (event: WheelEvent) => {
      if (this.options.wheel === 'modifier' && !event.ctrlKey && !event.metaKey) return
      event.preventDefault()
      this.zoom(Math.exp(-wheelDelta(event) * 0.0025), event.clientX, event.clientY)
    }
    const onDown = (event: PointerEvent) => {
      if (event.button !== 0 || !this.options.canPan()) return
      if ((event.target as Element).closest('.nixcafe-diagram-toolbar')) return
      this.drag = { id: event.pointerId, x: event.clientX, y: event.clientY, view: this.view }
      this.moved = 0
      viewport.setPointerCapture(event.pointerId)
      viewport.classList.add('is-panning')
    }
    const onMove = (event: PointerEvent) => {
      const drag = this.drag
      if (!drag || drag.id !== event.pointerId) return
      const dx = event.clientX - drag.x
      const dy = event.clientY - drag.y
      this.moved = Math.max(this.moved, Math.hypot(dx, dy))
      this.set({ ...drag.view, x: drag.view.x + dx, y: drag.view.y + dy })
    }
    const onUp = (event: PointerEvent) => {
      if (!this.drag || this.drag.id !== event.pointerId) return
      this.drag = undefined
      viewport.classList.remove('is-panning')
      if (viewport.hasPointerCapture(event.pointerId))
        viewport.releasePointerCapture(event.pointerId)
    }
    viewport.addEventListener('wheel', onWheel, { passive: false })
    viewport.addEventListener('pointerdown', onDown)
    viewport.addEventListener('pointermove', onMove)
    viewport.addEventListener('pointerup', onUp)
    viewport.addEventListener('pointercancel', onUp)
    return () => {
      viewport.removeEventListener('wheel', onWheel)
      viewport.removeEventListener('pointerdown', onDown)
      viewport.removeEventListener('pointermove', onMove)
      viewport.removeEventListener('pointerup', onUp)
      viewport.removeEventListener('pointercancel', onUp)
      viewport.classList.remove('is-panning')
    }
  }
}

const setLevel = (bar: HTMLElement, scale: number) => {
  const level = bar.querySelector<HTMLElement>('.nixcafe-diagram-level')
  if (level) level.textContent = `${Math.round(scale * 100)}%`
}

let closeLightbox: (() => void) | undefined

function openLightbox(source: SVGSVGElement, returnFocus: HTMLElement | null) {
  if (closeLightbox) return
  const viewBox = source.viewBox.baseVal
  const width = viewBox?.width || source.getBoundingClientRect().width
  const height = viewBox?.height || source.getBoundingClientRect().height

  const overlay = document.createElement('div')
  overlay.className = 'nixcafe-diagram-lightbox'
  overlay.setAttribute('role', 'dialog')
  overlay.setAttribute('aria-modal', 'true')
  overlay.setAttribute('aria-label', 'Diagram viewer')

  const panel = document.createElement('div')
  panel.className = 'nixcafe-diagram-lightbox-panel'

  // `ondine-diagram` keeps Vocs' --ondine-* theme variables; the mark keeps the
  // observer from enhancing the stage itself.
  const stage = document.createElement('div')
  stage.className = 'ondine-diagram nixcafe-diagram-stage'
  stage.setAttribute(MARK, 'lightbox')

  const canvas = document.createElement('div')
  canvas.className = 'nixcafe-diagram-canvas'
  const clone = source.cloneNode(true) as SVGSVGElement
  // Ondine keeps its theme wiring in the inline style, so only drop the inline zoom
  // and the responsive sizing; the canvas renders the SVG at its natural size.
  for (const property of ['transform', 'transition', 'transform-origin', 'max-width', 'height']) {
    clone.style.removeProperty(property)
  }
  clone.setAttribute('width', String(width))
  clone.setAttribute('height', String(height))
  canvas.append(clone)
  stage.append(canvas)

  const bar = toolbar([
    ['out', 'Zoom out'],
    ['reset', 'Actual size', 'Actual size (0)'],
    ['in', 'Zoom in'],
    ['fit', 'Fit to screen', 'Fit to screen (F)'],
    ['close', 'Close', 'Close (Esc)'],
  ])
  const hint = document.createElement('p')
  hint.className = 'nixcafe-diagram-hint'
  hint.textContent = 'Scroll to zoom · Drag to pan · Esc to close'

  panel.append(stage, bar, hint)
  overlay.append(panel)

  const panZoom = new PanZoom(stage, canvas, {
    ...MODAL,
    wheel: 'always',
    canPan: () => true,
    onChange: (view) => setLevel(bar, view.scale),
  })

  // Layout sizes (client*) rather than bounding rects, so open/close transitions on
  // ancestors cannot skew the result.
  const center = (scale: number, animate: boolean) => {
    const x = (stage.clientWidth - width * scale) / 2
    const y = (stage.clientHeight - height * scale) / 2
    panZoom.set({ scale, x, y }, animate)
  }
  const actualSize = () => center(1, true)
  const fit = (animate: boolean) => {
    const fitted = Math.min(
      (stage.clientWidth - MODAL.padding * 2) / width,
      (stage.clientHeight - MODAL.padding * 2) / height,
      MODAL.maxFit,
    )
    center(clamp(fitted, MODAL.min, MODAL.max), animate)
  }

  const onClick = (event: MouseEvent) => {
    const action = (event.target as Element).closest<HTMLElement>('[data-action]')?.dataset.action
    if (action === 'in') panZoom.zoom(STEP, undefined, undefined, true)
    else if (action === 'out') panZoom.zoom(1 / STEP, undefined, undefined, true)
    else if (action === 'reset') actualSize()
    else if (action === 'fit') fit(true)
    else if (action === 'close') close()
  }
  // Backdrop clicks close; the end of a drag that started inside the panel does not.
  let downOnBackdrop = false
  const onOverlayDown = (event: PointerEvent) => {
    downOnBackdrop = event.target === overlay
  }
  const onOverlayClick = (event: MouseEvent) => {
    if (downOnBackdrop && event.target === overlay) close()
  }
  const onDoubleClick = (event: MouseEvent) => {
    if ((event.target as Element).closest('.nixcafe-diagram-toolbar')) return
    panZoom.zoom(STEP * STEP, event.clientX, event.clientY, true)
  }
  const onKey = (event: KeyboardEvent) => {
    if (event.key === 'Escape') {
      event.preventDefault()
      close()
    } else if (event.key === '+' || event.key === '=') {
      panZoom.zoom(STEP, undefined, undefined, true)
    } else if (event.key === '-') {
      panZoom.zoom(1 / STEP, undefined, undefined, true)
    } else if (event.key === '0') {
      actualSize()
    } else if (event.key === 'f' || event.key === 'F') {
      fit(true)
    } else if (event.key === 'Tab') {
      // Keep focus inside the dialog.
      const buttons = [...bar.querySelectorAll<HTMLButtonElement>('button')]
      const index = buttons.indexOf(document.activeElement as HTMLButtonElement)
      const next = event.shiftKey ? index - 1 : index + 1
      event.preventDefault()
      buttons[(next + buttons.length) % buttons.length]?.focus()
    }
  }
  const onResize = () => fit(false)

  const root = document.documentElement
  const previousOverflow = root.style.overflow
  root.style.overflow = 'hidden'
  document.body.append(overlay)
  const detach = panZoom.attach()
  bar.addEventListener('click', onClick)
  stage.addEventListener('dblclick', onDoubleClick)
  overlay.addEventListener('pointerdown', onOverlayDown)
  overlay.addEventListener('click', onOverlayClick)
  document.addEventListener('keydown', onKey, true)
  window.addEventListener('resize', onResize)
  window.addEventListener('popstate', close)
  fit(false)
  requestAnimationFrame(() => overlay.classList.add('is-open'))
  bar.querySelector<HTMLButtonElement>('[data-action="close"]')?.focus()

  function close() {
    detach()
    document.removeEventListener('keydown', onKey, true)
    window.removeEventListener('resize', onResize)
    window.removeEventListener('popstate', close)
    overlay.remove()
    root.style.overflow = previousOverflow
    closeLightbox = undefined
    if (returnFocus?.isConnected) returnFocus.focus({ preventScroll: true })
  }
  closeLightbox = close
}

/** Adds inline controls to one diagram and returns a function that removes them. */
function enhance(container: HTMLElement) {
  const svg = container.querySelector<SVGSVGElement>(':scope > svg')
  if (!svg) return undefined
  container.setAttribute(MARK, '')

  const bar = toolbar([
    ['out', 'Zoom out'],
    ['reset', 'Reset zoom', 'Reset zoom (Ctrl/⌘ + scroll to zoom, drag to pan)'],
    ['in', 'Zoom in'],
    ['expand', 'Open fullscreen', 'Fullscreen (double-click)'],
  ])
  container.append(bar)

  const panZoom = new PanZoom(container, svg, {
    ...INLINE,
    wheel: 'modifier',
    canPan: () => panZoom.view.scale !== 1 || panZoom.view.x !== 0 || panZoom.view.y !== 0,
    onChange: (view) => {
      setLevel(bar, view.scale)
      container.classList.toggle('is-zoomed', view.scale !== 1 || view.x !== 0 || view.y !== 0)
    },
  })
  const expandButton = bar.querySelector<HTMLElement>('[data-action="expand"]')

  const onClick = (event: MouseEvent) => {
    const action = (event.target as Element).closest<HTMLElement>('[data-action]')?.dataset.action
    if (action === 'in') panZoom.zoom(STEP, undefined, undefined, true)
    else if (action === 'out') panZoom.zoom(1 / STEP, undefined, undefined, true)
    else if (action === 'reset') panZoom.set({ scale: 1, x: 0, y: 0 }, true)
    else if (action === 'expand') openLightbox(svg, expandButton)
  }
  const onDoubleClick = (event: MouseEvent) => {
    if ((event.target as Element).closest('.nixcafe-diagram-toolbar')) return
    openLightbox(svg, expandButton)
  }

  const detach = panZoom.attach()
  bar.addEventListener('click', onClick)
  container.addEventListener('dblclick', onDoubleClick)

  return () => {
    detach()
    container.removeEventListener('dblclick', onDoubleClick)
    bar.remove()
    svg.style.transform = ''
    svg.style.transition = ''
    svg.style.transformOrigin = ''
    container.classList.remove('is-zoomed')
    container.removeAttribute(MARK)
  }
}

/**
 * Enhances every current and future Mermaid diagram in `root`, following client-side
 * route changes through a MutationObserver. Returns a cleanup function.
 */
export function installDiagramZoom(root: ParentNode & Node = document.body) {
  const active = new Map<HTMLElement, () => void>()

  const sync = () => {
    for (const [container, dispose] of active) {
      if (!container.isConnected) {
        dispose()
        active.delete(container)
      }
    }
    for (const container of root.querySelectorAll<HTMLElement>(`${DIAGRAM}:not([${MARK}])`)) {
      const dispose = enhance(container)
      if (dispose) active.set(container, dispose)
    }
  }

  let frame = 0
  const observer = new MutationObserver(() => {
    if (frame) return
    frame = requestAnimationFrame(() => {
      frame = 0
      sync()
    })
  })
  observer.observe(root, { childList: true, subtree: true })
  sync()

  return () => {
    observer.disconnect()
    cancelAnimationFrame(frame)
    closeLightbox?.()
    for (const dispose of active.values()) dispose()
    active.clear()
  }
}

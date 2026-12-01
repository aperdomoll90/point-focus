import { ZoomEngine } from './ZoomEngine'
import { clampZoomScale, getElementCenter } from './geometry'
import { CLOSE_ICON_SVG, FALLBACK_IMAGE_SVG } from './icons'
import type { IInteractionType, IMoveType, IPositionProps, IZoomType } from './types'

export const POINT_FOCUS_TAG = 'point-focus-image'

const OBSERVED_ATTRIBUTES = ['src', 'zoom-src', 'alt', 'zoom-scale', 'move-type', 'fade-duration', 'container-label', 'close-label'] as const

export interface IPointFocusZoomDetailProps {
  at: { x: number; y: number }
  method: IInteractionType
}

export interface IPointFocusCloseDetailProps {
  triggeredBy: IInteractionType
}

const BaseElement: typeof HTMLElement = typeof HTMLElement === 'undefined' ? (class {} as typeof HTMLElement) : HTMLElement

export class PointFocusImage extends BaseElement {
  static get observedAttributes(): readonly string[] {
    return OBSERVED_ATTRIBUTES
  }

  private readonly engine = new ZoomEngine({ onPosition: position => this.applyPosition(position) })
  private listeners: AbortController | null = null
  private figure: HTMLElement | null = null
  private baseImage: HTMLImageElement | null = null
  private zoomImage: HTMLImageElement | null = null
  private closeButton: HTMLButtonElement | null = null
  private placeholder: HTMLElement | null = null
  private zoomed = false
  private suppressNextClick = false
  private pendingZoom: (() => void) | null = null
  private customErrorHtml: string | null = null

  get isZoomed(): boolean {
    return this.zoomed
  }

  private get zoomScale(): number {
    return clampZoomScale(Number(this.getAttribute('zoom-scale') ?? 1) || 1)
  }

  private get moveType(): IMoveType {
    return this.getAttribute('move-type') === 'drag' ? 'drag' : 'follow'
  }

  private get zoomType(): IZoomType {
    return this.getAttribute('zoom-type') === 'hover' ? 'hover' : 'click'
  }

  private get altText(): string {
    return this.getAttribute('alt') ?? ''
  }

  connectedCallback(): void {
    try {
      if (!this.figure) this.render()
      this.bindEvents()
      if (this.hasAttribute('zoom-preload')) this.ensureZoomImage()
    } catch (error) {
      this.renderFallback()
      console.error('point-focus: could not start', error)
    }
  }

  disconnectedCallback(): void {
    this.listeners?.abort()
    this.listeners = null
    this.engine.destroy()
  }

  attributeChangedCallback(name: string, previous: string | null, next: string | null): void {
    if (!this.figure || previous === next) return
    if (name === 'src' && this.baseImage) this.baseImage.src = next ?? ''
    if (name === 'zoom-src' && this.zoomImage) this.zoomImage.src = next ?? this.getAttribute('src') ?? ''
    if (name === 'alt') this.syncAltText()
    if (name === 'move-type') this.figure.dataset.movetype = this.moveType
    if (name === 'fade-duration') this.syncFadeDuration()
    if (name === 'container-label') this.figure.setAttribute('aria-label', next ?? 'Zoomable image')
    if (name === 'close-label' && this.closeButton) this.closeButton.setAttribute('aria-label', next ?? 'Zoom out')
  }

  zoomIn(pageX?: number, pageY?: number, method: IInteractionType = 'external'): void {
    if (!this.figure || this.zoomed) return
    const point = pageX === undefined || pageY === undefined ? getElementCenter(this.figure) : { x: pageX, y: pageY }
    const image = this.ensureZoomImage()

    const open = () => {
      this.pendingZoom = null
      this.engine.measure(this.figure, { width: image.naturalWidth, height: image.naturalHeight }, this.zoomScale)
      this.setZoomed(true)
      this.engine.startFollow(point.x, point.y, this.figure)
      this.emit<IPointFocusZoomDetailProps>('pf-zoom', { at: point, method })
      setTimeout(() => this.closeButton?.focus(), 0)
    }

    if (image.complete && image.naturalWidth > 0) {
      open()
    } else {
      this.pendingZoom = open
      this.setPlaceholder('loading')
    }
  }

  zoomOut(method: IInteractionType = 'external'): void {
    this.pendingZoom = null
    if (!this.zoomed) return
    this.setZoomed(false)
    this.engine.reset()
    this.emit<IPointFocusCloseDetailProps>('pf-close', { triggeredBy: method })
  }

  private render(): void {
    const template = this.querySelector('template[data-error]')
    if (template instanceof HTMLTemplateElement) this.customErrorHtml = template.innerHTML

    const figure = document.createElement('figure')
    figure.className = 'c-point-focus'
    figure.setAttribute('role', 'group')
    figure.tabIndex = 0
    figure.dataset.movetype = this.moveType
    figure.setAttribute('aria-label', this.getAttribute('container-label') ?? 'Zoomable image')

    const baseImage = document.createElement('img')
    baseImage.className = 'c-point-focus__img'
    baseImage.dataset.hidden = 'false'
    baseImage.draggable = false
    baseImage.src = this.getAttribute('src') ?? ''

    const placeholder = document.createElement('div')
    placeholder.className = 'c-point-focus__placeholder'
    placeholder.innerHTML = '<span class="c-point-focus__loader"></span>'

    const closeButton = document.createElement('button')
    closeButton.type = 'button'
    closeButton.className = 'c-point-focus__button'
    closeButton.dataset.visible = 'false'
    closeButton.tabIndex = -1
    closeButton.setAttribute('aria-label', this.getAttribute('close-label') ?? 'Zoom out')
    closeButton.innerHTML = CLOSE_ICON_SVG
    if (this.hasAttribute('hide-close-button')) closeButton.hidden = true

    figure.append(baseImage, placeholder, closeButton)
    this.replaceChildren(figure)

    this.figure = figure
    this.baseImage = baseImage
    this.placeholder = placeholder
    this.closeButton = closeButton
    this.syncAltText()
    this.syncFadeDuration()

    if (baseImage.complete && baseImage.naturalWidth > 0) this.setPlaceholder('none')
  }

  private renderFallback(): void {
    const figure = document.createElement('figure')
    figure.className = 'c-point-focus'
    figure.innerHTML = FALLBACK_IMAGE_SVG
    this.replaceChildren(figure)
  }

  private ensureZoomImage(): HTMLImageElement {
    if (this.zoomImage) return this.zoomImage
    const image = document.createElement('img')
    image.className = 'c-point-focus__zoom-img'
    image.dataset.visible = 'false'
    image.draggable = false
    image.alt = `${this.altText} zoomed`
    image.src = this.getAttribute('zoom-src') ?? this.getAttribute('src') ?? ''
    image.style.transform = this.transformFor({ left: 0, top: 0 })
    this.figure?.insertBefore(image, this.closeButton)
    this.zoomImage = image
    this.bindZoomImageEvents(image)
    return image
  }

  private bindEvents(): void {
    if (!this.figure || !this.baseImage || !this.closeButton) return
    this.listeners?.abort()
    this.listeners = new AbortController()
    const { signal } = this.listeners
    const figure = this.figure

    this.baseImage.addEventListener('load', () => this.setPlaceholder(this.pendingZoom ? 'loading' : 'none'), { signal })
    this.baseImage.addEventListener('error', () => this.setPlaceholder('error'), { signal })

    figure.addEventListener('click', event => this.handleClick(event), { signal })
    figure.addEventListener('keydown', event => this.handleKeyDown(event), { signal })
    figure.addEventListener('focusin', () => this.ensureZoomImage(), { signal })
    figure.addEventListener(
      'pointerenter',
      event => {
        if (event.pointerType !== 'mouse') return
        this.ensureZoomImage()
        if (this.zoomType === 'hover') this.zoomIn(event.pageX, event.pageY, 'hover')
      },
      { signal }
    )
    figure.addEventListener(
      'pointerleave',
      event => {
        if (event.pointerType === 'mouse') this.zoomOut('hover')
      },
      { signal }
    )
    figure.addEventListener(
      'pointermove',
      event => {
        if (this.zoomed && this.moveType === 'follow' && !this.engine.isDragging) this.engine.follow(event.pageX, event.pageY)
      },
      { signal }
    )

    this.closeButton.addEventListener(
      'click',
      event => {
        event.stopPropagation()
        this.zoomOut('click')
        figure.focus()
      },
      { signal }
    )

    if (this.zoomImage) this.bindZoomImageEvents(this.zoomImage)
  }

  private bindZoomImageEvents(image: HTMLImageElement): void {
    if (!this.listeners) return
    const { signal } = this.listeners

    image.addEventListener(
      'load',
      () => {
        if (this.pendingZoom) {
          this.setPlaceholder('none')
          this.pendingZoom()
        }
      },
      { signal }
    )
    image.addEventListener(
      'error',
      () => {
        this.pendingZoom = null
        this.setPlaceholder('error')
      },
      { signal }
    )
    image.addEventListener(
      'pointerdown',
      event => {
        if (!this.zoomed || this.moveType !== 'drag' || this.hasAttribute('disable-drag')) return
        event.preventDefault()
        image.setPointerCapture?.(event.pointerId)
        this.engine.beginDrag(event.pageX, event.pageY)
        this.emit('pf-drag-start', { start: { x: event.pageX, y: event.pageY }, source: event.pointerType })
      },
      { signal }
    )
    image.addEventListener('pointermove', event => this.engine.moveDrag(event.pageX, event.pageY), { signal })
    const finishDrag = () => {
      const result = this.engine.endDrag(!this.hasAttribute('disable-inertia'))
      if (!result) return
      if (result.moved) this.suppressNextClick = true
      this.emit('pf-drag-end', { velocity: result.velocity, final: result.final })
    }
    image.addEventListener('pointerup', finishDrag, { signal })
    image.addEventListener('pointercancel', finishDrag, { signal })
  }

  private handleClick(event: MouseEvent): void {
    if (this.suppressNextClick) {
      this.suppressNextClick = false
      return
    }
    if (this.zoomed) {
      if (this.hasAttribute('click-to-zoom-out')) this.zoomOut('click')
      return
    }
    this.zoomIn(event.pageX, event.pageY, 'click')
  }

  private handleKeyDown(event: KeyboardEvent): void {
    if ((event.key === 'Enter' || event.key === ' ') && !this.zoomed && event.target === this.figure) {
      event.preventDefault()
      this.zoomIn(undefined, undefined, 'keyboard')
      return
    }
    if (event.key === 'Escape' && this.zoomed) {
      event.preventDefault()
      this.zoomOut('keyboard')
      this.figure?.focus()
    }
  }

  private setZoomed(zoomed: boolean): void {
    this.zoomed = zoomed
    const state = String(zoomed)
    if (this.figure) this.figure.dataset.zoomed = state
    if (this.baseImage) this.baseImage.dataset.hidden = state
    if (this.zoomImage) this.zoomImage.dataset.visible = state
    if (this.closeButton) {
      this.closeButton.dataset.visible = state
      this.closeButton.tabIndex = zoomed ? 0 : -1
    }
  }

  private setPlaceholder(state: 'none' | 'loading' | 'error'): void {
    if (!this.placeholder) return
    this.placeholder.hidden = state === 'none'
    this.placeholder.dataset.state = state
    if (state === 'loading') this.placeholder.innerHTML = '<span class="c-point-focus__loader"></span>'
    if (state === 'error') {
      this.placeholder.innerHTML = this.customErrorHtml ?? FALLBACK_IMAGE_SVG
    }
  }

  private syncAltText(): void {
    if (this.baseImage) this.baseImage.alt = this.altText
    if (this.zoomImage) this.zoomImage.alt = `${this.altText} zoomed`
  }

  private syncFadeDuration(): void {
    const duration = Number(this.getAttribute('fade-duration') ?? 150)
    this.figure?.style.setProperty('--fade-duration', `${Number.isFinite(duration) ? duration : 150}ms`)
  }

  private transformFor({ left, top }: IPositionProps): string {
    return `translate(${left}px, ${top}px) scale(${this.zoomScale})`
  }

  private applyPosition(position: IPositionProps): void {
    if (this.zoomImage) this.zoomImage.style.transform = this.transformFor(position)
  }

  private emit<TDetail>(name: string, detail: TDetail): void {
    this.dispatchEvent(new CustomEvent<TDetail>(name, { detail, bubbles: true }))
  }
}

export function definePointFocus(tagName: string = POINT_FOCUS_TAG): void {
  if (typeof customElements === 'undefined' || customElements.get(tagName)) return
  customElements.define(tagName, PointFocusImage)
}

import { axe } from 'jest-axe'
import { PointFocusImage, definePointFocus } from './PointFocusImage'

class TestPointerEvent extends MouseEvent {
  readonly pointerId: number
  readonly pointerType: string
  constructor(type: string, init: PointerEventInit = {}) {
    super(type, init)
    this.pointerId = init.pointerId ?? 1
    this.pointerType = init.pointerType ?? 'mouse'
  }
}

function fire(target: Element, type: string, pageX = 0, pageY = 0, pointerType = 'mouse') {
  const event = type.startsWith('pointer') ? new TestPointerEvent(type, { bubbles: true, pointerType }) : new MouseEvent(type, { bubbles: true, detail: 1 })
  Object.defineProperty(event, 'pageX', { value: pageX })
  Object.defineProperty(event, 'pageY', { value: pageY })
  target.dispatchEvent(event)
}

function mount(attributes: Record<string, string> = {}): PointFocusImage {
  const element = document.createElement('point-focus-image') as PointFocusImage
  element.setAttribute('src', '/base.jpg')
  element.setAttribute('alt', 'A boat')
  Object.entries(attributes).forEach(([name, value]) => element.setAttribute(name, value))
  document.body.append(element)
  return element
}

const parts = (element: PointFocusImage) => ({
  figure: element.querySelector<HTMLElement>('.c-point-focus')!,
  zoomImage: element.querySelector<HTMLImageElement>('.c-point-focus__zoom-img')!,
  closeButton: element.querySelector<HTMLButtonElement>('.c-point-focus__button')!,
  placeholder: element.querySelector<HTMLElement>('.c-point-focus__placeholder')!,
})

function translateOf(image: HTMLImageElement) {
  const match = /translate\((-?[\d.]+)px, (-?[\d.]+)px\)/.exec(image.style.transform)
  return match ? { left: Number(match[1]), top: Number(match[2]) } : null
}

function loadZoomImage(image: HTMLImageElement) {
  Object.defineProperty(image, 'complete', { configurable: true, get: () => true })
  image.dispatchEvent(new Event('load'))
}

beforeAll(() => {
  definePointFocus()
})

beforeEach(() => {
  jest.useFakeTimers()
  jest.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(
    () => ({ left: 0, top: 0, width: 100, height: 100, right: 100, bottom: 100, x: 0, y: 0, toJSON: () => ({}) }) as DOMRect
  )
  Object.defineProperty(HTMLImageElement.prototype, 'naturalWidth', { configurable: true, get: () => 200 })
  Object.defineProperty(HTMLImageElement.prototype, 'naturalHeight', { configurable: true, get: () => 200 })
})

afterEach(() => {
  document.body.innerHTML = ''
  jest.useRealTimers()
  jest.restoreAllMocks()
})

describe('<point-focus-image>', () => {
  it('has no accessibility violations', async () => {
    jest.useRealTimers()
    const element = mount({ 'zoom-preload': '' })
    expect(await axe(element)).toHaveNoViolations()
  })

  it('matches the snapshot', () => {
    const element = mount({ 'zoom-src': '/zoom.jpg', 'zoom-preload': '' })
    expect(element).toMatchSnapshot()
  })

  it('zooms in on click, follows the pointer, and focuses the close button', () => {
    const element = mount()
    const onZoom = jest.fn()
    element.addEventListener('pf-zoom', event => onZoom((event as CustomEvent).detail))
    const { figure } = parts(element)
    fire(figure, 'pointerenter')
    loadZoomImage(parts(element).zoomImage)
    fire(figure, 'click', 50, 50)
    jest.runOnlyPendingTimers()

    const { zoomImage, closeButton } = parts(element)
    expect(zoomImage.dataset.visible).toBe('true')
    expect(translateOf(zoomImage)).toEqual({ left: -50, top: -50 })
    expect(document.activeElement).toBe(closeButton)
    expect(onZoom).toHaveBeenCalledWith({ at: { x: 50, y: 50 }, method: 'click' })

    fire(figure, 'pointermove', 500, -20)
    expect(translateOf(zoomImage)).toEqual({ left: -100, top: 0 })
  })

  it('waits for the zoom image before zooming, showing the loader meanwhile', () => {
    const element = mount()
    const { figure } = parts(element)
    fire(figure, 'click', 10, 10)
    expect(parts(element).zoomImage.dataset.visible).toBe('false')
    expect(parts(element).placeholder.hidden).toBe(false)
    loadZoomImage(parts(element).zoomImage)
    expect(parts(element).zoomImage.dataset.visible).toBe('true')
    expect(parts(element).placeholder.hidden).toBe(true)
  })

  it('zooms with Enter and closes with Escape, returning focus', () => {
    const element = mount({ 'zoom-preload': '' })
    loadZoomImage(parts(element).zoomImage)
    const { figure } = parts(element)
    figure.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }))
    expect(element.isZoomed).toBe(true)
    figure.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
    expect(element.isZoomed).toBe(false)
    expect(document.activeElement).toBe(figure)
  })

  it('keeps the close button out of the tab order until zoomed', () => {
    const element = mount({ 'zoom-preload': '' })
    loadZoomImage(parts(element).zoomImage)
    expect(parts(element).closeButton.tabIndex).toBe(-1)
    element.zoomIn()
    expect(parts(element).closeButton.tabIndex).toBe(0)
  })

  it('drags, clamps, and stays put after a slow release without zooming out', () => {
    const element = mount({ 'move-type': 'drag', 'click-to-zoom-out': '' })
    const { figure } = parts(element)
    fire(figure, 'pointerenter')
    loadZoomImage(parts(element).zoomImage)
    fire(figure, 'click', 0, 0)
    const { zoomImage } = parts(element)

    fire(zoomImage, 'pointerdown', 50, 50)
    fire(zoomImage, 'pointermove', 30, 40)
    expect(translateOf(zoomImage)).toEqual({ left: -20, top: -10 })
    fire(zoomImage, 'pointermove', -500, -500)
    expect(translateOf(zoomImage)).toEqual({ left: -100, top: -100 })
    fire(zoomImage, 'pointerup', -500, -500)
    fire(zoomImage, 'click', -500, -500)
    jest.advanceTimersByTime(500)

    expect(element.isZoomed).toBe(true)
    expect(translateOf(zoomImage)).toEqual({ left: -100, top: -100 })
  })

  it('does not close on touch pointer leave', () => {
    const element = mount({ 'zoom-preload': '' })
    loadZoomImage(parts(element).zoomImage)
    element.zoomIn(10, 10)
    fire(parts(element).figure, 'pointerleave', 0, 0, 'touch')
    expect(element.isZoomed).toBe(true)
    fire(parts(element).figure, 'pointerleave', 0, 0, 'mouse')
    expect(element.isZoomed).toBe(false)
  })

  it('shows the fallback image when the zoom image fails', () => {
    const element = mount({ 'zoom-preload': '' })
    parts(element).zoomImage.dispatchEvent(new Event('error'))
    expect(element.querySelector('.c-fp-fallback-image')).not.toBeNull()
  })

  it('shows custom error markup from a template', () => {
    const element = document.createElement('point-focus-image') as PointFocusImage
    element.setAttribute('src', '/base.jpg')
    element.setAttribute('zoom-preload', '')
    element.innerHTML = '<template data-error><p>Zoom unavailable</p></template>'
    document.body.append(element)
    parts(element).zoomImage.dispatchEvent(new Event('error'))
    expect(element.textContent).toContain('Zoom unavailable')
  })

  it('emits pf-close with the trigger', () => {
    const element = mount({ 'zoom-preload': '' })
    loadZoomImage(parts(element).zoomImage)
    const onClose = jest.fn()
    element.addEventListener('pf-close', event => onClose((event as CustomEvent).detail))
    element.zoomIn()
    parts(element).closeButton.click()
    expect(onClose).toHaveBeenCalledWith({ triggeredBy: 'click' })
  })
})

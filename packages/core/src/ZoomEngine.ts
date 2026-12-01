import { EMPTY_BOUNDS, calculateDragPosition, clampToBounds, getBounds, getOffsets, getRatios } from './geometry'
import type { IBoundsProps, IClampBoundsProps, ICoordinateProps, IDimensionsProps, IDragResultProps, IPointerSampleProps, IPositionProps, IVelocityProps } from './types'

const FRAME_SECONDS = 1 / 60
const DRAG_THRESHOLD_PX = 3

export interface IZoomEngineOptionsProps {
  onPosition: (position: IPositionProps) => void
  friction?: number
  minVelocity?: number
  now?: () => number
}

export class ZoomEngine {
  private readonly onPosition: (position: IPositionProps) => void
  private readonly friction: number
  private readonly minVelocity: number
  private readonly now: () => number

  private bounds: IBoundsProps = { ...EMPTY_BOUNDS }
  private ratios: ICoordinateProps = { x: 0, y: 0 }
  private pageOffsets: ICoordinateProps = { x: 0, y: 0 }
  private dragOffsets: ICoordinateProps = { x: 0, y: 0 }
  private dragOrigin: ICoordinateProps = { x: 0, y: 0 }
  private previousSample: IPointerSampleProps | null = null
  private lastSample: IPointerSampleProps | null = null
  private frameId: number | null = null
  private dragging = false
  private dragMoved = false
  private current: IPositionProps = { left: 0, top: 0 }

  constructor({ onPosition, friction = 0.95, minVelocity = 10, now = () => Date.now() }: IZoomEngineOptionsProps) {
    this.onPosition = onPosition
    this.friction = friction
    this.minVelocity = minVelocity
    this.now = now
  }

  get position(): IPositionProps {
    return { ...this.current }
  }

  get isDragging(): boolean {
    return this.dragging
  }

  get containerBounds(): IBoundsProps {
    return { ...this.bounds }
  }

  measure(container: Element | null, natural: IDimensionsProps, zoomScale: number): void {
    this.bounds = getBounds(container)
    this.ratios = getRatios(this.bounds, natural, zoomScale)
  }

  startFollow(pageX: number, pageY: number, container: Element | null): void {
    if (typeof window === 'undefined' || !container) {
      this.bounds = { ...EMPTY_BOUNDS }
      this.pageOffsets = { x: 0, y: 0 }
      this.setPosition({ left: 0, top: 0 })
      return
    }
    this.bounds = getBounds(container)
    this.pageOffsets = getOffsets(window.scrollX, window.scrollY, -this.bounds.left, -this.bounds.top)
    this.follow(pageX, pageY)
  }

  follow(pageX: number, pageY: number): void {
    const { left, top } = calculateDragPosition(pageX, pageY, this.pageOffsets)
    const clamped = clampToBounds(left, top, { minLeft: 0, maxLeft: this.bounds.width, minTop: 0, maxTop: this.bounds.height })
    this.setPosition({ left: clamped.left * -this.ratios.x, top: clamped.top * -this.ratios.y })
  }

  beginDrag(pageX: number, pageY: number): void {
    this.cancelInertia()
    this.dragging = true
    this.dragMoved = false
    this.dragOrigin = { x: pageX, y: pageY }
    this.dragOffsets = getOffsets(pageX, pageY, this.current.left, this.current.top)
    this.previousSample = null
    this.lastSample = null
  }

  moveDrag(pageX: number, pageY: number): void {
    if (!this.dragging) return
    this.previousSample = this.lastSample
    this.lastSample = { x: pageX, y: pageY, time: this.now() }
    if (Math.hypot(pageX - this.dragOrigin.x, pageY - this.dragOrigin.y) > DRAG_THRESHOLD_PX) {
      this.dragMoved = true
    }
    const { left, top } = calculateDragPosition(pageX, pageY, this.dragOffsets)
    this.setPosition(clampToBounds(left, top, this.dragLimits()))
  }

  endDrag(withInertia: boolean): IDragResultProps | null {
    if (!this.dragging) return null
    this.dragging = false
    const velocity = this.releaseVelocity()
    const final = { x: this.current.left, y: this.current.top }
    if (withInertia) this.startInertia(velocity)
    return { velocity, final, moved: this.dragMoved }
  }

  reset(): void {
    this.cancelInertia()
    this.dragging = false
    this.dragMoved = false
    this.previousSample = null
    this.lastSample = null
    this.setPosition({ left: 0, top: 0 })
  }

  destroy(): void {
    this.cancelInertia()
    this.dragging = false
  }

  private dragLimits(): IClampBoundsProps {
    return {
      minLeft: this.bounds.width * -this.ratios.x,
      maxLeft: 0,
      minTop: this.bounds.height * -this.ratios.y,
      maxTop: 0,
    }
  }

  private releaseVelocity(): IVelocityProps {
    const last = this.lastSample
    const previous = this.previousSample
    if (!last || !previous) return { vx: 0, vy: 0 }
    const seconds = (last.time - previous.time) / 1000
    if (seconds <= 0) return { vx: 0, vy: 0 }
    return { vx: (last.x - previous.x) / seconds, vy: (last.y - previous.y) / seconds }
  }

  private startInertia(initial: IVelocityProps): void {
    const limits = this.dragLimits()
    let { vx, vy } = initial
    let { left, top } = this.current

    const step = () => {
      vx *= this.friction
      vy *= this.friction
      left += vx * FRAME_SECONDS
      top += vy * FRAME_SECONDS
      const clamped = clampToBounds(left, top, limits)
      this.setPosition(clamped)
      if (Math.abs(vx) > this.minVelocity || Math.abs(vy) > this.minVelocity) {
        this.frameId = requestAnimationFrame(step)
      } else {
        this.frameId = null
      }
    }

    this.frameId = requestAnimationFrame(step)
  }

  private cancelInertia(): void {
    if (this.frameId !== null) {
      cancelAnimationFrame(this.frameId)
      this.frameId = null
    }
  }

  private setPosition(position: IPositionProps): void {
    this.current = position
    this.onPosition(position)
  }
}

import type { IBoundsProps, IClampBoundsProps, ICoordinateProps, IDimensionsProps, IPagePointProps, IPositionProps } from './types'

export const EMPTY_BOUNDS: IBoundsProps = { left: 0, top: 0, width: 0, height: 0 }

export function isTouchEvent(event: object): boolean {
  return 'touches' in event
}

export function getPageCoords(source: object, fallbackElement?: Element | null): ICoordinateProps {
  const event = source as IPagePointProps
  if (event.touches && event.touches.length > 0) {
    return { x: event.touches[0].pageX, y: event.touches[0].pageY }
  }
  if (typeof event.pageX === 'number' && typeof event.pageY === 'number') {
    return { x: event.pageX, y: event.pageY }
  }
  if (fallbackElement) {
    return getElementCenter(fallbackElement)
  }
  return { x: 0, y: 0 }
}

export function getElementCenter(element: Element): ICoordinateProps {
  const rect = element.getBoundingClientRect()
  const scrollX = typeof window === 'undefined' ? 0 : window.scrollX
  const scrollY = typeof window === 'undefined' ? 0 : window.scrollY
  return { x: rect.left + scrollX + rect.width / 2, y: rect.top + scrollY + rect.height / 2 }
}

export function getOffsets(pageX: number, pageY: number, left: number, top: number): ICoordinateProps {
  return { x: pageX - left, y: pageY - top }
}

export function getBounds(container: Element | null): IBoundsProps {
  if (!container) return { ...EMPTY_BOUNDS }
  const { left, top, width, height } = container.getBoundingClientRect()
  return { left, top, width, height }
}

export function getRatios(bounds: IDimensionsProps, natural: IDimensionsProps, zoomScale: number): ICoordinateProps {
  if (bounds.width === 0 || bounds.height === 0) return { x: 0, y: 0 }
  return {
    x: (natural.width * zoomScale - bounds.width) / bounds.width,
    y: (natural.height * zoomScale - bounds.height) / bounds.height,
  }
}

export function clampToBounds(left: number, top: number, bounds: IClampBoundsProps): IPositionProps {
  return {
    left: Math.max(Math.min(left, bounds.maxLeft), bounds.minLeft),
    top: Math.max(Math.min(top, bounds.maxTop), bounds.minTop),
  }
}

export function calculateDragPosition(pageX: number, pageY: number, offsets: ICoordinateProps): IPositionProps {
  return { left: pageX - offsets.x, top: pageY - offsets.y }
}

export function getScaledDimensions(image: HTMLImageElement | null, zoomScale: number): IDimensionsProps {
  if (!image || !image.naturalWidth || !image.naturalHeight) return { width: 0, height: 0 }
  return { width: image.naturalWidth * zoomScale, height: image.naturalHeight * zoomScale }
}

export function clampZoomScale(zoomScale: number): number {
  return Math.max(1, Math.min(zoomScale, 5))
}

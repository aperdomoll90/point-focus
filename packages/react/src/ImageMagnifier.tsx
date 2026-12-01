import React from 'react'
import { ZoomEngine, clampZoomScale, getPageCoords, isTouchEvent } from 'point-focus-core'
import { ZoomFallbackBoundary } from './utils/ZoomFallbackBoundary'
import { IImageMagnifierTypes, IInteractionTYpe, IZoomImageTypes, IZoomSessionProps } from './ImageMagnifier.types'

import BaseImage from './components/BaseImage'
import ZoomImage from './components/ZoomImage'
import { FallbackImage } from './assets/svgCollection'

const createSession = (): IZoomSessionProps => ({ onLoadCallback: null, wasDragging: false, lastMoveEvent: null, moveFrameId: null })

const ImageMagnifier = ({
  src,
  sources,
  width,
  height,
  zoomSrc,
  zoomScale = 1,
  zoomPreload,
  fadeDuration = 150,
  moveType = 'follow',
  zoomType = 'click',
  baseImageStyle,
  hideCloseButton,
  containerClassName,
  baseImageClassName,
  zoomImageClassName,
  closeButtonClassName,
  onMouseEnter,
  onZoomedMouseMove,
  onMouseLeave,
  onClickImage,
  onZoom,
  onClose,
  afterZoomImgLoaded,
  afterZoomOut,
  onBaseImageError,
  onZoomImageError,
  onDragStart,
  onDragEnd,
  alt,
  containerAriaLabel,
  closeButtonAriaLabel,
  zoomImageAriaLabel,
  tabIndex = 0,
  closeButtonContent,
  overlay,
  disableDrag,
  disableInertia,
  loadingPlaceholder,
  errorPlaceholder,
  clickToZoomOut = false,
  externalZoomState,
  setExternalZoomState,
  disableMobile,
  disableLoadingFallbacks,
  disableErrorFallbacks,
}: IImageMagnifierTypes) => {
  const containerRef = React.useRef<HTMLDivElement | null>(null)
  const closeButtonRef = React.useRef<HTMLButtonElement | null>(null)
  const zoomedImgRef = React.useRef<HTMLImageElement | null>(null)
  const sessionRef = React.useRef<IZoomSessionProps>(createSession())
  const engineRef = React.useRef<ZoomEngine | null>(null)
  if (!engineRef.current) {
    engineRef.current = new ZoomEngine({
      onPosition: ({ left, top }) => {
        if (zoomedImgRef.current) zoomedImgRef.current.style.transform = `translate(${left}px, ${top}px)  scale(${safeZoomScaleRef.current})`
      },
    })
  }
  const engine = engineRef.current

  const isControlled = externalZoomState !== undefined
  const [internalZoom, setInternalZoom] = React.useState(false)
  const isZoomed = isControlled ? externalZoomState : internalZoom

  const [isActive, setIsActive] = React.useState<boolean | undefined>(zoomPreload)
  const [isDragging, setIsDragging] = React.useState<boolean>(false)
  const [isFading, setIsFading] = React.useState<boolean>(false)

  const safeZoomScale = clampZoomScale(zoomScale)
  const safeZoomScaleRef = React.useRef(safeZoomScale)
  safeZoomScaleRef.current = safeZoomScale

  const updateZoomState = (val: boolean) => {
    if (isControlled) {
      setExternalZoomState?.(val)
    } else {
      setInternalZoom(val)
    }
  }

  const zoomIn = (pageX: number, pageY: number, method: IInteractionTYpe) => {
    updateZoomState(true)
    engine.startFollow(pageX, pageY, containerRef.current)
    onZoom?.({ at: { x: pageX, y: pageY }, method: method })

    setTimeout(() => {
      closeButtonRef.current?.focus()
    }, 0)
  }

  const zoomOut = () => {
    if (!zoomPreload) {
      setIsFading(true)
    }

    sessionRef.current.onLoadCallback = null
    sessionRef.current.wasDragging = false
    engine.reset()
    updateZoomState(false)
  }

  const handleDragStart = React.useCallback(
    (e: React.MouseEvent | React.TouchEvent) => {
      if (!isZoomed || disableDrag || (disableMobile && isTouchEvent(e))) return

      const { x, y } = getPageCoords(e)
      engine.beginDrag(x, y)
      setIsDragging(true)
      onDragStart?.({
        start: { x, y },
        source: isTouchEvent(e) ? 'touch' : 'mouse',
      })
    },
    [isZoomed, disableDrag, disableMobile, engine, onDragStart]
  )

  const handleDragMove = React.useCallback(
    (e: MouseEvent | TouchEvent) => {
      if (!engine.isDragging) return
      const { x, y } = getPageCoords(e)
      engine.moveDrag(x, y)
      if ('touches' in e) e.preventDefault?.()
    },
    [engine]
  )

  const handleDragEnd = React.useCallback(() => {
    const result = engine.endDrag(!disableInertia)
    if (!result) return
    setIsDragging(false)
    if (result.moved) sessionRef.current.wasDragging = true
    onDragEnd?.({ velocity: result.velocity, final: result.final })
  }, [engine, disableInertia, onDragEnd])

  const applyImageLoad = (el: HTMLImageElement) => {
    zoomedImgRef.current = el
    engine.measure(containerRef.current, { width: el.naturalWidth, height: el.naturalHeight }, safeZoomScale)

    if (sessionRef.current.onLoadCallback) {
      sessionRef.current.onLoadCallback()
      sessionRef.current.onLoadCallback = null
    }
  }

  const handleLoad = React.useCallback(
    (e: React.SyntheticEvent<HTMLImageElement>) => {
      applyImageLoad(e.currentTarget)
      afterZoomImgLoaded?.()
    },
    [applyImageLoad, afterZoomImgLoaded]
  )

  const handleClose = React.useCallback(
    (method: IInteractionTYpe) => {
      onClose?.({ triggeredBy: method })
      zoomOut()
    },
    [onClose, zoomOut]
  )

  const handleClick = React.useCallback(
    (e: React.MouseEvent | React.TouchEvent, method: IInteractionTYpe) => {
      if (disableMobile && isTouchEvent(e)) return

      const { x, y } = getPageCoords(e)
      onClickImage?.({ x, y, source: isTouchEvent(e) ? 'touch' : 'mouse' })

      if (sessionRef.current.wasDragging) {
        sessionRef.current.wasDragging = false
        return
      }

      if (isZoomed) {
        if (clickToZoomOut) {
          handleClose(method)
        }
        return
      } // is important to keep it to avoid issues when dragging the image with the animation

      if (zoomedImgRef.current) {
        applyImageLoad(zoomedImgRef.current)
        zoomIn(x, y, method)
      } else {
        sessionRef.current.onLoadCallback = () => zoomIn(x, y, method)
      }
    },
    [disableMobile, isTouchEvent, getPageCoords, onClickImage, isZoomed, clickToZoomOut, handleClose, applyImageLoad, zoomIn]
  )

  const handleKeyDown = React.useCallback(
    (e: React.KeyboardEvent) => {
      if ((e.key === 'Enter' || e.key === ' ') && !isZoomed) {
        e.preventDefault()
        const { x, y } = getPageCoords(e, containerRef.current)
        const image = zoomedImgRef.current
        if (image && image.naturalWidth > 0) {
          applyImageLoad(image)
          zoomIn(x, y, 'keyboard')
        } else {
          setIsActive(true)
          sessionRef.current.onLoadCallback = () => zoomIn(x, y, 'keyboard')
        }
      }

      if (e.key === 'Escape' && isZoomed) {
        e.preventDefault()
        handleClose('keyboard')
      }
    },
    [isZoomed, getPageCoords, zoomIn, handleClose, applyImageLoad]
  )

  const handleFocus = React.useCallback(() => {
    setIsActive(true)
    setIsFading(false)
  }, [])

  const handleZoomLayerKeyDown = React.useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === 'Escape' && isZoomed) {
        e.preventDefault()
        handleClose('keyboard')
      }
    },
    [isZoomed, handleClose]
  )

  const throttledZoomedMouseMove = React.useCallback(
    (x: number, y: number, bounds: DOMRect) => {
      sessionRef.current.lastMoveEvent = { x, y, bounds }
      if (sessionRef.current.moveFrameId == null) {
        sessionRef.current.moveFrameId = window.requestAnimationFrame(() => {
          const evt = sessionRef.current.lastMoveEvent
          if (evt && onZoomedMouseMove) {
            onZoomedMouseMove(evt)
          }
          sessionRef.current.moveFrameId = null
        })
      }
    },
    [onZoomedMouseMove]
  )

  const handleMouseEnter = React.useCallback(
    (e: React.MouseEvent | React.TouchEvent) => {
      setIsActive(true)
      setIsFading(false)
      onMouseEnter?.({ source: isTouchEvent(e) ? 'touch' : 'mouse' })
      if (zoomType === 'hover' && !isZoomed && !(disableMobile && isTouchEvent(e))) {
        handleClick(e, 'hover')
      }
    },
    [setIsActive, setIsFading, onMouseEnter, zoomType, isZoomed, disableMobile, handleClick]
  )
  const handleMouseMove = React.useCallback(
    (e: React.MouseEvent | React.TouchEvent) => {
      if (moveType === 'follow' && isZoomed) {
        const { x, y } = getPageCoords(e)
        throttledZoomedMouseMove(x, y, engine.containerBounds as DOMRect)
        engine.follow(x, y)
      }
    },
    [moveType, isZoomed, throttledZoomedMouseMove, engine]
  )

  const handleMouseLeave = React.useCallback(
    (e: React.MouseEvent | React.TouchEvent) => {
      onMouseLeave?.({ source: isTouchEvent(e) ? 'touch' : 'mouse' })
      handleClose('hover')
    },
    [onMouseLeave, handleClose]
  )

  const handleFadeOut = React.useCallback(
    (e?: React.TransitionEvent<HTMLImageElement> | TransitionEvent, noTransition?: boolean) => {
      if (noTransition || (e && 'propertyName' in e && e.propertyName === 'opacity' && containerRef?.current?.contains(e.target as Node))) {
        if (!zoomPreload) {
          zoomedImgRef.current = null
          sessionRef.current = createSession()
          setIsActive(false)
        }
        setIsFading(false)
        afterZoomOut?.()
      }
    },
    [zoomPreload, setIsActive, setIsFading, afterZoomOut]
  )

  React.useEffect(() => {
    return () => {
      engine.destroy()
      if (sessionRef.current.moveFrameId != null) {
        cancelAnimationFrame(sessionRef.current.moveFrameId)
        sessionRef.current.moveFrameId = null
      }
    }
  }, [engine])

  React.useEffect(() => {
    if (isDragging && !disableDrag) {
      window.addEventListener('mousemove', handleDragMove)
      window.addEventListener('mouseup', handleDragEnd)
      window.addEventListener('touchmove', handleDragMove, { passive: false })
      window.addEventListener('touchend', handleDragEnd)
      return () => {
        window.removeEventListener('mousemove', handleDragMove)
        window.removeEventListener('mouseup', handleDragEnd)
        window.removeEventListener('touchmove', handleDragMove)
        window.removeEventListener('touchend', handleDragEnd)
      }
    }
  }, [isDragging, disableDrag, handleDragMove, handleDragEnd])

  const zoomImageProps: IZoomImageTypes = {
    src: zoomSrc || src,
    fadeDuration: fadeDuration,
    top: engine.position.top,
    left: engine.position.left,
    isZoomed,
    onLoad: handleLoad,
    onError: onZoomImageError,
    onDragStart: moveType === 'drag' && !disableDrag ? handleDragStart : undefined,
    onDragEnd: moveType === 'drag' && !disableDrag ? handleDragEnd : undefined,
    onTouchStart: handleDragStart,
    onTouchEnd: handleDragEnd,
    onClose: !hideCloseButton ? handleClose : undefined,
    onFadeOut: isFading ? handleFadeOut : undefined,
    closeButtonRef: closeButtonRef,
    zoomImageClassName: zoomImageClassName,
    closeButtonClassName: closeButtonClassName,
    alt: alt,
    closeButtonAriaLabel: closeButtonAriaLabel,
    zoomImageAriaLabel: zoomImageAriaLabel,
    onKeyDown: handleZoomLayerKeyDown,
    closeButtonContent: closeButtonContent,
    loadingPlaceholder: loadingPlaceholder,
    errorPlaceholder: errorPlaceholder,
    zoomScale: safeZoomScale,
    disableLoadingFallbacks: disableLoadingFallbacks,
    disableErrorFallbacks: disableErrorFallbacks,
  }

  const containerClass = ['c-point-focus', containerClassName].filter(Boolean).join(' ')

  return (
    <figure
      role='group'
      ref={containerRef}
      tabIndex={tabIndex}
      data-movetype={moveType}
      data-testid='pf-image-magnifier-container'
      aria-label={containerAriaLabel ?? 'Zoomable image'}
      className={containerClass}
      style={{ width: width, height: height }}
      onClick={e => handleClick(e, 'hover')}
      onTouchStart={e => {
        if (disableMobile) {
          e.preventDefault()
        }
      }}
      onKeyDown={handleKeyDown}
      onFocus={handleFocus}
      onMouseEnter={handleMouseEnter}
      onMouseMove={isZoomed ? handleMouseMove : undefined}
      onMouseLeave={handleMouseLeave}>
      <BaseImage
        src={src}
        alt={alt}
        sources={sources}
        width={width}
        height={height}
        baseImageStyle={baseImageStyle}
        baseImageClassName={baseImageClassName}
        fadeDuration={fadeDuration}
        isZoomed={isZoomed}
        onError={onBaseImageError}
        loadingPlaceholder={loadingPlaceholder}
        errorPlaceholder={errorPlaceholder}
        disableLoadingFallbacks={disableLoadingFallbacks}
        disableErrorFallbacks={disableErrorFallbacks}
      />
      {isActive && (
        <>
          {overlay && (
            <div className='c-point-focus__overlay' data-testid='pf-overlay'>
              {overlay}
            </div>
          )}
          <ZoomFallbackBoundary fallback={errorPlaceholder ?? <FallbackImage />}>
            <ZoomImage key={isZoomed && clickToZoomOut ? 'zoomed' : 'unzoomed'} ref={zoomedImgRef} {...zoomImageProps} />
          </ZoomFallbackBoundary>
        </>
      )}
    </figure>
  )
}

export default ImageMagnifier

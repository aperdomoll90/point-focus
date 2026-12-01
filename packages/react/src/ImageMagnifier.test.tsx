import React from 'react'
import { act, createEvent, fireEvent, render, screen } from '@testing-library/react'
import { axe } from 'jest-axe'
import ImageMagnifier from './index'

const CONTAINER_SIZE = 100
const NATURAL_SIZE = 200

function mockGeometry() {
  jest.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(
    () => ({ left: 0, top: 0, width: CONTAINER_SIZE, height: CONTAINER_SIZE, right: CONTAINER_SIZE, bottom: CONTAINER_SIZE, x: 0, y: 0, toJSON: () => ({}) }) as DOMRect
  )
  Object.defineProperty(HTMLImageElement.prototype, 'naturalWidth', { configurable: true, get: () => NATURAL_SIZE })
  Object.defineProperty(HTMLImageElement.prototype, 'naturalHeight', { configurable: true, get: () => NATURAL_SIZE })
}

type MouseEventName = 'click' | 'mouseMove' | 'mouseDown' | 'mouseUp' | 'mouseEnter'

function firePointer(target: Element | Window, name: MouseEventName, pageX: number, pageY: number) {
  const reactName = name === 'mouseEnter' ? 'mouseOver' : name
  const event = createEvent[reactName](target, { clientX: pageX, clientY: pageY })
  Object.defineProperty(event, 'pageX', { value: pageX })
  Object.defineProperty(event, 'pageY', { value: pageY })
  fireEvent(target, event)
}

function getZoomImage() {
  return screen.getByTestId('pf-zoom-image')
}

function getTranslate() {
  const match = /translate\((-?[\d.]+)px,\s*(-?[\d.]+)px\)/.exec(getZoomImage().style.transform)
  if (!match) throw new Error(`No translate in "${getZoomImage().style.transform}"`)
  return { left: Number(match[1]), top: Number(match[2]) }
}

function zoomAt(pageX: number, pageY: number) {
  const container = screen.getByTestId('pf-image-magnifier-container')
  fireEvent.mouseEnter(container)
  fireEvent.load(getZoomImage())
  firePointer(container, 'click', pageX, pageY)
}

beforeEach(() => {
  jest.useFakeTimers()
  mockGeometry()
})

afterEach(() => {
  jest.useRealTimers()
  jest.restoreAllMocks()
})

describe('ImageMagnifier', () => {
  it('has no accessibility violations', async () => {
    jest.useRealTimers()
    const { container } = render(<ImageMagnifier src='/base.jpg' alt='A boat' zoomPreload />)
    expect(await axe(container)).toHaveNoViolations()
  })

  it('matches the snapshot', () => {
    const { container } = render(<ImageMagnifier src='/base.jpg' zoomSrc='/zoom.jpg' alt='A boat' zoomPreload />)
    expect(container).toMatchSnapshot()
  })

  it('shows the loading placeholder until the base image loads', () => {
    render(<ImageMagnifier src='/base.jpg' alt='A boat' />)
    expect(screen.getByTestId('pf-base-loading')).toBeInTheDocument()
    fireEvent.load(screen.getByTestId('pf-base-image'))
    expect(screen.queryByTestId('pf-base-loading')).not.toBeInTheDocument()
  })

  it('zooms in on click and moves focus to the close button', () => {
    const onZoom = jest.fn()
    render(<ImageMagnifier src='/base.jpg' alt='A boat' onZoom={onZoom} />)
    zoomAt(50, 50)
    act(() => {
      jest.runOnlyPendingTimers()
    })
    expect(getZoomImage()).toHaveAttribute('data-visible', 'true')
    expect(screen.getByTestId('pf-close-button')).toHaveFocus()
    expect(onZoom).toHaveBeenCalledWith({ at: { x: 50, y: 50 }, method: 'hover' })
  })

  it('zooms immediately when clicked before the zoom image finished loading', () => {
    render(<ImageMagnifier src='/base.jpg' alt='A boat' />)
    const container = screen.getByTestId('pf-image-magnifier-container')
    fireEvent.mouseEnter(container)
    firePointer(container, 'click', 10, 10)
    expect(getZoomImage()).toHaveAttribute('data-visible', 'true')
  })

  it('zooms in with Enter and out with Escape', () => {
    const onClose = jest.fn()
    render(<ImageMagnifier src='/base.jpg' alt='A boat' zoomPreload onClose={onClose} />)
    const container = screen.getByTestId('pf-image-magnifier-container')
    fireEvent.keyDown(container, { key: 'Enter' })
    expect(getZoomImage()).toHaveAttribute('data-visible', 'true')
    fireEvent.keyDown(container, { key: 'Escape' })
    expect(getZoomImage()).toHaveAttribute('data-visible', 'false')
    expect(onClose).toHaveBeenCalledWith({ triggeredBy: 'keyboard' })
  })

  it('zooms with the keyboard without hovering first', () => {
    render(<ImageMagnifier src='/base.jpg' alt='A boat' />)
    const container = screen.getByTestId('pf-image-magnifier-container')
    act(() => container.focus())
    fireEvent.load(getZoomImage())
    fireEvent.keyDown(container, { key: 'Enter' })
    expect(getZoomImage()).toHaveAttribute('data-visible', 'true')
  })

  it('shows the close button instantly on zoom so it can take focus', () => {
    render(<ImageMagnifier src='/base.jpg' alt='A boat' fadeDuration={200} />)
    zoomAt(50, 50)
    expect(screen.getByTestId('pf-close-button').style.transition).toBe('opacity 200ms linear, visibility 0ms linear 0ms')
    fireEvent.click(screen.getByTestId('pf-close-button'))
    expect(screen.getByTestId('pf-close-button').style.transition).toBe('opacity 200ms linear, visibility 0ms linear 200ms')
  })

  it('closes from the close button', () => {
    const onClose = jest.fn()
    render(<ImageMagnifier src='/base.jpg' alt='A boat' onClose={onClose} />)
    zoomAt(50, 50)
    fireEvent.click(screen.getByTestId('pf-close-button'))
    expect(getZoomImage()).toHaveAttribute('data-visible', 'false')
    expect(onClose).toHaveBeenCalledWith({ triggeredBy: 'click' })
  })

  it('follows the pointer and clamps to the image edges', () => {
    render(<ImageMagnifier src='/base.jpg' alt='A boat' moveType='follow' />)
    zoomAt(50, 50)
    expect(getTranslate()).toEqual({ left: -50, top: -50 })

    const container = screen.getByTestId('pf-image-magnifier-container')
    firePointer(container, 'mouseMove', 500, 500)
    expect(getTranslate()).toEqual({ left: -100, top: -100 })

    firePointer(container, 'mouseMove', -20, -20)
    expect(getTranslate()).toEqual({ left: 0, top: 0 })
  })

  it('drags and clamps to the image edges', () => {
    render(<ImageMagnifier src='/base.jpg' alt='A boat' moveType='drag' disableInertia />)
    zoomAt(0, 0)
    expect(getTranslate()).toEqual({ left: 0, top: 0 })

    firePointer(getZoomImage(), 'mouseDown', 50, 50)
    firePointer(window, 'mouseMove', 30, 40)
    expect(getTranslate()).toEqual({ left: -20, top: -10 })

    firePointer(window, 'mouseMove', -500, -500)
    expect(getTranslate()).toEqual({ left: -100, top: -100 })
  })

  it('keeps gliding after a fast drag and stays inside the edges', () => {
    const now = jest.spyOn(Date, 'now')
    render(<ImageMagnifier src='/base.jpg' alt='A boat' moveType='drag' />)
    zoomAt(0, 0)

    now.mockReturnValue(1000)
    firePointer(getZoomImage(), 'mouseDown', 50, 50)
    firePointer(window, 'mouseMove', 45, 50)
    now.mockReturnValue(1010)
    firePointer(window, 'mouseMove', 40, 50)
    fireEvent.mouseUp(window)
    act(() => {
      jest.advanceTimersByTime(2000)
    })

    const { left, top } = getTranslate()
    expect(left).toBeLessThan(-10)
    expect(left).toBeGreaterThanOrEqual(-100)
    expect(top).toBe(0)
  })

  it('stays where the drag ended when released without momentum', () => {
    jest.spyOn(Date, 'now').mockReturnValue(1000)
    render(<ImageMagnifier src='/base.jpg' alt='A boat' moveType='drag' />)
    zoomAt(0, 0)

    firePointer(getZoomImage(), 'mouseDown', 50, 50)
    firePointer(window, 'mouseMove', 30, 30)
    fireEvent.mouseUp(window)
    act(() => {
      jest.advanceTimersByTime(500)
    })

    expect(getTranslate()).toEqual({ left: -20, top: -20 })
  })

  it('zooms on hover and closes on leave', () => {
    render(<ImageMagnifier src='/base.jpg' alt='A boat' zoomType='hover' zoomPreload />)
    const container = screen.getByTestId('pf-image-magnifier-container')
    fireEvent.load(getZoomImage())
    firePointer(container, 'mouseEnter', 10, 10)
    expect(getZoomImage()).toHaveAttribute('data-visible', 'true')
    fireEvent.mouseLeave(container)
    expect(getZoomImage()).toHaveAttribute('data-visible', 'false')
  })

  it('follows a controlled zoom state', () => {
    const setExternalZoomState = jest.fn()
    const { rerender } = render(
      <ImageMagnifier src='/base.jpg' alt='A boat' zoomPreload externalZoomState={false} setExternalZoomState={setExternalZoomState} />
    )
    fireEvent.load(getZoomImage())
    firePointer(screen.getByTestId('pf-image-magnifier-container'), 'click', 10, 10)
    expect(setExternalZoomState).toHaveBeenCalledWith(true)

    rerender(<ImageMagnifier src='/base.jpg' alt='A boat' zoomPreload externalZoomState setExternalZoomState={setExternalZoomState} />)
    expect(getZoomImage()).toHaveAttribute('data-visible', 'true')
  })

  it('stays zoomed after a drag when click-to-zoom-out is on', () => {
    render(<ImageMagnifier src='/base.jpg' alt='A boat' moveType='drag' clickToZoomOut disableInertia />)
    zoomAt(0, 0)
    firePointer(getZoomImage(), 'mouseDown', 50, 50)
    firePointer(window, 'mouseMove', 20, 20)
    firePointer(window, 'mouseUp', 20, 20)
    firePointer(screen.getByTestId('pf-image-magnifier-container'), 'click', 20, 20)
    expect(getZoomImage()).toHaveAttribute('data-visible', 'true')
  })

  it('shows the error placeholder when the zoom image fails', () => {
    render(<ImageMagnifier src='/base.jpg' alt='A boat' />)
    zoomAt(10, 10)
    fireEvent.error(getZoomImage())
    expect(screen.getByTestId('pf-zoom-error')).toBeInTheDocument()
  })
})

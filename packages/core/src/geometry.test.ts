import { clampToBounds, clampZoomScale, getOffsets, getPageCoords, getRatios } from './geometry'

describe('geometry', () => {
  it('clamps a position inside the bounds', () => {
    expect(clampToBounds(-500, 20, { minLeft: -100, maxLeft: 0, minTop: -100, maxTop: 0 })).toEqual({ left: -100, top: 0 })
  })

  it('computes how much larger the zoomed image is than its box', () => {
    expect(getRatios({ width: 100, height: 100 }, { width: 200, height: 300 }, 1)).toEqual({ x: 1, y: 2 })
  })

  it('returns zero ratios for an unmeasured box instead of Infinity', () => {
    expect(getRatios({ width: 0, height: 0 }, { width: 200, height: 200 }, 1)).toEqual({ x: 0, y: 0 })
  })

  it('reads page coordinates from touches first', () => {
    expect(getPageCoords({ pageX: 1, pageY: 2, touches: [{ pageX: 9, pageY: 8 }] })).toEqual({ x: 9, y: 8 })
  })

  it('subtracts offsets', () => {
    expect(getOffsets(50, 40, 10, 5)).toEqual({ x: 40, y: 35 })
  })

  it('limits zoom scale between 1 and 5', () => {
    expect([clampZoomScale(0), clampZoomScale(3), clampZoomScale(9)]).toEqual([1, 3, 5])
  })
})

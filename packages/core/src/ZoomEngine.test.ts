import { ZoomEngine } from './ZoomEngine'
import type { IPositionProps } from './types'

function makeContainer(size = 100): HTMLElement {
  const element = document.createElement('div')
  element.getBoundingClientRect = () => ({ left: 0, top: 0, width: size, height: size, right: size, bottom: size, x: 0, y: 0, toJSON: () => ({}) })
  return element
}

function setup() {
  let clock = 1000
  const positions: IPositionProps[] = []
  const engine = new ZoomEngine({ onPosition: position => positions.push(position), now: () => clock })
  const container = makeContainer()
  engine.measure(container, { width: 200, height: 200 }, 1)
  engine.startFollow(0, 0, container)
  return { engine, positions, advance: (ms: number) => (clock += ms) }
}

beforeEach(() => jest.useFakeTimers())
afterEach(() => jest.useRealTimers())

describe('ZoomEngine', () => {
  it('follows the pointer and clamps to the edges', () => {
    const { engine } = setup()
    engine.follow(50, 50)
    expect(engine.position).toEqual({ left: -50, top: -50 })
    engine.follow(900, -40)
    expect(engine.position).toEqual({ left: -100, top: -0 })
  })

  it('stays where the drag ended when released without momentum', () => {
    const { engine } = setup()
    engine.beginDrag(50, 50)
    engine.moveDrag(30, 30)
    engine.endDrag(true)
    jest.advanceTimersByTime(500)
    expect(engine.position).toEqual({ left: -20, top: -20 })
  })

  it('glides after a fast release and stays inside the edges', () => {
    const { engine, advance } = setup()
    engine.beginDrag(50, 50)
    engine.moveDrag(45, 50)
    advance(10)
    engine.moveDrag(40, 50)
    const result = engine.endDrag(true)
    expect(result?.velocity.vx).toBe(-500)
    jest.advanceTimersByTime(2000)
    expect(engine.position.left).toBeLessThan(-10)
    expect(engine.position.left).toBeGreaterThanOrEqual(-100)
  })

  it('ignores a second release so only one glide runs', () => {
    const { engine } = setup()
    engine.beginDrag(50, 50)
    engine.moveDrag(30, 30)
    expect(engine.endDrag(true)).not.toBeNull()
    expect(engine.endDrag(true)).toBeNull()
  })

  it('reports whether the drag actually moved', () => {
    const { engine } = setup()
    engine.beginDrag(50, 50)
    engine.moveDrag(51, 51)
    expect(engine.endDrag(false)?.moved).toBe(false)
    engine.beginDrag(50, 50)
    engine.moveDrag(20, 50)
    expect(engine.endDrag(false)?.moved).toBe(true)
  })

  it('stops a running glide when a new drag starts', () => {
    const { engine, advance } = setup()
    engine.beginDrag(50, 50)
    engine.moveDrag(45, 50)
    advance(10)
    engine.moveDrag(40, 50)
    engine.endDrag(true)
    engine.beginDrag(0, 0)
    const held = engine.position
    jest.advanceTimersByTime(1000)
    expect(engine.position).toEqual(held)
  })

  it('resets to the origin', () => {
    const { engine, positions } = setup()
    engine.follow(50, 50)
    engine.reset()
    expect(positions.at(-1)).toEqual({ left: 0, top: 0 })
  })
})

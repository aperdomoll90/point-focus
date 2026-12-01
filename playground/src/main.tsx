import React from 'react'
import { createRoot } from 'react-dom/client'
import ImageMagnifier from '@point-focus/react'
import { definePointFocus } from '@point-focus/core'
import './playground.css'

definePointFocus()

type IMoveTypeProps = 'follow' | 'drag'
type IZoomTypeProps = 'click' | 'hover'
type ISourceProps = 'react' | 'vanilla'

interface IOptionsProps {
  moveType: IMoveTypeProps
  zoomType: IZoomTypeProps
  zoomScale: number
  clickToZoomOut: boolean
  disableInertia: boolean
  zoomPreload: boolean
  brokenZoom: boolean
}

interface ILogEntryProps {
  id: number
  source: ISourceProps
  name: string
  detail: string
}

const IMAGE = { base: 'https://picsum.photos/id/1015/800/600', zoom: 'https://picsum.photos/id/1015/2400/1800' }
const BROKEN_ZOOM = '/does-not-exist.jpg'

interface IPointFocusAttributesProps {
  src?: string
  alt?: string
  'zoom-src'?: string
  'move-type'?: IMoveTypeProps
  'zoom-type'?: IZoomTypeProps
  'zoom-scale'?: string
  'click-to-zoom-out'?: string
  'disable-inertia'?: string
  'zoom-preload'?: string
}

declare module 'react' {
  namespace JSX {
    interface IntrinsicElements {
      'point-focus-image': React.DetailedHTMLProps<React.HTMLAttributes<HTMLElement>, HTMLElement> & IPointFocusAttributesProps
    }
  }
}

const flag = (on: boolean): string | undefined => (on ? '' : undefined)

function useEventLog() {
  const [entries, setEntries] = React.useState<ILogEntryProps[]>([])
  const nextId = React.useRef(0)
  const log = React.useCallback((source: ISourceProps, name: string, detail: unknown = '') => {
    const entry = { id: nextId.current++, source, name, detail: typeof detail === 'string' ? detail : JSON.stringify(detail) }
    setEntries(previous => [entry, ...previous].slice(0, 40))
  }, [])
  return { entries, log, clear: () => setEntries([]) }
}

function VanillaZoom({ options, onEvent }: { options: IOptionsProps; onEvent: (name: string, detail: unknown) => void }) {
  const ref = React.useRef<HTMLElement>(null)

  React.useEffect(() => {
    const element = ref.current
    if (!element) return
    const names = ['pf-zoom', 'pf-close', 'pf-drag-start', 'pf-drag-end']
    const handler = (event: Event) => onEvent(event.type, (event as CustomEvent).detail)
    names.forEach(name => element.addEventListener(name, handler))
    return () => names.forEach(name => element.removeEventListener(name, handler))
  }, [onEvent])

  return (
    <point-focus-image
      ref={ref}
      src={IMAGE.base}
      zoom-src={options.brokenZoom ? BROKEN_ZOOM : IMAGE.zoom}
      alt='Mountain lake'
      move-type={options.moveType}
      zoom-type={options.zoomType}
      zoom-scale={String(options.zoomScale)}
      click-to-zoom-out={flag(options.clickToZoomOut)}
      disable-inertia={flag(options.disableInertia)}
      zoom-preload={flag(options.zoomPreload)}
    />
  )
}

function Controls({ options, onChange }: { options: IOptionsProps; onChange: (next: IOptionsProps) => void }) {
  const set = <TKey extends keyof IOptionsProps>(key: TKey, value: IOptionsProps[TKey]) => onChange({ ...options, [key]: value })

  return (
    <fieldset className='c-playground-controls'>
      <legend className='c-playground-controls__legend'>Options (applied to both)</legend>
      <label className='c-playground-controls__field'>
        Move type
        <select value={options.moveType} onChange={event => set('moveType', event.target.value as IMoveTypeProps)}>
          <option value='follow'>follow</option>
          <option value='drag'>drag</option>
        </select>
      </label>
      <label className='c-playground-controls__field'>
        Zoom type
        <select value={options.zoomType} onChange={event => set('zoomType', event.target.value as IZoomTypeProps)}>
          <option value='click'>click</option>
          <option value='hover'>hover</option>
        </select>
      </label>
      <label className='c-playground-controls__field'>
        Zoom scale {options.zoomScale}
        <input type='range' min={1} max={5} step={0.5} value={options.zoomScale} onChange={event => set('zoomScale', Number(event.target.value))} />
      </label>
      {(['clickToZoomOut', 'disableInertia', 'zoomPreload', 'brokenZoom'] as const).map(key => (
        <label key={key} className='c-playground-controls__check'>
          <input type='checkbox' checked={options[key]} onChange={event => set(key, event.target.checked)} />
          {key}
        </label>
      ))}
    </fieldset>
  )
}

function Playground() {
  const [options, setOptions] = React.useState<IOptionsProps>({
    moveType: 'drag',
    zoomType: 'click',
    zoomScale: 1,
    clickToZoomOut: false,
    disableInertia: false,
    zoomPreload: false,
    brokenZoom: false,
  })
  const { entries, log, clear } = useEventLog()
  const logVanilla = React.useCallback((name: string, detail: unknown) => log('vanilla', name, detail), [log])
  const remountKey = JSON.stringify(options)

  return (
    <main className='c-playground'>
      <header className='c-playground__header'>
        <h1 className='c-playground__title'>point-focus playground</h1>
        <p className='c-playground__hint'>Same options on both. Try: drag then release slowly (should stay put), fling (should glide), Tab then Enter / Escape, hover out.</p>
      </header>

      <Controls options={options} onChange={setOptions} />

      <section className='c-playground__grid'>
        <article className='c-playground__panel'>
          <h2 className='c-playground__panel-title'>React (point-focus v2, on core)</h2>
          <div className='c-playground__stage'>
            <ImageMagnifier
              key={remountKey}
              src={IMAGE.base}
              zoomSrc={options.brokenZoom ? BROKEN_ZOOM : IMAGE.zoom}
              alt='Mountain lake'
              moveType={options.moveType}
              zoomType={options.zoomType}
              zoomScale={options.zoomScale}
              clickToZoomOut={options.clickToZoomOut}
              disableInertia={options.disableInertia}
              zoomPreload={options.zoomPreload}
              onZoom={detail => log('react', 'onZoom', detail)}
              onClose={detail => log('react', 'onClose', detail)}
              onDragStart={detail => log('react', 'onDragStart', detail)}
              onDragEnd={detail => log('react', 'onDragEnd', detail)}
            />
          </div>
        </article>

        <article className='c-playground__panel'>
          <h2 className='c-playground__panel-title'>Vanilla web component (@point-focus/core)</h2>
          <div className='c-playground__stage'>
            <VanillaZoom key={remountKey} options={options} onEvent={logVanilla} />
          </div>
        </article>
      </section>

      <section className='c-playground__log'>
        <div className='c-playground__log-header'>
          <h2 className='c-playground__panel-title'>Event log</h2>
          <button type='button' onClick={clear}>
            Clear
          </button>
        </div>
        <ol className='c-playground__log-list'>
          {entries.map(entry => (
            <li key={entry.id} className='c-playground__log-entry' data-source={entry.source}>
              <strong>{entry.source}</strong> {entry.name} <code>{entry.detail}</code>
            </li>
          ))}
        </ol>
      </section>
    </main>
  )
}

createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <Playground />
  </React.StrictMode>
)

# 🚀 point-focus

**point-focus** is a modern, highly customizable, and SSR-friendly React image magnifier and zoom component. Add intuitive zoom, drag, and pan capabilities to your images—ideal for product galleries, portfolios, or any app that demands detailed inspection. Designed with performance, accessibility, and developer experience in mind.

## ✨ Features

- **SSR Friendly** – Seamlessly compatible with Next.js, Gatsby, and other server-rendering frameworks.
- **Click, Hover, or Programmatic Zoom Activation** – Fully customizable interaction types.
- **Smooth Drag & Inertia** – Physics-based panning with momentum.
- **Responsive & Touch Ready** – Optimized for both desktop and mobile experiences.
- **Accessible** – Full ARIA support and keyboard navigation.
- **Custom Loading & Error UI** – Placeholders for both base and zoomed images.
- **External Zoom State Control** – Fully controlled or uncontrolled behavior.
- **Easy Styling:** Modern, modular CSS/SCSS for effortless customization.
- **Lightweight** – No external dependencies except React.

## Packages

Since 2.0 this repository is a monorepo with two packages built on one shared zoom engine. Install the one you need:

| Package              | Use it when                                                                | Size (gzip)                 |
|----------------------|----------------------------------------------------------------------------|-----------------------------|
| `@point-focus/react` | You build with React. Same API as 1.x.                                      | 7.6 KB, engine included     |
| `@point-focus/core`  | You need no framework: plain HTML, Shopify themes, Vue, Svelte, and so on.   | 4.2 KB as a drop-in script  |

Both are built from the same engine source, so drag, follow and inertia behave identically. Neither depends on the other.

> The unscoped `point-focus` package is the 1.x line. It stays installable but is deprecated in favor of `@point-focus/react`.

## 🛠️ Technologies

- **React** – Declarative UI
- **TypeScript** – Safer development
- **SCSS Modules** – Scoped styling

**Requirements:**

- React 17+
- Node.js with npm or yarn

## ⚙️ Installation

```bash
npm install @point-focus/react
# or
yarn add @point-focus/react
```

## 🚀 Usage

```tsx
import ImageMagnifier from '@point-focus/react'

function Example() {
  return <ImageMagnifier src='/images/sample.jpg' zoomSrc='/images/sample-large.jpg' moveType='drag' zoomType='click' alt='Image alt' zoomScale={2} />
}
```

## 🔧 Props Overview

| Prop                      | Type                     | Default      | Description                            |
| ----------------------    | ------------------------ | ------------ | -------------------------------------- |
| `src`                     | `string`                 | — (required) | Main image source                      |
| `zoomSrc`                 | `string`                 | `src`        | High-res zoom source                   |
| `sources`                 | `array`                  | —            | `<source>` tags for `<picture>`        |
| `width` / `height`        | `number`                 | —            | Container dimensions                   |
| `zoomScale`               | `number`                 | `1`          | Magnification ratio                    |
| `zoomPreload`             | `boolean`                | `false`      | Preload zoom image on mount            |
| `fadeDuration`            | `number`                 | `150`        | Animation duration in ms               |
| `moveType`                | `follow`, `drag`, `pinch`| `follow`     | Pan behavior during zoom               |
| `zoomType`                | `click`, `hover`         | `click`      | How zoom is activated                  |
| `clickToZoomOut`          | `boolean`                | `false`      | Allow clicking image to zoom out       |
| `hideCloseButton`         | `boolean`                | `false`      | Hide zoom-close button                 |
| `alt`                     | `string`                 | `''`         | Alt text for both images               |
| `tabIndex`                | `number`                 | `0`          | Keyboard navigation index              |
| `containerClassName`      | `string`                 | —            | Extra class for the wrapper            |
| `baseImageClassName`      | `string`                 | —            | Extra class for the base image         |
| `zoomImageClassName`      | `string`                 | —            | Extra class for zoom image             |
| `closeButtonClassName`    | `string`                 | —            | Custom class for close button          |
| `containerAriaLabel`      | `string`                 | —            | Accessibility label for container      |
| `zoomImageAriaLabel`      | `string`                 | —            | ARIA label for zoom image              |
| `closeButtonAriaLabel`    | `string`                 | —            | ARIA label for close button            |
| `closeButtonContent`      | `ReactNode`              | `X` icon     | Replace the default close icon         |
| `overlay`                 | `ReactNode`              | —            | Optional overlay inside zoom container |
| `loadingPlaceholder`      | `ReactNode`              | —            | Shown while zoom image loads           |
| `disableLoadingFallbacks` | `boolean`                | `false`      | Prevents/Disables loading fallbacks    |
| `errorPlaceholder`        | `ReactNode`              | —            | Shown if zoom image fails              |
| `disableErrorFallbacks`   | `boolean`                | `false`      | Prevents/Disables error fallbacks      |
| `externalZoomState`       | `boolean`                | —            | For controlled zoom state              |
| `setExternalZoomState`    | `(val: boolean) => void` | —            | Setter for external zoom state         |
| `onMouseEnter`            | `() => void`             | —            | Called on hover enter                  |
| `onMouseLeave`            | `() => void`             | —            | Called on hover leave                  |
| `onClickImage`            | `() => void`             | —            | Called when image is clicked           |
| `onZoom`                  | `() => void`             | —            | Called when zoom starts                |
| `onClose`                 | `() => void`             | —            | Called when zoom closes                |
| `afterZoomImgLoaded`      | `() => void`             | —            | Called when zoom image loads           |
| `afterZoomOut`            | `() => void`             | —            | Called after zoom exits                |
| `onBaseImageError`        | `() => void`             | —            | Called if base image fails to load     |
| `onZoomImageError`        | `() => void`             | —            | Called if zoom image fails to load     |
| `onDragStart`             | `() => void`             | —            | Called on drag start                   |
| `onDragEnd`               | `() => void`             | —            | Called on drag end                     |

## Without React: `@point-focus/core`

The core package ships a `<point-focus-image>` web component. It renders plain HTML (no shadow DOM), so the BEM classes below can be styled from any stylesheet.

### Install

```bash
npm install @point-focus/core
```

```ts
import { definePointFocus } from '@point-focus/core'
import '@point-focus/core/point-focus.css'

definePointFocus()
```

Or, with no build step, load the self-registering script and the stylesheet:

```html
<link rel="stylesheet" href="https://unpkg.com/@point-focus/core/dist/point-focus.css" />
<script src="https://unpkg.com/@point-focus/core/dist/point-focus.min.js" defer></script>
```

### Usage

```html
<point-focus-image src="/images/sample.jpg" zoom-src="/images/sample-large.jpg" alt="Image alt" move-type="drag" zoom-scale="2"></point-focus-image>
```

### Attributes

| Attribute            | Values             | Default          | Description                                  |
|----------------------|--------------------|------------------|----------------------------------------------|
| `src`                | URL                | required         | Main image source                            |
| `zoom-src`           | URL                | `src`            | High-res zoom source                         |
| `alt`                | text               | empty            | Alt text; the zoom image gets "`alt` zoomed" |
| `zoom-scale`         | 1 to 5             | `1`              | Magnification ratio                          |
| `move-type`          | `follow`, `drag`   | `follow`         | Pan behavior during zoom                     |
| `zoom-type`          | `click`, `hover`   | `click`          | How zoom is activated                        |
| `fade-duration`      | milliseconds       | `150`            | Fade in and out duration                     |
| `container-label`    | text               | `Zoomable image` | Accessible name of the container             |
| `close-label`        | text               | `Zoom out`       | Accessible name of the close button          |
| `zoom-preload`       | flag               | off              | Load the zoom image on mount                 |
| `click-to-zoom-out`  | flag               | off              | Clicking the zoomed image closes it          |
| `hide-close-button`  | flag               | off              | Hide the close button                        |
| `disable-drag`       | flag               | off              | Turn off dragging                            |
| `disable-inertia`    | flag               | off              | Stop immediately on release, no glide        |

### Events and methods

| Event           | `event.detail`                                  |
|-----------------|-------------------------------------------------|
| `pf-zoom`       | `{ at: { x, y }, method }`                      |
| `pf-close`      | `{ triggeredBy }`                               |
| `pf-drag-start` | `{ start: { x, y }, source }`                   |
| `pf-drag-end`   | `{ velocity: { vx, vy }, final: { x, y } }`     |

Methods: `element.zoomIn(pageX?, pageY?)`, `element.zoomOut()`, and the read-only `element.isZoomed`.

### Custom error content

Put a `<template data-error>` inside the element. Its content replaces the default fallback image when the zoom image fails to load.

```html
<point-focus-image src="/a.jpg" alt="A boat">
  <template data-error><p>Zoom unavailable</p></template>
</point-focus-image>
```

### Using the engine directly

`ZoomEngine` holds all the zoom math (follow, drag, inertia, clamping) with no DOM of its own. Use it to build an adapter for another framework: it reports every position through one `onPosition({ left, top })` callback.

## What's new in 2.0

### Fixed

- Releasing a drag without momentum no longer snaps the image back to where the drag started.
- With `clickToZoomOut`, finishing a drag no longer closes the zoom.
- Releasing over the image no longer starts two overlapping glide animations.
- Zooming with the keyboard centers correctly on a scrolled page.

### Changed

- Drag, follow and inertia run in the shared `@point-focus/core` engine. The image position is written straight to the element, so the component no longer re-renders on every animation frame.
- Class names are now plain BEM (`c-point-focus`, `c-point-focus__zoom-img`, and so on) instead of hashed CSS-module names, so they can be styled directly.
- The React package is now published as `@point-focus/react`.
- `react` and `react-dom` are peer dependencies only, and the package has no other dependencies.
- The stylesheet adds a visible keyboard focus outline and respects `prefers-reduced-motion`.

### Migrating from 1.x

1. Swap the package: `npm uninstall point-focus && npm install @point-focus/react`.
2. Change the import to `import ImageMagnifier from '@point-focus/react'`.
3. Props, callbacks and markup are unchanged. Only CSS that targeted the old hashed class names needs updating to the new BEM names.

## Development

```
packages/core     @point-focus/core: engine, web component, stylesheet
packages/react    @point-focus/react: the React component, with the core engine bundled in
playground        a page rendering both versions side by side
```

```bash
npm install
npm run dev        # playground at http://localhost:5174
npm test           # all tests (Jest, Testing Library, jest-axe)
npm run typecheck
npm run build      # builds core, then React
```

The playground runs from source, so edits reload live. A pre-commit hook runs the typecheck and tests, and GitHub Actions runs the typecheck, tests and build on every pull request.

## 🧭 Roadmap

### ✅ Already Implemented

- SSR support (Next.js, Gatsby)
- Click or hover zoom trigger
- Follow mouse or drag pan
- Inertia and momentum
- Touch & mobile compatibility
- Custom placeholders (loading/error)
- Close button toggle
- External zoom state (controlled usage)
- ARIA and keyboard support
- Custom class names for styling
- `picture` element support for responsive images
- Custom overlays, labels, and alt text
- Programmatic zoom positioning setup via `onLoadCallback`

### 🚧 Planned Features

- [ ] **Pinch-to-zoom** for touch devices
- [ ] **Zoom lens / magnifier glass** effect
- [ ] **Zoom on scroll / mouse wheel**
- [ ] **Double-click or double-tap to zoom**
- [ ] **Animated transitions with easing customization**
- [ ] **Programmatic zoom in/out methods**
- [ ] **Granular keyboard navigation**
- [ ] **Fallback UI for broken zoom images**
- [ ] **Built-in modal/lightbox integration**

## 🤝 Contributing

PRs and issues welcome!

1. Fork it
2. Create a branch (`git checkout -b feature/myFeature`)
3. Commit your changes
4. Push to your branch
5. Open a pull request

## 📄 License

MIT License.

## 📞 Contact

**Adrian Perdomo**  
GitHub: [aperdomoll90/point-focus](https://github.com/aperdomoll90/point-focus)

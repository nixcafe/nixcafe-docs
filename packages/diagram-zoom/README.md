# diagram-zoom

Zoom, pan, and a fullscreen viewer for the Mermaid diagrams that Vocs renders at build
time. Vocs compiles each `mermaid` code fence to an inline SVG inside a
`.ondine-diagram` element. This package adds a small toolbar to each of those elements
and does not touch anything else on the page.

## Usage

Mount the component once in the site's root layout, `src/pages/_layout.tsx`:

```tsx
import type { ReactNode } from 'react'
import { DiagramZoom } from 'diagram-zoom'

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <>
      {children}
      <DiagramZoom />
    </>
  )
}
```

Import the styles from the site's `src/pages/_root.css`:

```css
@import "diagram-zoom/styles.css";
```

Add the package to the site's dependencies:

```json
"diagram-zoom": "workspace:*"
```

## Controls

Inline diagrams get zoom out, reset, zoom in, and fullscreen buttons. Ctrl or Cmd plus
the scroll wheel zooms, and dragging pans once the diagram is zoomed. Double-click opens
the fullscreen viewer.

In the fullscreen viewer the scroll wheel zooms, dragging pans, `+` and `-` zoom, `0`
shows the actual size, `F` fits the diagram to the screen, and `Esc` closes it.

## Exports

- `DiagramZoom`: client component that installs the controls and removes them on unmount.
- `installDiagramZoom(root?)`: the framework-free installer. Returns a cleanup function.
- `zoomAt(view, factor, x, y, min, max)`: the zoom math, exported for tests.

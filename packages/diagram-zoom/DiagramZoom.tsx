'use client'

import { useEffect } from 'react'
import { installDiagramZoom } from './diagram-zoom'

// Mounted once by the root layout, which persists across client-side navigation.
// The installer watches the DOM, so diagrams on newly rendered pages are enhanced too.
export function DiagramZoom() {
  useEffect(() => installDiagramZoom(), [])
  return null
}

import { DiagramZoom } from 'diagram-zoom'
import type { ReactNode } from 'react'

// Root Waku layout. Vocs registers `pages/_layout.tsx` with `createLayout`, so it wraps
// every page and stays mounted across client-side navigation.
export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <>
      {children}
      <DiagramZoom />
    </>
  )
}

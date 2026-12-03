import { describe, expect, test } from 'bun:test'
import { zoomAt } from './diagram-zoom'

describe('zoomAt', () => {
  test('keeps the anchor point fixed on screen', () => {
    const view = zoomAt({ scale: 1, x: 0, y: 0 }, 2, 100, 50, 0.5, 4)
    expect(view).toEqual({ scale: 2, x: -100, y: -50 })
    // The anchor maps to the same screen position before and after.
    expect(100 * view.scale + view.x).toBe(100)
    expect(50 * view.scale + view.y).toBe(50)
  })

  test('clamps the scale to the given range', () => {
    expect(zoomAt({ scale: 3, x: 0, y: 0 }, 4, 0, 0, 0.5, 4).scale).toBe(4)
    expect(zoomAt({ scale: 1, x: 0, y: 0 }, 0.1, 0, 0, 0.5, 4).scale).toBe(0.5)
  })

  test('does not move the view when the scale is already clamped', () => {
    const view = { scale: 4, x: 12, y: -8 }
    expect(zoomAt(view, 2, 300, 200, 0.5, 4)).toEqual(view)
  })
})

import { describe, expect, it } from 'vitest'
import { packDense } from '@teeetime/teaz-pro-ui'
import { DEFAULT_TILES } from '../defaultLayout'
import { MAX_TILES, defaultLayout, nearestSize, remainingFor, sanitizeLayout } from '../layout'
import { TILES, tabletSize, type TileType } from '../registry'
import type { TileDefinition } from '../types'

const defs = Object.entries(TILES) as [TileType, TileDefinition][]

describe('tile registry', () => {
  it.each(defs)('%s: default size is allowed, sizes fit the grid', (_, def) => {
    expect(def.sizes).toContainEqual(def.defaultSize)
    for (const size of def.sizes) {
      expect(size.w).toBeGreaterThanOrEqual(1)
      expect(size.w).toBeLessThanOrEqual(5)
      expect(size.h).toBeGreaterThanOrEqual(1)
      expect(size.h).toBeLessThanOrEqual(4)
      expect(tabletSize(def, size).w).toBeLessThanOrEqual(3)
      expect([2, 3, 6]).toContain(def.phoneSize(size).w)
    }
  })
})

describe('default layout', () => {
  it('only uses allowed sizes', () => {
    for (const { type, size } of DEFAULT_TILES) expect(TILES[type].sizes).toContainEqual(size)
  })

  it('packs into the documented desktop rows', () => {
    const placed = packDense(
      DEFAULT_TILES.map((t) => t.size),
      5,
    )
    expect(Math.max(...placed.map((p) => p.row + p.h))).toBe(4)
  })

  it('pairs Time and Latest run on phones', () => {
    const tiles = DEFAULT_TILES.map((t) => {
      const phone = TILES[t.type].phoneSize(t.size)
      return { w: phone.w, h: phone.h === 'auto' ? 1 : phone.h }
    })
    const placed = packDense(tiles, 6)
    const time = placed[DEFAULT_TILES.findIndex((t) => t.type === 'time')]!
    const latest = placed[DEFAULT_TILES.findIndex((t) => t.type === 'fitness-latest')]!
    expect([time.row, time.col]).toEqual([0, 0])
    expect([latest.row, latest.col]).toEqual([0, 3])
  })
})

describe('sanitizeLayout', () => {
  it('keeps a valid layout unchanged', () => {
    const layout = defaultLayout()
    const { layout: clean, changed } = sanitizeLayout(JSON.parse(JSON.stringify(layout)))
    expect(changed).toBe(false)
    expect(clean.tiles).toEqual(layout.tiles)
  })

  it('appends default types the layout has not been offered, once', () => {
    const stored = { schema: 1, tiles: [{ id: 'a', type: 'wiki', w: 1, h: 1 }], knownTypes: ['wiki', 'time'] }
    const first = sanitizeLayout(stored)
    expect(first.changed).toBe(true)
    // Time was known (the user removed it): not brought back. Everything else is new.
    expect(first.layout.tiles.map((t) => t.type)).not.toContain('time')
    expect(first.layout.tiles.map((t) => t.type)).toContain('calendar')
    expect(first.layout.tiles[0]!.id).toBe('a')

    // Removing an appended tile sticks.
    const withoutCalendar = { ...first.layout, tiles: first.layout.tiles.filter((t) => t.type !== 'calendar') }
    const second = sanitizeLayout(withoutCalendar)
    expect(second.changed).toBe(false)
    expect(second.layout.tiles.map((t) => t.type)).not.toContain('calendar')
  })

  it('drops unknown types, snaps sizes, fixes duplicate ids', () => {
    const all = defaultLayout().knownTypes
    const { layout, changed } = sanitizeLayout({
      schema: 1,
      tiles: [
        { id: 'a', type: 'gone-app', w: 1, h: 1 },
        { id: 'b', type: 'performance', w: 1, h: 1 },
        { id: 'b', type: 'wiki', w: 1, h: 1 },
      ],
      knownTypes: all,
    })
    expect(changed).toBe(true)
    expect(layout.tiles.map((t) => t.type)).toEqual(['performance', 'wiki'])
    // Performance is at least 2 wide.
    expect(layout.tiles[0]).toMatchObject({ w: 2, h: 1 })
    expect(new Set(layout.tiles.map((t) => t.id)).size).toBe(2)
  })

  it('caps the page', () => {
    const tiles = Array.from({ length: MAX_TILES + 5 }, (_, i) => ({ id: `t${i}`, type: 'wiki', w: 1, h: 1 }))
    const { layout } = sanitizeLayout({ schema: 1, tiles, knownTypes: defaultLayout().knownTypes })
    expect(layout.tiles).toHaveLength(MAX_TILES)
    expect(remainingFor(layout, 'wiki')).toBe(0)
  })

  it('survives garbage', () => {
    for (const input of [null, 42, 'x', { tiles: 'no' }, { tiles: [null, 3] }]) {
      const { layout, changed } = sanitizeLayout(input)
      expect(changed).toBe(true)
      expect(layout.tiles.length).toBe(DEFAULT_TILES.length)
    }
  })
})

describe('nearestSize', () => {
  it('picks the closest allowed size', () => {
    expect(nearestSize(TILES.time, { w: 2, h: 3 })).toEqual({ w: 2, h: 2 })
    expect(nearestSize(TILES.wiki, { w: 4, h: 1 })).toEqual({ w: 2, h: 1 })
  })
})

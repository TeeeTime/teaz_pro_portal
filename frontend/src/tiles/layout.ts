import { DEFAULT_TILES } from './defaultLayout'
import { TILES, isTileType, tileDefinition, type TileType } from './registry'
import type { Size, TileDefinition } from './types'

/** Most tiles on the portal page. Generous: more is unlikely to be useful. */
export const MAX_TILES = 40

/** One tile on the page. Several may share a type; the id tells them apart. */
export interface TileInstance {
  id: string
  type: TileType
  /** In desktop cells; one of its type's sizes. */
  w: number
  h: number
}

/**
 * A customized portal, as stored (backend /api/portal/layout). The order of
 * `tiles` is the grid order on every screen size.
 */
export interface PortalLayout {
  schema: 1
  tiles: TileInstance[]
  /**
   * Every default-layout type this layout has already been offered. A type
   * added to DEFAULT_TILES later isn't in here yet, so it's appended once;
   * after that, removing it sticks.
   */
  knownTypes: string[]
}

export function newTileId(): string {
  return crypto.randomUUID?.() ?? `t-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
}

/** The layout everyone has until they customize it, always built from the current defaults. */
export function defaultLayout(): PortalLayout {
  return {
    schema: 1,
    tiles: DEFAULT_TILES.map(({ type, size }) => ({ id: newTileId(), type, w: size.w, h: size.h })),
    knownTypes: defaultTypes(),
  }
}

function defaultTypes(): string[] {
  return [...new Set(DEFAULT_TILES.map((tile) => tile.type))]
}

export function sameSize(a: Size, b: Size): boolean {
  return a.w === b.w && a.h === b.h
}

/** The allowed size closest to the given one (an old or hand-edited size snaps to it). */
export function nearestSize(def: TileDefinition, size: Size): Size {
  let best = def.defaultSize
  let bestDistance = Infinity
  for (const candidate of def.sizes) {
    const distance = Math.abs(candidate.w - size.w) + Math.abs(candidate.h - size.h)
    if (distance < bestDistance) {
      best = candidate
      bestDistance = distance
    }
  }
  return { w: best.w, h: best.h }
}

/** How many more of a type fit, given the page cap and the type's own limit. */
export function remainingFor(layout: PortalLayout, type: TileType): number {
  const def = TILES[type] as TileDefinition
  const pageLeft = MAX_TILES - layout.tiles.length
  if (def.maxInstances === undefined) return Math.max(0, pageLeft)
  const used = layout.tiles.filter((tile) => tile.type === type).length
  return Math.max(0, Math.min(pageLeft, def.maxInstances - used))
}

/**
 * Makes whatever came back from storage safe to render, against the tiles
 * this build knows:
 * - types that no longer exist are dropped, sizes that aren't allowed snap
 *   to the nearest allowed one, duplicate ids get new ones;
 * - the page cap and each type's maxInstances are enforced (first ones win);
 * - default-layout types the layout hasn't been offered yet (knownTypes) are
 *   appended at their default size.
 *
 * `changed` says whether the result differs from what was stored, so the
 * caller can save it back (once: the appended types are then known).
 */
export function sanitizeLayout(input: unknown): { layout: PortalLayout; changed: boolean } {
  const raw = (typeof input === 'object' && input !== null ? input : {}) as Partial<PortalLayout>
  const rawTiles = Array.isArray(raw.tiles) ? raw.tiles : []
  const knownTypes = Array.isArray(raw.knownTypes) ? raw.knownTypes.filter((t): t is string => typeof t === 'string') : []
  let changed = raw.schema !== 1 || !Array.isArray(raw.tiles) || !Array.isArray(raw.knownTypes)

  const tiles: TileInstance[] = []
  const ids = new Set<string>()
  const counts = new Map<string, number>()
  for (const entry of rawTiles as Partial<TileInstance>[]) {
    const type = typeof entry?.type === 'string' ? entry.type : ''
    const def = tileDefinition(type)
    if (!def || !isTileType(type) || tiles.length >= MAX_TILES) {
      changed = true
      continue
    }
    const count = counts.get(type) ?? 0
    if (def.maxInstances !== undefined && count >= def.maxInstances) {
      changed = true
      continue
    }
    counts.set(type, count + 1)

    let id = typeof entry.id === 'string' && entry.id ? entry.id : ''
    if (!id || ids.has(id)) {
      id = newTileId()
      changed = true
    }
    ids.add(id)

    const stored = { w: Number(entry.w), h: Number(entry.h) }
    const size = def.sizes.some((s) => sameSize(s, stored)) ? stored : nearestSize(def, stored)
    if (!sameSize(size, stored)) changed = true
    tiles.push({ id, type, w: size.w, h: size.h })
  }

  const known = new Set(knownTypes)
  for (const { type, size } of DEFAULT_TILES) {
    if (known.has(type)) continue
    known.add(type)
    changed = true
    if (tiles.length < MAX_TILES) tiles.push({ id: newTileId(), type, w: size.w, h: size.h })
  }

  return { layout: { schema: 1, tiles, knownTypes: [...known] }, changed }
}

export function cloneLayout(layout: PortalLayout): PortalLayout {
  return { schema: 1, tiles: layout.tiles.map((tile) => ({ ...tile })), knownTypes: [...layout.knownTypes] }
}

/** Same tiles in the same order and sizes (ids included); knownTypes don't count. */
export function sameLayout(a: PortalLayout, b: PortalLayout): boolean {
  return (
    a.tiles.length === b.tiles.length &&
    a.tiles.every((tile, i) => {
      const other = b.tiles[i]!
      return tile.id === other.id && tile.type === other.type && tile.w === other.w && tile.h === other.h
    })
  )
}

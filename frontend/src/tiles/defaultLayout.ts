import type { TileType } from './registry'
import type { Size } from './types'

/*
 * The portal everyone gets until they customize it — and keeps getting as it
 * changes here, since nothing of it is stored for them. Users who did
 * customize keep their own layout; a type that's new here is appended to
 * theirs once (sanitizeLayout()).
 *
 * Order is the grid order on every screen: desktop (5 columns), tablet
 * (3) and phone (6 narrow columns) all fill in this order with dense flow,
 * each tile at its size for that screen (see the registry). At full width:
 *
 *   row 1  Time       | Weekly km (2x2) . | Study     | Status (1x2)
 *   row 2  Latest run | .               . | Transit   | .
 *   row 3  Calendar (2x1)              .  | Performance (3x1)  .  .
 *   row 4  Wiki       | Satisfactory | DJ-Cloud | Account
 *
 * On phones:
 *
 *   Time (half)         | Latest run (half)
 *   Weekly km, Study, Status, Transit, Calendar, Performance (full width)
 *   Wiki | Satisfactory | DJ-Cloud, then Account (a third each)
 *
 * Changing the order or a size moves the tiles after it; check the layout.
 * Every size must be one of its type's sizes (see the layout test).
 */
export const DEFAULT_TILES: readonly { type: TileType; size: Size }[] = [
  { type: 'time', size: { w: 1, h: 1 } },
  { type: 'fitness-weekly', size: { w: 2, h: 2 } },
  { type: 'study', size: { w: 1, h: 1 } },
  { type: 'status', size: { w: 1, h: 2 } },
  { type: 'fitness-latest', size: { w: 1, h: 1 } },
  { type: 'transit', size: { w: 1, h: 1 } },
  { type: 'calendar', size: { w: 2, h: 1 } },
  { type: 'performance', size: { w: 3, h: 1 } },
  { type: 'wiki', size: { w: 1, h: 1 } },
  { type: 'satisfactory', size: { w: 1, h: 1 } },
  { type: 'djcloud', size: { w: 1, h: 1 } },
  { type: 'account', size: { w: 1, h: 1 } },
]

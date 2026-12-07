import type { Component } from 'vue'
import type { ProgressRow, StatusRow } from '@teeetime/teaz-pro-ui'
import type { CalendarToday } from '@/data/calendarToday'
import type { FitnessLatestRun, FitnessWeekly } from '@/data/fitnessRuns'
import type { PerformanceLoad } from '@/data/pulseLoad'
import type { StudyCourses } from '@/data/studyOverview'
import type { TransitBoard } from '@/data/transitBoard'

/** A tile's size in desktop grid cells (5 square columns). */
export interface Size {
  w: number
  h: number
}

/**
 * Size in the phone grid: of 6 narrow columns (6 full width, 3 half, 2 a
 * third), in 56px rows (2 = 124px, 3 = 192px, 4 = 260px, 6 = 396px), or
 * 'auto': as tall as the content (lists that show all their rows).
 */
export interface PhoneSize {
  w: 2 | 3 | 6
  h: number | 'auto'
}

/** How much a tile shows at a size, so small tiles can drop detail. */
export type Density = 'compact' | 'regular' | 'expanded'

/** Live data for the tiles, filled by the data sources (DataSources.vue); null until loaded or in dev. */
export interface TileData {
  pulseStatuses: StatusRow[] | null
  pulseLoad: PerformanceLoad | null
  studyCourses: StudyCourses | null
  transitBoard: TransitBoard | null
  fitnessLatest: FitnessLatestRun | null
  fitnessWeekly: FitnessWeekly | null
  calendarToday: CalendarToday | null
}

/** One live data source; several tile types may share one (Fitness feeds two). */
export type DataSourceKey = 'pulseStatuses' | 'pulseLoad' | 'studyCourses' | 'transitBoard' | 'fitness' | 'calendarToday'

export interface RenderContext {
  data: TileData
  size: Size
  density: Density
}

export interface TileDefinition {
  name: string
  description: string
  /** Name of an icon from teaz_pro_ui's Icon component — never an emoji. */
  icon: string
  /** The app the tile opens. Unset: no app behind it (Time), so never clickable. */
  href?: string
  /** Keycloak realm role needed to open the app. Purely cosmetic: the app itself enforces the role. */
  requiredRole?: string
  /**
   * Without requiredRole: 'show' (default) keeps the tile's content, just not
   * clickable (Status: health is public). 'locked' replaces it with a
   * NoAccessTile (Study: the content is the user's own data in that app).
   */
  withoutRole?: 'show' | 'locked'
  /**
   * Every size the tile may have, in desktop cells, smallest first. This one
   * list is the whole constraint: minimum, maximum, aspect ratio (only 1×1
   * and 2×2: square) and steps. Resizing only ever lands on these.
   */
  sizes: readonly Size[]
  /** Size when added; must be one of `sizes`. */
  defaultSize: Size
  /** How many may be on the page at once. Unset: as many as the page allows. */
  maxInstances?: number
  /** Size on tablets (3 columns). Unset: the width capped at 3. */
  tabletSize?: (size: Size) => Size
  /** Size on phones, translated from the desktop size. */
  phoneSize: (size: Size) => PhoneSize
  /** Detail level per size. Unset: always 'regular'. */
  density?: (size: Size) => Density
  /** Live data it needs, started only while such a tile is on the page. */
  dataSource?: DataSourceKey
  /** What renders the content, and with which props. */
  render: (context: RenderContext) => { component: Component; props: Record<string, unknown> }
}

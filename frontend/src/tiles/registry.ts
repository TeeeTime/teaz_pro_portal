import { AppTile, ProgressListTile, StatusListTile } from '@teeetime/teaz-pro-ui'
import CalendarTile from '@/components/dashboard/CalendarTile.vue'
import FitnessLatestTile from '@/components/dashboard/FitnessLatestTile.vue'
import FitnessWeeklyTile from '@/components/dashboard/FitnessWeeklyTile.vue'
import PerformanceTile from '@/components/dashboard/PerformanceTile.vue'
import TimeTile from '@/components/dashboard/TimeTile.vue'
import TransitTile from '@/components/dashboard/TransitTile.vue'
import {
  MOCK_CALENDAR,
  MOCK_FITNESS_LATEST,
  MOCK_FITNESS_WEEKLY,
  MOCK_PERFORMANCE,
  MOCK_PROGRESS,
  MOCK_STATUSES,
  MOCK_TRANSIT,
} from './mockData'
import type { Density, PhoneSize, Size, TileDefinition } from './types'

/*
 * Every kind of tile the portal can show. To add one: a definition here
 * (sizes, phone size, how it renders), optionally an entry in
 * DEFAULT_LAYOUT (defaultLayout.ts) — users who customized their portal
 * get it appended once, see sanitizeLayout() — and, if it fetches, a data
 * source in DataSources.vue.
 */

/** Every w×h in the given ranges, smallest area first. */
function range(widths: [number, number], heights: [number, number]): Size[] {
  const sizes: Size[] = []
  for (let w = widths[0]; w <= widths[1]; w++) for (let h = heights[0]; h <= heights[1]; h++) sizes.push({ w, h })
  return sizes.sort((a, b) => a.w * a.h - b.w * b.h || a.w - b.w)
}

const is = (size: Size, w: number, h: number) => size.w === w && size.h === h

/** A link to an app: icon and name; at 2×1 also its description. */
function link(name: string, description: string, icon: string, href: string): TileDefinition {
  return {
    name,
    description,
    icon,
    href,
    sizes: [
      { w: 1, h: 1 },
      { w: 2, h: 1 },
    ],
    defaultSize: { w: 1, h: 1 },
    phoneSize: (size): PhoneSize => (size.w === 1 ? { w: 2, h: 2 } : { w: 6, h: 2 }),
    density: (size): Density => (size.w === 1 ? 'compact' : 'regular'),
    render: ({ density }) => ({
      component: AppTile,
      props: { icon, name, description, compact: density === 'compact' },
    }),
  }
}

/** Tall phone tiles for the 2-row desktop sizes, the usual height otherwise. */
const fullPhone = (size: Size): PhoneSize => ({ w: 6, h: size.h >= 2 ? 6 : 4 })

export const TILES = {
  time: {
    name: 'Time',
    description: 'The current time.',
    icon: 'clock',
    sizes: [
      { w: 1, h: 1 },
      { w: 2, h: 1 },
      { w: 2, h: 2 },
    ],
    defaultSize: { w: 1, h: 1 },
    phoneSize: (size) => (is(size, 1, 1) ? { w: 3, h: 3 } : { w: 6, h: size.h === 2 ? 4 : 2 }),
    density: (size) => (is(size, 1, 1) ? 'compact' : is(size, 2, 2) ? 'expanded' : 'regular'),
    render: ({ density }) => ({ component: TimeTile, props: { icon: 'clock', name: 'Time', density } }),
  },
  'fitness-weekly': {
    name: 'Weekly km',
    description: 'Kilometers per week from Strava.',
    icon: 'run',
    href: 'https://fitness.teaz.pro',
    sizes: [
      { w: 1, h: 1 },
      { w: 2, h: 1 },
      { w: 2, h: 2 },
      { w: 3, h: 2 },
    ],
    defaultSize: { w: 2, h: 2 },
    phoneSize: (size) => (is(size, 1, 1) ? { w: 3, h: 3 } : { w: 6, h: 4 }),
    density: (size) => (is(size, 1, 1) ? 'compact' : size.h === 1 ? 'regular' : 'expanded'),
    dataSource: 'fitness',
    render: ({ data, density }) => ({
      component: FitnessWeeklyTile,
      props: { icon: 'run', name: 'Weekly km', weekly: data.fitnessWeekly ?? MOCK_FITNESS_WEEKLY, density },
    }),
  },
  study: {
    name: 'Study',
    description: 'Your courses and learning progress.',
    icon: 'study',
    href: 'https://study.teaz.pro',
    requiredRole: 'study-user',
    withoutRole: 'locked',
    sizes: [...range([1, 1], [1, 3]), { w: 2, h: 1 }, { w: 2, h: 2 }],
    defaultSize: { w: 1, h: 1 },
    // A list that pages when it doesn't fit; on phones as tall as all its rows.
    phoneSize: () => ({ w: 6, h: 'auto' }),
    dataSource: 'studyCourses',
    render: ({ data }) => ({
      component: ProgressListTile,
      props: {
        icon: 'study',
        name: 'Study',
        items: data.studyCourses?.rows ?? MOCK_PROGRESS,
        emptyText: data.studyCourses?.emptyText,
      },
    }),
  },
  status: {
    name: 'Status',
    description: 'Service health and uptime.',
    icon: 'pulse',
    href: 'https://pulse.teaz.pro',
    // Pulse's container view needs it; the health rows here don't.
    requiredRole: 'pulse-admin',
    sizes: [...range([1, 1], [1, 3]), { w: 2, h: 1 }, { w: 2, h: 2 }],
    defaultSize: { w: 1, h: 2 },
    // 1×1: a half-width summary that pages; otherwise the whole list.
    phoneSize: (size) => (is(size, 1, 1) ? { w: 3, h: 3 } : { w: 6, h: 'auto' }),
    density: (size) => (size.h === 1 ? 'compact' : 'regular'),
    dataSource: 'pulseStatuses',
    render: ({ data, density }) => ({
      component: StatusListTile,
      props: { icon: 'pulse', name: 'Status', statuses: data.pulseStatuses ?? MOCK_STATUSES, summary: density === 'compact' },
    }),
  },
  'fitness-latest': {
    name: 'Latest run',
    description: 'Your latest run from Strava.',
    icon: 'run',
    href: 'https://fitness.teaz.pro',
    sizes: [
      { w: 1, h: 1 },
      { w: 2, h: 1 },
    ],
    defaultSize: { w: 1, h: 1 },
    phoneSize: (size) => (size.w === 1 ? { w: 3, h: 3 } : { w: 6, h: 3 }),
    density: (size) => (size.w === 1 ? 'compact' : 'regular'),
    dataSource: 'fitness',
    render: ({ data, density }) => ({
      component: FitnessLatestTile,
      props: { icon: 'run', name: 'Latest run', latest: data.fitnessLatest ?? MOCK_FITNESS_LATEST, density },
    }),
  },
  transit: {
    name: 'Transit',
    description: 'Next departures at your stop.',
    icon: 'calendar',
    href: 'https://transit.teaz.pro',
    sizes: range([1, 2], [1, 2]),
    defaultSize: { w: 1, h: 1 },
    // Shows as many departures as fit: the next ones matter most, so no pager.
    phoneSize: fullPhone,
    dataSource: 'transitBoard',
    render: ({ data }) => ({
      component: TransitTile,
      props: { icon: 'calendar', name: 'Transit', board: data.transitBoard ?? MOCK_TRANSIT },
    }),
  },
  calendar: {
    name: 'Calendar',
    description: 'Your events today.',
    icon: 'calendar',
    href: 'https://calendar.teaz.pro',
    sizes: range([1, 2], [1, 2]),
    defaultSize: { w: 2, h: 1 },
    // As many events as fit, past ones dropped first, then "+n more".
    phoneSize: (size) => ({ w: 6, h: is(size, 2, 2) ? 6 : 4 }),
    dataSource: 'calendarToday',
    render: ({ data }) => ({
      component: CalendarTile,
      props: { icon: 'calendar', name: 'Calendar', today: data.calendarToday ?? MOCK_CALENDAR },
    }),
  },
  performance: {
    name: 'Performance',
    description: 'CPU and memory of the server.',
    icon: 'analytics',
    href: 'https://pulse.teaz.pro/?view=performance',
    // Pulse needs it; the chart here doesn't.
    requiredRole: 'pulse-admin',
    // At least 2 wide: the chart needs the room.
    sizes: [...range([2, 5], [1, 1]), { w: 2, h: 2 }, { w: 3, h: 2 }],
    defaultSize: { w: 3, h: 1 },
    phoneSize: fullPhone,
    density: (size) => (size.w === 2 && size.h === 1 ? 'compact' : size.h >= 2 ? 'expanded' : 'regular'),
    dataSource: 'pulseLoad',
    render: ({ data, density }) => ({
      component: PerformanceTile,
      props: { icon: 'analytics', name: 'Performance', load: data.pulseLoad ?? MOCK_PERFORMANCE, density },
    }),
  },
  wiki: link('Wiki', 'Your wikis and pages.', 'docs', 'https://wiki.teaz.pro'),
  satisfactory: link('Satisfactory', 'Production lines for Satisfactory.', 'box', 'https://satisfactory.teaz.pro'),
  // Not a Teaz app: a plain link out, no Keycloak, nothing fetched.
  djcloud: link('DJ-Cloud', 'Your DJ music library.', 'headset', 'https://djcloud.cloud'),
  account: link('Account', 'Password, 2FA and profile picture.', 'user', 'https://account.teaz.pro'),
} satisfies Record<string, TileDefinition>

export type TileType = keyof typeof TILES

export function tileDefinition(type: string): TileDefinition | undefined {
  return Object.hasOwn(TILES, type) ? TILES[type as TileType] : undefined
}

export function isTileType(type: string): type is TileType {
  return Object.hasOwn(TILES, type)
}

export function tabletSize(def: TileDefinition, size: Size): Size {
  return def.tabletSize ? def.tabletSize(size) : { w: Math.min(size.w, 3), h: size.h }
}

export function density(def: TileDefinition, size: Size): Density {
  return def.density ? def.density(size) : 'regular'
}

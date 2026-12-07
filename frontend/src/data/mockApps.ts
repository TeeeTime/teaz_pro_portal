import type { ProgressRow, StatusRow } from '@teeetime/teaz-pro-ui'
import type { CalendarToday } from '@/data/calendarToday'
import type { FitnessLatestRun, FitnessWeekly } from '@/data/fitnessRuns'
import type { PerformanceLoad } from '@/data/pulseLoad'
import type { TransitBoard } from '@/data/transitBoard'

export interface PhoneTile {
  /** Position in the phone grid; tiles are listed in this order there. */
  order: number
  /** Of 6 columns: 6 full width, 3 half, 2 a third. */
  colSpan: 2 | 3 | 6
  /**
   * In 56px rows (with 12px gaps): 2 = 124px, 3 = 192px, 4 = 260px. 'auto':
   * as tall as the content (lists that show all their rows).
   */
  rowSpan: number | 'auto'
}

export interface EcosystemApp {
  id: string
  name: string
  description: string
  /** Name of an icon from teaz_pro_ui's Icon component — never an emoji. */
  icon: string
  /** The app the tile opens. Unset: no app behind it (Time), so never clickable. */
  href?: string
  colSpan?: number
  rowSpan?: number
  /**
   * Size and position on phones (see the layout comment above mockApps), in
   * the grid's phone mode: 6 narrow columns and 56px rows, not the square
   * cells of the desktop grid.
   */
  phone?: PhoneTile
  /**
   * Which widget renders this tile's content. Unset = the default simple
   * launcher (AppTile: icon, name, description). Every variant beyond that
   * is a preview of the kind of richer content a real app might surface on
   * its dashboard tile — still presentational only, no logic/fetching.
   */
  variant?: 'time' | 'calendar' | 'performance' | 'status' | 'progress' | 'transit' | 'fitness-latest' | 'fitness-weekly'
  performance?: PerformanceLoad
  calendar?: CalendarToday
  statuses?: StatusRow[]
  progress?: ProgressRow[]
  transit?: TransitBoard
  fitnessLatest?: FitnessLatestRun
  fitnessWeekly?: FitnessWeekly
  /**
   * Keycloak realm role needed to open the app. Purely cosmetic: the app
   * itself enforces the role.
   */
  requiredRole?: string
  /**
   * Without requiredRole: 'show' (default) keeps the tile's content, just not
   * clickable (Status: health is public). 'locked' replaces it with a
   * NoAccessTile (Study: the content is the user's own data in that app).
   */
  withoutRole?: 'show' | 'locked'
}

/*
 * The grid fills in this order (dense flow, 5 columns), which gives, at full
 * width:
 *
 *   row 1  Time       | Weekly km (2x2) . | Study     | Status (1x2)
 *   row 2  Latest run | .               . | Transit   | .
 *   row 3  Calendar (2x1)              .  | Performance (3x1)  .  .
 *   row 4  Wiki       | DJ-Cloud   | Account
 *
 * Changing the order or a span moves the tiles after it; check the layout.
 *
 * On phones (grid up to 640px wide, viewport up to 688px) the grid switches
 * to its phone mode, ordered and sized by each tile's `phone` (6 columns,
 * 56px rows; Study and Status as tall as their content):
 *
 *   Time (half)         | Latest run (half)
 *   Weekly km (full)
 *   Calendar (full)
 *   Transit (full)
 *   Study (full)
 *   Status (full)
 *   Performance (full)
 *   Wiki | DJ-Cloud | Account (a third each)
 */

// Twelve Mondays up to the current week, for the Weekly km mock bars.
const MOCK_WEEK_KM = [32.4, 35.1, 28.0, 38.6, 41.2, 22.5, 36.8, 40.1, 43.0, 34.7, 37.3, 8.4]
const mockWeeks = MOCK_WEEK_KM.map((km, i) => ({
  weekStart: new Date(Date.UTC(2026, 6, 27 + i * 7)).toISOString().slice(0, 10),
  km,
}))

// An hour of Pulse measurements every 10 s up to now, drifting, for the Performance mock chart.
const MOCK_NOW = Date.now()
const mockLoad = Array.from({ length: 360 }, (_, i) => {
  const t = i / 10
  return {
    at: MOCK_NOW - (359 - i) * 10_000,
    cpu: 34 + 8 * Math.sin(t / 5) + 4 * Math.sin(t * 1.7),
    cpuTeaz: 13 + 4 * Math.sin(t / 4) + 2 * Math.sin(t * 2.3),
    memory: 45 + 3 * Math.sin(t / 9),
    memoryTeaz: 16 + 1.5 * Math.sin(t / 7),
  }
})

/**
 * The dashboard's tiles in grid order. The data here is what they show in
 * `npm run dev`; builds fetch it live from each app (see the data/ modules).
 */
export const mockApps: EcosystemApp[] = [
  /* The device's own clock, nothing fetched (TimeTile.vue). */
  {
    id: 'time',
    name: 'Time',
    description: 'The current time.',
    icon: 'clock',
    variant: 'time',
    phone: { order: 1, colSpan: 3, rowSpan: 3 },
  },
  /*
   * Live from Fitness's /api/activities/running/latest and
   * /api/activities/running/weekly in builds (see fitnessRuns.ts); this mock
   * data only shows in npm run dev.
   */
  {
    id: 'fitness-weekly',
    phone: { order: 3, colSpan: 6, rowSpan: 4 },
    name: 'Weekly km',
    description: 'Kilometers per week from Strava.',
    icon: 'run',
    href: 'https://fitness.teaz.pro',
    colSpan: 2,
    rowSpan: 2,
    variant: 'fitness-weekly',
    fitnessWeekly: {
      weeks: mockWeeks,
      thisWeek: '8.4',
      lastWeek: '37.3',
      emptyText: 'Connect Strava in Fitness.',
      attribution: 'Sample data',
    },
  },
  /*
   * Live rows from Study's /api/overview in builds (see studyOverview.ts);
   * these mock rows only show in npm run dev.
   */
  {
    id: 'study',
    phone: { order: 6, colSpan: 6, rowSpan: 'auto' },
    name: 'Study',
    description: 'Your courses and learning progress.',
    icon: 'study',
    href: 'https://study.teaz.pro',
    variant: 'progress',
    requiredRole: 'study-user',
    withoutRole: 'locked',
    progress: [
      { label: 'Operations Research', percent: 64 },
      { label: 'Lineare Algebra', percent: 12 },
      { label: 'Statistik II', percent: 0 },
    ],
  },
  /*
   * Last column, first two rows. Live rows come from Teaz Pulse in builds
   * (see pulseHealth.ts); these mock rows only show in npm run dev.
   */
  {
    id: 'status',
    phone: { order: 7, colSpan: 6, rowSpan: 'auto' },
    name: 'Status',
    description: 'Service health and uptime.',
    icon: 'pulse',
    href: 'https://pulse.teaz.pro',
    // Pulse's container view needs it; the health rows here don't.
    requiredRole: 'pulse-admin',
    rowSpan: 2,
    variant: 'status',
    statuses: [
      { label: 'Demo', state: 'critical', detail: '(0/1)' },
      { label: 'Portal', state: 'warning', detail: '(2/2)' },
      { label: 'Keycloak', state: 'good', detail: '(2/2)' },
      { label: 'Pulse', state: 'good', detail: '(3/3)' },
      { label: 'Traefik', state: 'good' },
    ],
  },
  // Second row, first column, below Time.
  {
    id: 'fitness-latest',
    phone: { order: 2, colSpan: 3, rowSpan: 3 },
    name: 'Latest run',
    description: 'Your latest run from Strava.',
    icon: 'run',
    href: 'https://fitness.teaz.pro',
    variant: 'fitness-latest',
    fitnessLatest: {
      run: { name: 'Long Run', date: 'Sun 18 Oct', distance: '17.8', detail: '5:33 /km · 1:38:32' },
      emptyText: 'Connect Strava in Fitness.',
      attribution: 'Sample data',
    },
  },
  /*
   * Second row, fourth column. Live departures come from Teaz Transit in
   * builds (see transitBoard.ts); these mock rows only show in npm run dev.
   */
  {
    id: 'transit',
    phone: { order: 5, colSpan: 6, rowSpan: 4 },
    name: 'Transit',
    description: 'Next departures at your stop.',
    icon: 'calendar',
    href: 'https://transit.teaz.pro',
    variant: 'transit',
    transit: {
      station: 'Münster Hauptbahnhof',
      departures: [
        { key: '1', time: '08:04', line: 'RE 7', destination: 'Krefeld Hbf', delay: 3 },
        { key: '2', time: '08:06', line: '11', destination: 'Tannenhof' },
        { key: '3', time: '08:09', line: 'RB 66', destination: 'Osnabrück Hbf', canceled: true },
        { key: '4', time: '08:12', line: 'S75', destination: 'Bocholt, Bustreff' },
        { key: '5', time: '08:15', line: 'ICE 41', destination: 'Dortmund Hbf' },
      ],
      emptyText: 'Pick your stop in Transit.',
      attribution: 'Sample data',
    },
  },
  /*
   * Third row, first and second column (2x1). Live from Calendar's
   * /api/events/today in builds (see calendarToday.ts); this mock data only
   * shows in npm run dev.
   */
  {
    id: 'calendar',
    phone: { order: 4, colSpan: 6, rowSpan: 4 },
    name: 'Calendar',
    description: 'Your events today.',
    icon: 'calendar',
    href: 'https://calendar.teaz.pro',
    colSpan: 2,
    variant: 'calendar',
    calendar: {
      date: 'Fri 23 Oct',
      events: [
        { key: '1', title: 'Team offsite', allDay: true, time: '', color: '#f59e0b', start: 0, end: 1440 },
        { key: '2', title: 'Standup', allDay: false, time: '09:00–09:15', color: '#f59e0b', start: 540, end: 555 },
        { key: '3', title: 'Retro', allDay: false, time: '15:00–16:00', color: '#f59e0b', start: 900, end: 960 },
        { key: '4', title: 'Dinner with friends', allDay: false, time: '19:30–22:30', color: '#10b981', start: 1170, end: 1350 },
      ],
      emptyText: 'Connect your Apple calendar in Calendar.',
    },
  },
  /*
   * Third row, third to fifth column (3x1). Live from Pulse's /api/load in
   * builds (see pulseLoad.ts); this mock data only shows in npm run dev.
   */
  {
    id: 'performance',
    phone: { order: 8, colSpan: 6, rowSpan: 4 },
    name: 'Performance',
    description: 'CPU and memory of the server.',
    icon: 'analytics',
    href: 'https://pulse.teaz.pro/?view=performance',
    // Pulse needs it; the chart here doesn't.
    requiredRole: 'pulse-admin',
    colSpan: 3,
    variant: 'performance',
    performance: {
      points: mockLoad,
      intervalMs: 10_000,
      windowMs: 3_600_000,
      server: '4 cores · 8 GB',
      emptyText: '',
    },
  },
  // Fourth row, first column. A plain launcher, nothing fetched.
  {
    id: 'wiki',
    phone: { order: 9, colSpan: 2, rowSpan: 2 },
    name: 'Wiki',
    description: 'Your wikis and pages.',
    icon: 'docs',
    href: 'https://wiki.teaz.pro',
  },
  // Not a Teaz app: a plain link out, no Keycloak, nothing fetched.
  {
    id: 'djcloud',
    phone: { order: 10, colSpan: 2, rowSpan: 2 },
    name: 'DJ-Cloud',
    description: 'Your DJ music library.',
    icon: 'headset',
    href: 'https://djcloud.cloud',
  },
  {
    id: 'account',
    phone: { order: 11, colSpan: 2, rowSpan: 2 },
    name: 'Account',
    description: 'Password, 2FA and profile picture.',
    icon: 'user',
    href: 'https://account.teaz.pro',
  },
]

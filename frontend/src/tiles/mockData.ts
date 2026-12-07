import type { ProgressRow, StatusRow } from '@teeetime/teaz-pro-ui'
import type { CalendarToday } from '@/data/calendarToday'
import type { FitnessLatestRun, FitnessWeekly } from '@/data/fitnessRuns'
import type { PerformanceLoad } from '@/data/pulseLoad'
import type { TransitBoard } from '@/data/transitBoard'

/*
 * What the tiles show in `npm run dev`, where the data sources return null
 * (their env URLs are unset); builds fetch it live from each app (see the
 * data/ modules). Also what the add-tile picker's previews show.
 */

export const MOCK_PROGRESS: ProgressRow[] = [
  { label: 'Operations Research', percent: 64 },
  { label: 'Lineare Algebra', percent: 12 },
  { label: 'Statistik II', percent: 0 },
]

export const MOCK_STATUSES: StatusRow[] = [
  { label: 'Demo', state: 'critical', detail: '(0/1)' },
  { label: 'Portal', state: 'warning', detail: '(2/2)' },
  { label: 'Keycloak', state: 'good', detail: '(2/2)' },
  { label: 'Pulse', state: 'good', detail: '(3/3)' },
  { label: 'Traefik', state: 'good' },
]

// Twelve Mondays up to the current week, for the Weekly km mock bars.
const MOCK_WEEK_KM = [32.4, 35.1, 28.0, 38.6, 41.2, 22.5, 36.8, 40.1, 43.0, 34.7, 37.3, 8.4]

export const MOCK_FITNESS_WEEKLY: FitnessWeekly = {
  weeks: MOCK_WEEK_KM.map((km, i) => ({
    weekStart: new Date(Date.UTC(2026, 6, 27 + i * 7)).toISOString().slice(0, 10),
    km,
  })),
  thisWeek: '8.4',
  lastWeek: '37.3',
  emptyText: 'Connect Strava in Fitness.',
  attribution: 'Sample data',
}

export const MOCK_FITNESS_LATEST: FitnessLatestRun = {
  run: { name: 'Long Run', date: 'Sun 18 Oct', distance: '17.8', detail: '5:33 /km · 1:38:32' },
  emptyText: 'Connect Strava in Fitness.',
  attribution: 'Sample data',
}

export const MOCK_TRANSIT: TransitBoard = {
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
}

export const MOCK_CALENDAR: CalendarToday = {
  date: 'Fri 23 Oct',
  events: [
    { key: '1', title: 'Team offsite', allDay: true, time: '', color: '#f59e0b', start: 0, end: 1440 },
    { key: '2', title: 'Standup', allDay: false, time: '09:00–09:15', color: '#f59e0b', start: 540, end: 555 },
    { key: '3', title: 'Retro', allDay: false, time: '15:00–16:00', color: '#f59e0b', start: 900, end: 960 },
    { key: '4', title: 'Dinner with friends', allDay: false, time: '19:30–22:30', color: '#10b981', start: 1170, end: 1350 },
  ],
  emptyText: 'Connect your Apple calendar in Calendar.',
}

// An hour of Pulse measurements every 10 s up to now, drifting, for the Performance mock chart.
const MOCK_NOW = Date.now()

export const MOCK_PERFORMANCE: PerformanceLoad = {
  points: Array.from({ length: 360 }, (_, i) => {
    const t = i / 10
    return {
      at: MOCK_NOW - (359 - i) * 10_000,
      cpu: 34 + 8 * Math.sin(t / 5) + 4 * Math.sin(t * 1.7),
      cpuTeaz: 13 + 4 * Math.sin(t / 4) + 2 * Math.sin(t * 2.3),
      memory: 45 + 3 * Math.sin(t / 9),
      memoryTeaz: 16 + 1.5 * Math.sin(t / 7),
    }
  }),
  intervalMs: 10_000,
  windowMs: 3_600_000,
  server: '4 cores · 8 GB',
  emptyText: '',
}

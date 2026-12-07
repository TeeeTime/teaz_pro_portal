<script setup lang="ts">
import { watchEffect } from 'vue'
import { useCalendarToday } from '@/data/calendarToday'
import { useFitnessTiles } from '@/data/fitnessRuns'
import { usePulseStatuses } from '@/data/pulseHealth'
import { usePulseLoad } from '@/data/pulseLoad'
import { useStudyCourses } from '@/data/studyOverview'
import { useTransitBoard } from '@/data/transitBoard'
import type { DataSourceKey, TileData } from '@/tiles/types'

/*
 * Runs one live data source and copies what it loads into the shared tile
 * data. Renders nothing. DashboardView mounts one per source a tile on the
 * page needs, so a source polls only while such a tile is there — and once
 * however many tiles of it there are. The data/ composables start polling
 * on mount and stop on unmount, which is exactly this component's life.
 */
const props = defineProps<{ source: DataSourceKey; data: TileData }>()

switch (props.source) {
  case 'pulseStatuses': {
    const rows = usePulseStatuses()
    watchEffect(() => (props.data.pulseStatuses = rows.value))
    break
  }
  case 'pulseLoad': {
    const load = usePulseLoad()
    watchEffect(() => (props.data.pulseLoad = load.value))
    break
  }
  case 'studyCourses': {
    // Skips the request for users without the role (the tile is locked for them).
    const courses = useStudyCourses('study-user')
    watchEffect(() => (props.data.studyCourses = courses.value))
    break
  }
  case 'transitBoard': {
    const board = useTransitBoard()
    watchEffect(() => (props.data.transitBoard = board.value))
    break
  }
  case 'fitness': {
    const fitness = useFitnessTiles()
    watchEffect(() => {
      props.data.fitnessLatest = fitness.latest.value
      props.data.fitnessWeekly = fitness.weekly.value
    })
    break
  }
  case 'calendarToday': {
    const today = useCalendarToday()
    watchEffect(() => (props.data.calendarToday = today.value))
    break
  }
}
</script>

<template>
  <span hidden />
</template>

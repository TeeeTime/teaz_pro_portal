<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { Icon } from '@teeetime/teaz-pro-ui'
import type { Density } from '@/tiles/types'

export interface TimeTileProps {
  icon: string
  name: string
  /** compact (1×1); regular (2×1): bigger digits; expanded (2×2): clock-face size and the full date. */
  density?: Density
}

const props = withDefaults(defineProps<TimeTileProps>(), { density: 'compact' })

/*
 * The current time with seconds, from the device's own clock and time zone:
 * no app behind it, nothing fetched. Ticks on each full second, so the
 * seconds change together with the system clock instead of drifting.
 */
const TIME = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' })
const DATE = new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })
const LONG_DATE = new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })

const time = ref('')
const date = ref('')
let timer: ReturnType<typeof setTimeout> | undefined

function tick() {
  const now = new Date()
  time.value = TIME.format(now)
  date.value = (props.density === 'expanded' ? LONG_DATE : DATE).format(now)
  timer = setTimeout(tick, 1000 - now.getMilliseconds())
}

onMounted(tick)
onBeforeUnmount(() => clearTimeout(timer))
</script>

<template>
  <div class="time-tile" :class="`time-tile--${density}`">
    <div class="time-tile__header">
      <Icon class="time-tile__icon" :name="icon" />
      <span class="time-tile__name">{{ name }}</span>
    </div>

    <div class="time-tile__body">
      <p class="time-tile__time">
        <time>{{ time }}</time>
      </p>
      <p class="time-tile__date">{{ date }}</p>
    </div>
  </div>
</template>

<style scoped>
.time-tile {
  container-type: inline-size;
  display: flex;
  flex-direction: column;
  width: 100%;
  height: 100%;
  min-width: 0;
  padding: 16px;
}

.time-tile__header {
  display: flex;
  align-items: center;
  gap: 8px;
}

.time-tile__icon {
  width: 28px;
  height: 28px;
  color: var(--color-text-secondary);
}

.time-tile__name {
  font-size: 0.95rem;
  font-weight: 600;
  color: var(--color-text-primary);
}

.time-tile__body {
  margin-top: auto;
  min-width: 0;
}

/* Tabular digits, so the width doesn't jump every second. Scales with the tile, like a clock face. */
.time-tile__time {
  margin: 0;
  font-size: clamp(1.4rem, 17cqi, 2.4rem);
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  line-height: 1.15;
  white-space: nowrap;
  color: var(--color-text-primary);
}

.time-tile--regular .time-tile__time {
  font-size: clamp(1.6rem, 14cqi, 3.2rem);
}

.time-tile--expanded .time-tile__body {
  margin: auto 0;
  text-align: center;
}

.time-tile--expanded .time-tile__time {
  font-size: clamp(2rem, 17cqi, 5rem);
}

.time-tile--expanded .time-tile__date {
  font-size: 0.95rem;
}

.time-tile__date {
  margin: 2px 0 0;
  font-size: 0.78rem;
  color: var(--color-text-secondary);
}
</style>

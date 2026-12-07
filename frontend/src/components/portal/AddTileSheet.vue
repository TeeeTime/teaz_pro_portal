<script setup lang="ts">
import { onBeforeUnmount, reactive, ref, watch } from 'vue'
import { Icon, NoAccessTile, Sheet } from '@teeetime/teaz-pro-ui'
import { useAuth } from '@/auth'
import { TILES, density, type TileType } from '@/tiles/registry'
import { MAX_TILES, remainingFor, sameSize, type PortalLayout } from '@/tiles/layout'
import type { Size, TileData, TileDefinition } from '@/tiles/types'

/*
 * Every tile type, with a preview at the chosen size (mock data, like
 * `npm run dev`) and its sizes to pick from. Add appends it to the page.
 */
const props = defineProps<{
  open: boolean
  layout: PortalLayout
  /** A desktop grid cell's side and the gap between cells, in px, as the dashboard shows them. */
  cellSize: number
  gap: number
}>()
const emit = defineEmits<{ close: []; add: [type: TileType, size: Size] }>()

const auth = useAuth()

// No live data in previews: every render falls back to its sample data.
const NO_DATA: TileData = {
  pulseStatuses: null,
  pulseLoad: null,
  studyCourses: null,
  transitBoard: null,
  fitnessLatest: null,
  fitnessWeekly: null,
  calendarToday: null,
}

const entries = Object.entries(TILES) as [TileType, TileDefinition][]
const chosen = reactive(Object.fromEntries(entries.map(([type, def]) => [type, { ...def.defaultSize }])) as Record<TileType, Size>)

function hasRole(def: TileDefinition) {
  return !def.requiredRole || (auth.user.value?.roles.includes(def.requiredRole) ?? false)
}

function unavailable(type: TileType, def: TileDefinition): string | null {
  if (props.layout.tiles.length >= MAX_TILES) return `The page is full (${MAX_TILES} tiles).`
  if (remainingFor(props.layout, type) <= 0) return `At most ${def.maxInstances} on the page.`
  return null
}

function preview(type: TileType, def: TileDefinition) {
  const size = chosen[type]
  return def.render({ data: NO_DATA, size, density: density(def, size) })
}

/*
 * Previews render at the tile's real size on the dashboard, so they lay out
 * exactly like the real tile (same rows of data, same density), then are
 * scaled down as a whole to fit the sheet. Never scaled up.
 */
const realSize = (size: Size) => ({
  width: size.w * props.cellSize + (size.w - 1) * props.gap,
  height: size.h * props.cellSize + (size.h - 1) * props.gap,
})

// Width available to a preview: every frame in the sheet is equally wide.
const frameWidth = ref(0)
const frameObserver = new ResizeObserver(([entry]) => {
  if (entry) frameWidth.value = entry.contentRect.width
})
const frames = ref<HTMLElement[]>([])
watch(
  () => frames.value[0],
  (frame, previous) => {
    if (previous) frameObserver.unobserve(previous)
    if (frame) frameObserver.observe(frame)
  },
)
onBeforeUnmount(() => frameObserver.disconnect())

function scaleFor(size: Size) {
  const { width } = realSize(size)
  return frameWidth.value > 0 ? Math.min(1, frameWidth.value / width) : 1
}

/** The box the scaled preview takes up in the sheet. */
function boxStyle(size: Size) {
  const { width, height } = realSize(size)
  const scale = scaleFor(size)
  return { width: `${width * scale}px`, height: `${height * scale}px` }
}

/** The tile itself, at its real size. */
function tileStyle(size: Size) {
  const { width, height } = realSize(size)
  return { width: `${width}px`, height: `${height}px`, transform: `scale(${scaleFor(size)})` }
}
</script>

<template>
  <Sheet :open="open" title="Add a tile" @close="emit('close')">
    <ul class="add-tiles">
      <li v-for="[type, def] in entries" :key="type" class="add-tiles__entry">
        <div class="add-tiles__head">
          <Icon class="add-tiles__icon" :name="def.icon" />
          <div class="add-tiles__text">
            <p class="add-tiles__name">
              {{ def.name }}
              <span v-if="def.requiredRole && !hasRole(def)" class="add-tiles__lock" :title="`Needs the ${def.requiredRole} role`">
                <Icon name="lock" /> {{ def.withoutRole === 'locked' ? 'No access' : 'View only' }}
              </span>
            </p>
            <p class="add-tiles__description">{{ def.description }}</p>
          </div>
        </div>

        <div ref="frames" class="add-tiles__preview-frame">
          <div class="add-tiles__preview-box" :style="boxStyle(chosen[type])">
            <div class="add-tiles__preview" :style="tileStyle(chosen[type])" aria-hidden="true" inert>
              <NoAccessTile v-if="def.withoutRole === 'locked' && !hasRole(def)" :icon="def.icon" :name="def.name" />
              <component :is="preview(type, def).component" v-else v-bind="preview(type, def).props" />
            </div>
          </div>
        </div>

        <div class="add-tiles__footer">
          <div v-if="def.sizes.length > 1" class="add-tiles__sizes" role="radiogroup" :aria-label="`Size of ${def.name}`">
            <button
              v-for="size in def.sizes"
              :key="`${size.w}x${size.h}`"
              type="button"
              role="radio"
              class="add-tiles__size"
              :class="{ 'add-tiles__size--on': sameSize(size, chosen[type]) }"
              :aria-checked="sameSize(size, chosen[type])"
              @click="chosen[type] = { ...size }"
            >
              {{ size.w }}×{{ size.h }}
            </button>
          </div>
          <span v-else class="add-tiles__fixed">{{ def.sizes[0]!.w }}×{{ def.sizes[0]!.h }}</span>

          <button
            type="button"
            class="add-tiles__add"
            :disabled="unavailable(type, def) !== null"
            :title="unavailable(type, def) ?? `Add ${def.name}`"
            @click="emit('add', type, { ...chosen[type] })"
          >
            <Icon name="plus" /> Add
          </button>
        </div>
        <p v-if="unavailable(type, def)" class="add-tiles__reason">{{ unavailable(type, def) }}</p>
      </li>
    </ul>
  </Sheet>
</template>

<style scoped>
.add-tiles {
  display: flex;
  flex-direction: column;
  gap: 16px;
  list-style: none;
  padding: 0;
}

.add-tiles__entry {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 14px;
  background-color: var(--color-surface);
  border: 1px solid var(--color-border);
}

.add-tiles__head {
  display: flex;
  gap: 10px;
}

.add-tiles__icon {
  width: 24px;
  height: 24px;
  color: var(--color-text-secondary);
}

.add-tiles__text {
  min-width: 0;
}

.add-tiles__name {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  font-weight: 600;
  color: var(--color-text-primary);
}

.add-tiles__lock {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 0.72rem;
  font-weight: 500;
  color: var(--color-text-secondary);
}

.add-tiles__lock :deep(.icon) {
  width: 12px;
  height: 12px;
}

.add-tiles__description {
  font-size: 0.8rem;
  color: var(--color-text-secondary);
}

/* The page background behind the preview, as on the dashboard. */
.add-tiles__preview-frame {
  padding: 12px;
  background-color: var(--color-bg);
}

.add-tiles__preview-box {
  position: relative;
  transition:
    width var(--transition-medium),
    height var(--transition-medium);
}

/* Styled like the dashboard's GridItem, at its real size; scaled from the top left. */
.add-tiles__preview {
  position: absolute;
  top: 0;
  left: 0;
  display: flex;
  max-width: none;
  background-color: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  box-shadow: 0 1px 2px var(--color-shadow);
  color: var(--color-text-primary);
  overflow: hidden;
  transform-origin: top left;
  transition: transform var(--transition-medium);
}

.add-tiles__footer {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.add-tiles__sizes {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}

.add-tiles__size,
.add-tiles__fixed {
  min-width: 40px;
  height: 30px;
  padding: 0 8px;
  font: inherit;
  font-size: 0.78rem;
  font-variant-numeric: tabular-nums;
  color: var(--color-text-secondary);
}

.add-tiles__fixed {
  display: inline-flex;
  align-items: center;
}

.add-tiles__size {
  border: 1px solid var(--color-border);
  background-color: var(--color-surface);
  cursor: pointer;
}

.add-tiles__size:hover {
  background-color: var(--color-surface-hover);
}

.add-tiles__size--on {
  border-color: var(--color-accent);
  color: var(--color-accent);
  font-weight: 700;
}

.add-tiles__size:focus-visible,
.add-tiles__add:focus-visible {
  outline: 2px solid var(--color-accent);
  outline-offset: 1px;
}

.add-tiles__add {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 34px;
  padding: 0 14px;
  border: 1px solid var(--color-accent);
  background-color: var(--color-accent);
  color: var(--color-text-on-accent);
  font: inherit;
  font-size: 0.85rem;
  font-weight: 600;
  cursor: pointer;
}

.add-tiles__add :deep(.icon) {
  width: 16px;
  height: 16px;
}

.add-tiles__add:hover:not(:disabled) {
  background-color: var(--color-accent-hover);
}

.add-tiles__add:disabled {
  cursor: not-allowed;
  opacity: 0.5;
}

.add-tiles__reason {
  font-size: 0.75rem;
  color: var(--color-text-secondary);
}
</style>

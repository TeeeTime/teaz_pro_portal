<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import { GridItem, GridLayout, NoAccessTile, TileEditChrome, useGridEditor } from '@teeetime/teaz-pro-ui'
import type { GridEditorItem } from '@teeetime/teaz-pro-ui'
import AddTileSheet from '@/components/portal/AddTileSheet.vue'
import DataSource from '@/components/portal/DataSource.vue'
import EditToolbar from '@/components/portal/EditToolbar.vue'
import { usePortalEditor } from '@/composables/usePortalEditor'
import { useAuth } from '@/auth'
import { MAX_TILES, sameSize, type TileInstance } from '@/tiles/layout'
import { TILES, density, tabletSize, type TileType } from '@/tiles/registry'
import type { DataSourceKey, Size, TileData, TileDefinition } from '@/tiles/types'

const auth = useAuth()
const editor = usePortalEditor()

const def = (tile: TileInstance): TileDefinition => TILES[tile.type]
const sizeOf = (tile: TileInstance): Size => ({ w: tile.w, h: tile.h })

// ---- live data: one source per kind of data a tile on the page needs ----------

const data = reactive<TileData>({
  pulseStatuses: null,
  pulseLoad: null,
  studyCourses: null,
  transitBoard: null,
  fitnessLatest: null,
  fitnessWeekly: null,
  calendarToday: null,
})

const sources = computed(() => {
  const keys = new Set<DataSourceKey>()
  for (const tile of editor.layout.value.tiles) {
    const source = def(tile).dataSource
    if (source) keys.add(source)
  }
  return [...keys]
})

// ---- roles (cosmetic: each app enforces its own) -------------------------------

function hasRole(d: TileDefinition): boolean {
  return !d.requiredRole || (auth.user.value?.roles.includes(d.requiredRole) ?? false)
}

function canOpen(d: TileDefinition): boolean {
  return d.href !== undefined && hasRole(d)
}

function locked(d: TileDefinition): boolean {
  return d.withoutRole === 'locked' && !hasRole(d)
}

function openApp(d: TileDefinition) {
  if (!editor.editing.value && canOpen(d)) window.location.href = d.href!
}

function rendered(tile: TileInstance) {
  const d = def(tile)
  const size = sizeOf(tile)
  return d.render({ data, size, density: density(d, size) })
}

// ---- which grid is showing: desktop (5), tablet (3) or phone (6 narrow) -------

const gridRoot = ref<HTMLElement | null>(null)
const columns = ref(5)
const GRID_GAP = 16
/** A desktop cell's side as last measured; until then, the widest the page allows (1200 - padding). */
const cellSize = ref((1152 - 4 * GRID_GAP) / 5)
let columnsObserver: ResizeObserver | undefined

function measureColumns() {
  const grid = gridRoot.value?.querySelector<HTMLElement>('.grid-layout')
  if (!grid) return
  const tracks = getComputedStyle(grid).gridTemplateColumns.split(/\s+/).filter(Boolean)
  columns.value = tracks.length || 5
  // Add-tile previews show desktop sizes, so only the desktop grid's cells count.
  const cell = parseFloat(tracks[0] ?? '')
  if (columns.value === 5 && cell > 0) cellSize.value = cell
}

onMounted(() => {
  columnsObserver = new ResizeObserver(measureColumns)
  if (gridRoot.value) columnsObserver.observe(gridRoot.value)
})
// The grid itself only renders once the layout has loaded.
watch(editor.loaded, () => nextTick(measureColumns))
onBeforeUnmount(() => columnsObserver?.disconnect())

type Mode = 'desktop' | 'tablet' | 'phone'
const modeFor = (cols: number): Mode => (cols === 6 ? 'phone' : cols <= 3 ? 'tablet' : 'desktop')

/** The size a tile shows at in a grid (phone 'auto' heights count as one row, like CSS does). */
function shownSize(d: TileDefinition, size: Size, mode: Mode): Size {
  if (mode === 'tablet') return tabletSize(d, size)
  if (mode === 'phone') {
    const phone = d.phoneSize(size)
    return { w: phone.w, h: phone.h === 'auto' ? 1 : phone.h }
  }
  return size
}

/**
 * What resizing offers in a grid: the distinct sizes the tile can show at
 * there, each with the stored (desktop) size it stands for. When several
 * desktop sizes look the same on this screen, the tile's own size stands for
 * its group, so resizing elsewhere never changes it behind the user's back.
 */
function sizeChoices(tile: TileInstance, mode: Mode): { shown: Size; size: Size }[] {
  const d = def(tile)
  const choices: { shown: Size; size: Size }[] = []
  const current = shownSize(d, sizeOf(tile), mode)
  for (const size of d.sizes) {
    const shown = shownSize(d, size, mode)
    if (!choices.some((c) => sameSize(c.shown, shown))) choices.push({ shown, size })
  }
  // The tile's own group stands for its own size, even if a smaller one came first.
  for (const choice of choices) if (sameSize(choice.shown, current)) choice.size = sizeOf(tile)
  return choices
}

// ---- editing --------------------------------------------------------------------

const gridEditor = useGridEditor({
  grid: gridRoot,
  items: (cols): GridEditorItem[] =>
    editor.layout.value.tiles.map((tile) => {
      const mode = modeFor(cols)
      const shown = shownSize(def(tile), sizeOf(tile), mode)
      return {
        id: tile.id,
        w: shown.w,
        h: shown.h,
        sizes: sizeChoices(tile, mode).map((c) => c.shown),
        label: def(tile).name,
      }
    }),
  move: (id, toIndex) => editor.move(id, toIndex),
  resize: (id, index) => {
    const tile = editor.layout.value.tiles.find((t) => t.id === id)
    const choice = tile && sizeChoices(tile, modeFor(columns.value))[index]
    if (choice) editor.resize(id, choice.size)
  },
  remove: (id) => editor.remove(id),
})

function cycleSize(tile: TileInstance) {
  const choices = sizeChoices(tile, modeFor(columns.value))
  const current = choices.findIndex((c) => sameSize(c.size, sizeOf(tile)))
  const next = choices[(current + 1) % choices.length]
  if (next) editor.resize(tile.id, next.size)
}

function resizable(tile: TileInstance): boolean {
  return sizeChoices(tile, modeFor(columns.value)).length > 1
}

const addOpen = ref(false)

async function addTile(type: TileType, size: Size) {
  const id = editor.add(type, size)
  addOpen.value = false
  if (!id) return
  await nextTick()
  const cell = gridRoot.value?.querySelector<HTMLElement>(`[data-grid-id="${CSS.escape(id)}"]`)
  cell?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  cell?.focus({ preventScroll: true })
}

function done() {
  gridEditor.cancel()
  editor.done()
}

function cancel() {
  gridEditor.cancel()
  addOpen.value = false
  editor.cancel()
}

// Escape leaves edit mode when there's nothing to lose (a drag in progress takes Escape first).
function onKeydown(event: KeyboardEvent) {
  if (event.key !== 'Escape' || !editor.editing.value || addOpen.value) return
  if (!editor.dirty.value) cancel()
}

watch(editor.editing, (editing) => {
  if (editing) window.addEventListener('keydown', onKeydown)
  else window.removeEventListener('keydown', onKeydown)
})
onBeforeUnmount(() => window.removeEventListener('keydown', onKeydown))
</script>

<template>
  <div class="dashboard" :class="{ 'dashboard--editing': editor.editing.value }">
    <DataSource v-for="source in sources" :key="source" :source="source" :data="data" />

    <EditToolbar
      v-if="editor.editing.value"
      :count="editor.layout.value.tiles.length"
      :max="MAX_TILES"
      :saving="editor.saving.value"
      :error="editor.error.value"
      @add="addOpen = true"
      @reset="editor.resetToDefault()"
      @cancel="cancel"
      @done="done"
    />
    <header v-else class="dashboard__header">
      <h1 class="dashboard__title">Teaz Ecosystem</h1>
    </header>

    <!--
      Every tile lives in a clickable GridItem regardless of type: clicking
      anywhere on the card opens the app. The exceptions stay visible but
      aren't clickable: a tile without an app behind it (Time) and an app
      with a requiredRole the user lacks. In edit mode nothing opens; cells
      are dragged, resized and removed instead.

      Order is the layout's order on every screen; each size comes from the
      tile's type (registry.ts) for the desktop, tablet and phone grids.
    -->
    <!--
      Not rendered until the stored layout is known: rendering the default
      meanwhile (even hidden) meant swapping it out on load, which showed
      both for a moment.
    -->
    <div ref="gridRoot" class="dashboard__grid">
      <GridLayout v-if="editor.loaded.value" :columns="5" :gap="GRID_GAP" phone :phone-row-height="56">
        <!--
          Durations given, not read from CSS: Vue would otherwise also count
          GridItem's hover transitions and the edit-mode wiggle (infinite)
          as enter/leave animations, and a removed cell would keep its spot
          until they timed out.
        -->
        <TransitionGroup name="tile" :duration="{ enter: 200, leave: 0 }">
          <GridItem
            v-for="tile in editor.layout.value.tiles"
            :key="tile.id"
            :data-grid-id="tile.id"
            :col-span="tile.w"
            :row-span="tile.h"
            :tablet-col-span="tabletSize(def(tile), sizeOf(tile)).w"
            :tablet-row-span="tabletSize(def(tile), sizeOf(tile)).h"
            :phone-col-span="def(tile).phoneSize(sizeOf(tile)).w"
            :phone-row-span="def(tile).phoneSize(sizeOf(tile)).h"
            :clickable="canOpen(def(tile))"
            :editing="editor.editing.value"
            :placeholder="gridEditor.dragging.value === tile.id"
            :aria-label="editor.editing.value ? `${def(tile).name}, ${tile.w} by ${tile.h}` : def(tile).name"
            :aria-roledescription="editor.editing.value ? 'movable tile' : undefined"
            :class="{ 'dashboard__tile--resizing': gridEditor.resizing.value === tile.id }"
            @click="openApp(def(tile))"
            @pointerdown="editor.editing.value && gridEditor.onItemPointerDown($event, tile.id)"
            @keydown="editor.editing.value && gridEditor.onItemKeydown($event, tile.id)"
            @contextmenu="editor.editing.value && $event.preventDefault()"
          >
            <NoAccessTile v-if="locked(def(tile))" :icon="def(tile).icon" :name="def(tile).name" />
            <component :is="rendered(tile).component" v-else v-bind="rendered(tile).props" />

            <template #edit>
              <TileEditChrome
                :label="def(tile).name"
                :resizable="resizable(tile)"
                :size-label="`${tile.w}×${tile.h}`"
                @remove="editor.remove(tile.id)"
                @cycle-size="cycleSize(tile)"
                @resize-start="gridEditor.onResizePointerDown($event, tile.id)"
              />
            </template>
          </GridItem>
        </TransitionGroup>
      </GridLayout>

      <p v-if="editor.loaded.value && editor.layout.value.tiles.length === 0" class="dashboard__empty">
        <template v-if="editor.editing.value">No tiles left. Add some with “Add tile”.</template>
        <template v-else>Your portal is empty. Choose “Edit portal” in your profile menu to add tiles.</template>
      </p>
    </div>

    <div class="dashboard__sr-only" aria-live="polite">{{ gridEditor.announcement.value }}</div>

    <AddTileSheet
      :open="addOpen"
      :layout="editor.layout.value"
      :cell-size="cellSize"
      :gap="GRID_GAP"
      @close="addOpen = false"
      @add="addTile"
    />
  </div>
</template>

<style scoped>
.dashboard {
  max-width: 1200px;
  margin: 0 auto;
  padding: 32px 24px 64px;
}

.dashboard__header {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 24px;
}

.dashboard__title {
  font-size: 1.5rem;
  font-weight: 700;
  color: var(--color-text-primary);
}

.dashboard--editing {
  padding-top: 8px;
}

.dashboard__empty {
  padding: 48px 16px;
  text-align: center;
  color: var(--color-text-secondary);
}

.dashboard__sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}

/* Cells flowing to their new place after a move, resize, add or remove (TransitionGroup's FLIP). */
.tile-move {
  transition: transform 260ms cubic-bezier(0.2, 0.8, 0.2, 1);
}

.tile-enter-active {
  transition:
    opacity 200ms ease,
    scale 200ms ease;
}

.tile-enter-from {
  opacity: 0;
  scale: 0.9;
}

.dashboard__tile--resizing {
  outline: 2px solid var(--color-accent);
  outline-offset: 2px;
}

@media (prefers-reduced-motion: reduce) {
  .tile-move,
  .tile-enter-active {
    transition: none;
  }
}

/* Phones: the grid's phone mode starts at 640px of grid width, i.e. 688px of viewport. */
@media (max-width: 688px) {
  .dashboard {
    padding: 20px 16px 40px;
  }

  .dashboard--editing {
    padding-top: 4px;
  }

  .dashboard__header {
    margin-bottom: 16px;
  }

  .dashboard__title {
    font-size: 1.25rem;
  }
}
</style>

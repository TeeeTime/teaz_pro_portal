import { computed, ref, shallowRef } from 'vue'
import { deletePortalLayout, loadPortalLayout, savePortalLayout } from '@/data/portalLayout'
import {
  cloneLayout,
  defaultLayout,
  newTileId,
  remainingFor,
  sameLayout,
  sanitizeLayout,
  type PortalLayout,
} from '@/tiles/layout'
import { TILES, type TileType } from '@/tiles/registry'
import type { Size, TileDefinition } from '@/tiles/types'

/*
 * The portal's layout and its edit mode, shared app-wide (App.vue opens edit
 * mode from the avatar menu, DashboardView shows and edits it).
 *
 * While editing, every change goes to a working copy (`draft`); Done saves
 * it, Cancel drops it. "Reset to default" doesn't store the default: it
 * deletes the stored layout on Done, so the user follows the default as it
 * changes from then on.
 */
const saved = shallowRef<PortalLayout>(defaultLayout())
const draft = ref<PortalLayout | null>(null)
/** The draft is the plain default (after Reset, with no change since): Done deletes instead of saving. */
const draftIsDefault = ref(false)
const loaded = ref(false)
const saving = ref(false)
const error = ref<string | null>(null)
let loading: Promise<void> | null = null

const editing = computed(() => draft.value !== null)
/** What the page shows: the working copy while editing. */
const layout = computed(() => draft.value ?? saved.value)
const dirty = computed(() => draft.value !== null && (draftIsDefault.value || !sameLayout(draft.value, saved.value)))

async function load() {
  try {
    const stored = await loadPortalLayout()
    if (stored === null) {
      saved.value = defaultLayout()
    } else {
      const { layout: clean, changed } = sanitizeLayout(stored)
      saved.value = clean
      // New default tiles appended, unknown ones dropped: store that once.
      if (changed) savePortalLayout(clean).catch((e) => console.warn('Could not update the stored layout', e))
    }
  } catch (e) {
    console.warn('Layout not available, showing the default', e)
    saved.value = defaultLayout()
  } finally {
    loaded.value = true
  }
}

function mutate(change: (layout: PortalLayout) => void) {
  if (!draft.value) return
  change(draft.value)
  draftIsDefault.value = false
}

function cancel() {
  draft.value = null
  draftIsDefault.value = false
  error.value = null
  window.removeEventListener('beforeunload', onBeforeUnload)
}

function onBeforeUnload(event: BeforeUnloadEvent) {
  if (dirty.value) event.preventDefault()
}

export function usePortalEditor() {
  if (!loading) loading = load()

  return {
    layout,
    editing,
    dirty,
    loaded,
    saving,
    error,

    startEditing() {
      if (draft.value) return
      draft.value = cloneLayout(saved.value)
      draftIsDefault.value = false
      error.value = null
      window.addEventListener('beforeunload', onBeforeUnload)
    },

    cancel,

    /** Saves and leaves edit mode; stays in it (with `error` set) if saving fails. */
    async done() {
      if (!draft.value || saving.value) return
      if (!dirty.value) {
        cancel()
        return
      }
      saving.value = true
      error.value = null
      try {
        const next = cloneLayout(draft.value)
        if (draftIsDefault.value) await deletePortalLayout()
        else await savePortalLayout(next)
        saved.value = next
        cancel()
      } catch (e) {
        console.warn('Saving the layout failed', e)
        error.value = 'Your layout could not be saved. Try again in a moment.'
      } finally {
        saving.value = false
      }
    },

    resetToDefault() {
      if (!draft.value) return
      draft.value = defaultLayout()
      draftIsDefault.value = true
    },

    move(id: string, toIndex: number) {
      mutate((l) => {
        const from = l.tiles.findIndex((tile) => tile.id === id)
        if (from < 0) return
        const [tile] = l.tiles.splice(from, 1)
        l.tiles.splice(Math.max(0, Math.min(toIndex, l.tiles.length)), 0, tile!)
      })
    },

    resize(id: string, size: Size) {
      mutate((l) => {
        const tile = l.tiles.find((t) => t.id === id)
        if (!tile) return
        tile.w = size.w
        tile.h = size.h
      })
    },

    remove(id: string) {
      mutate((l) => {
        l.tiles = l.tiles.filter((tile) => tile.id !== id)
      })
    },

    /** Appends a tile; returns its id, or null when the page or the type is full. */
    add(type: TileType, size?: Size): string | null {
      const current = draft.value
      if (!current || remainingFor(current, type) <= 0) return null
      const def = TILES[type] as TileDefinition
      const id = newTileId()
      const { w, h } = size && def.sizes.some((s) => s.w === size.w && s.h === size.h) ? size : def.defaultSize
      mutate((l) => l.tiles.push({ id, type, w, h }))
      return id
    },
  }
}

<script setup lang="ts">
import { ref } from 'vue'
import { Icon } from '@teeetime/teaz-pro-ui'

/*
 * The bar over the grid in edit mode: add a tile, reset to the default
 * layout (asked again inline, no browser dialog), cancel, done. Sticks
 * under the TopBar while the page scrolls.
 */
defineProps<{
  count: number
  max: number
  saving: boolean
  error: string | null
}>()

const emit = defineEmits<{ add: []; reset: []; cancel: []; done: [] }>()

const confirmingReset = ref(false)

function reset() {
  confirmingReset.value = false
  emit('reset')
}
</script>

<template>
  <div class="edit-toolbar" role="toolbar" aria-label="Edit portal">
    <div class="edit-toolbar__start">
      <span class="edit-toolbar__title">Edit portal</span>
      <span class="edit-toolbar__count" :class="{ 'edit-toolbar__count--full': count >= max }">{{ count }} / {{ max }} tiles</span>
    </div>

    <div class="edit-toolbar__actions">
      <template v-if="confirmingReset">
        <span class="edit-toolbar__question">Reset to the default layout?</span>
        <button type="button" class="edit-toolbar__button edit-toolbar__button--danger" @click="reset">Reset</button>
        <button type="button" class="edit-toolbar__button" @click="confirmingReset = false">Keep</button>
      </template>
      <template v-else>
        <button type="button" class="edit-toolbar__button" :disabled="count >= max" @click="emit('add')">
          <Icon name="plus" /> <span>Add tile</span>
        </button>
        <button type="button" class="edit-toolbar__button" @click="confirmingReset = true">
          <Icon name="undo" /> <span class="edit-toolbar__optional">Reset</span>
        </button>
        <button type="button" class="edit-toolbar__button" :disabled="saving" @click="emit('cancel')">Cancel</button>
        <button type="button" class="edit-toolbar__button edit-toolbar__button--primary" :disabled="saving" @click="emit('done')">
          <Icon name="check" /> <span>{{ saving ? 'Saving…' : 'Done' }}</span>
        </button>
      </template>
    </div>

    <p v-if="error" class="edit-toolbar__error" role="alert">{{ error }}</p>
  </div>
</template>

<style scoped>
.edit-toolbar {
  position: sticky;
  top: 56px;
  z-index: 15;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px 16px;
  margin: 0 -8px 16px;
  padding: 10px 8px;
  background-color: var(--color-bg);
  border-bottom: 1px solid var(--color-border);
}

.edit-toolbar__start {
  display: flex;
  align-items: baseline;
  gap: 12px;
}

.edit-toolbar__title {
  font-size: 1.25rem;
  font-weight: 700;
  color: var(--color-text-primary);
}

.edit-toolbar__count {
  font-size: 0.8rem;
  font-variant-numeric: tabular-nums;
  color: var(--color-text-secondary);
}

.edit-toolbar__count--full {
  color: var(--color-status-critical);
}

.edit-toolbar__actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}

.edit-toolbar__question {
  font-size: 0.85rem;
  color: var(--color-text-primary);
}

.edit-toolbar__button {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 36px;
  padding: 0 12px;
  border: 1px solid var(--color-border);
  background-color: var(--color-surface);
  color: var(--color-text-primary);
  font: inherit;
  font-size: 0.85rem;
  font-weight: 600;
  cursor: pointer;
  transition: background-color var(--transition-fast);
}

.edit-toolbar__button :deep(.icon) {
  width: 16px;
  height: 16px;
}

.edit-toolbar__button:hover:not(:disabled) {
  background-color: var(--color-surface-hover);
}

.edit-toolbar__button:focus-visible {
  outline: 2px solid var(--color-accent);
  outline-offset: 1px;
}

.edit-toolbar__button:disabled {
  cursor: not-allowed;
  opacity: 0.5;
}

.edit-toolbar__button--primary {
  background-color: var(--color-accent);
  border-color: var(--color-accent);
  color: var(--color-text-on-accent);
}

.edit-toolbar__button--primary:hover:not(:disabled) {
  background-color: var(--color-accent-hover);
}

.edit-toolbar__button--danger {
  background-color: var(--color-status-critical);
  border-color: var(--color-status-critical);
  color: #ffffff;
}

.edit-toolbar__button--danger:hover:not(:disabled) {
  background-color: var(--color-status-critical);
  filter: brightness(1.1);
}

.edit-toolbar__error {
  flex-basis: 100%;
  font-size: 0.85rem;
  color: var(--color-status-critical);
}

@media (max-width: 688px) {
  .edit-toolbar {
    margin: 0 -4px 12px;
    padding: 8px 4px;
  }

  .edit-toolbar__title {
    font-size: 1.1rem;
  }

  .edit-toolbar__optional {
    display: none;
  }
}
</style>

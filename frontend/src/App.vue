<script setup lang="ts">
import { ACCOUNT_URL, TopBar, avatarUrl, useTheme } from '@teeetime/teaz-pro-ui'
import type { TopBarMenuItem } from '@teeetime/teaz-pro-ui'
import DashboardView from '@/views/DashboardView.vue'
import { useAuth } from '@/auth'
import { usePortalEditor } from '@/composables/usePortalEditor'

// Applies the persisted/system theme to <html data-theme> on first render.
useTheme()

const auth = useAuth()
const editor = usePortalEditor()

// TopBar matches items by label; it adds its own Theme item above these.
const MENU: TopBarMenuItem[] = [
  { label: 'Edit portal', icon: 'pencil' },
  { label: 'Account', icon: 'user' },
  { label: 'Sign out', icon: 'logout' },
]

function onMenuSelect(item: TopBarMenuItem) {
  if (item.label === 'Sign out') auth.logout()
  else if (item.label === 'Account') window.location.href = ACCOUNT_URL
  else if (item.label === 'Edit portal') {
    editor.startEditing()
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }
}
</script>

<template>
  <TopBar
    app-name="Portal"
    :user-name="auth.user.value?.name"
    :avatar-url="avatarUrl(auth.user.value?.id, 64)"
    :menu-items="MENU"
    @select="onMenuSelect"
  />
  <DashboardView />
</template>

<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { platformName } from '../composables/useAppState'
import { logout, currentRoleKey, currentRole, ROLE_LIST, setRole, getHomeRouteForRole } from '../composables/useAuth'
import { showToast } from '../composables/useToast'

const router = useRouter()
const dark = ref(false)

function toggleTheme() {
  dark.value = !dark.value
}

function onRoleChange(e) {
  const nextKey = e.target.value
  setRole(nextKey)
  const target = getHomeRouteForRole(nextKey)
  router.replace(target)
  showToast(`已切换为「${currentRole.value.label} · ${currentRole.value.userName}」`)
}

function onLogout() {
  logout()
  router.replace('/login')
}
</script>

<template>
  <header class="topbar">
    <div class="topbar-left">
      <div class="topbar-logo">E</div>
      <span class="topbar-title">{{ platformName }}</span>
    </div>
    <div class="topbar-right">
      <div class="win-select role-switch" title="切换演示角色（管理人员进驾驶舱 / 普通及分包人员进个人工作台）">
        <select :value="currentRoleKey" aria-label="切换演示角色" @change="onRoleChange">
          <option v-for="r in ROLE_LIST" :key="r.key" :value="r.key">
            {{ r.label }} · {{ r.userName }}（{{ r.canViewDashboard ? '驾驶舱' : '工作台' }}）
          </option>
        </select>
      </div>
      <div class="win-toggle">
        <span>浅色</span>
        <div class="win-toggle-track" :class="{ active: dark }" @click="toggleTheme">
          <div class="win-toggle-thumb"></div>
        </div>
      </div>
      <button class="topbar-logout" @click="onLogout">退出</button>
      <div class="win-avatar" :title="`${currentRole.label} - ${currentRole.userName}`">
        {{ currentRole.avatar }}
      </div>
    </div>
  </header>
</template>

<style scoped>
.role-switch select {
  height: 28px;
  font-size: 11px;
  font-weight: 600;
  color: var(--blue);
  background-color: rgba(232, 241, 252, 0.72);
  border-color: rgba(33, 115, 216, 0.24);
}
</style>

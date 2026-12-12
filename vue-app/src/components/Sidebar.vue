<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { currentRole } from '../composables/useAuth'

const route = useRoute()

const groups = computed(() => {
  const role = currentRole.value
  const list = []

  // 入口分组：管理人员看到「安全总览（驾驶舱）+ 个人工作台」，普通与分包人员仅看到「个人工作台」
  const entryItems = []
  if (role.canViewDashboard) {
    entryItems.push({
      path: '/',
      label: '安全总览',
      icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg>'
    })
  }
  entryItems.push({
    path: '/workbench',
    label: '个人工作台',
    icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>'
  })
  list.push({ label: '工作入口', items: entryItems })

  // 隐患感知（仅上报类角色与管理人员可见）
  if (role.canReport) {
    const perceiveItems = [
      {
        path: '/snapshot',
        label: 'AI 随手拍',
        icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>'
      }
    ]
    if (role.canViewDashboard) {
      perceiveItems.push({
        path: '/expert',
        label: '医工委体检',
        icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M8 2v4"/><path d="M16 2v4"/><path d="M3 9h18"/><path d="M8 14l2 2 4-4"/></svg>'
      })
    }
    list.push({ label: '隐患感知', items: perceiveItems })
  }

  // 闭环台账
  const closedLoopItems = []
  if (role.canViewDashboard || role.canReport) {
    closedLoopItems.push({
      path: '/hazards',
      label: '隐患台账',
      icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M8 6h13"/><path d="M8 12h13"/><path d="M8 18h13"/><path d="M3 6h.01"/><path d="M3 12h.01"/><path d="M3 18h.01"/></svg>'
    })
  }
  closedLoopItems.push({
    path: '/work-order',
    label: '整改闭环',
    icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><path d="M9 15l2 2 4-4"/></svg>'
  })
  list.push({ label: '闭环处置', items: closedLoopItems })

  // 知识与智能支撑
  list.push({
    label: '支撑',
    items: [
      {
        path: '/knowledge',
        label: '专家知识库',
        icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>'
      },
      {
        path: '/ai-agent',
        label: 'AI 智能体',
        icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="9" cy="10" r="1.5"/><circle cx="15" cy="10" r="1.5"/><path d="M8 14c0 0 1.5 2.5 4 2.5s4-2.5 4-2.5"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="M2 12h2"/><path d="M20 12h2"/></svg>'
      }
    ]
  })

  return list
})
</script>

<template>
  <nav class="sidebar">
    <div v-for="group in groups" :key="group.label" class="sidebar-group">
      <div class="sidebar-group-label">{{ group.label }}</div>
      <ul class="sidebar-nav">
        <li v-for="item in group.items" :key="item.path">
          <router-link
            :to="item.path"
            class="sidebar-item"
            :class="{ active: route.path === item.path }"
          >
            <span class="nav-icon" v-html="item.icon"></span>
            <span class="item-text">{{ item.label }}</span>
          </router-link>
        </li>
      </ul>
    </div>
  </nav>
</template>

<style scoped>
.sidebar-group { margin-bottom: 4px; }
.sidebar-group-label {
  padding: 8px 14px 2px;
  font-size: 9px;
  letter-spacing: 0.5px;
  color: var(--text-ter);
  white-space: nowrap;
  overflow: hidden;
  opacity: 0;
  transition: opacity 120ms var(--transition);
  font-weight: 600;
}
.sidebar:hover .sidebar-group-label { opacity: 1; }
.sidebar-nav { list-style: none; padding: 0 6px; }
</style>

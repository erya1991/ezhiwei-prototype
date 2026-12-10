<script setup>
import { useRoute } from 'vue-router'

const route = useRoute()

// 导航 = 故事线：总览 → 三重防线 → 闭环 → 支撑
const groups = [
  {
    label: '总览',
    items: [
      { path: '/', label: '安全总览', icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg>' }
    ]
  },
  {
    label: '三重防线 · 隐患感知',
    items: [
      { path: '/twin', label: '数字孪生监测', icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><path d="M3.27 6.96 12 12.01l8.73-5.05"/><path d="M12 22.08V12"/></svg>' },
      { path: '/snapshot', label: 'AI 随手拍', icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>' },
      { path: '/expert', label: '医工委体检', icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M8 2v4"/><path d="M16 2v4"/><path d="M3 9h18"/><path d="M8 14l2 2 4-4"/></svg>' }
    ]
  },
  {
    label: '闭环 · 汇聚与处置',
    items: [
      { path: '/hazards', label: '隐患台账', icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M8 6h13"/><path d="M8 12h13"/><path d="M8 18h13"/><path d="M3 6h.01"/><path d="M3 12h.01"/><path d="M3 18h.01"/></svg>' },
      { path: '/work-order', label: '整改闭环', icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><path d="M9 15l2 2 4-4"/></svg>' }
    ]
  },
  {
    label: '支撑',
    items: [
      { path: '/knowledge', label: '专家知识库', icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>' },
      { path: '/ai-agent', label: 'AI 智能体', icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="9" cy="10" r="1.5"/><circle cx="15" cy="10" r="1.5"/><path d="M8 14c0 0 1.5 2.5 4 2.5s4-2.5 4-2.5"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="M2 12h2"/><path d="M20 12h2"/></svg>' }
    ]
  }
]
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

<script setup>
import { computed } from 'vue'
import { stats } from '../../data/safety'

const tiles = computed(() => [
  { key: 'total', label: '隐患总数', value: stats.value.total, unit: '条', color: '#D93025',
    icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>', animate: 'breath' },
  { key: 'open', label: '待整改', value: stats.value.open, unit: '条', color: '#FF9500',
    icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>', animate: 'breath' },
  { key: 'reviewing', label: '待复核', value: stats.value.byStatus.reviewing, unit: '条', color: '#7A5AF8',
    icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M4 4h16v16H4z" opacity="0"/><path d="M6 3v3"/><path d="M18 3v3"/><path d="M4 9h16"/><path d="M8 14l2 2 4-4"/></svg>', animate: 'breath' },
  { key: 'closed', label: '已销项', value: stats.value.closed, unit: '条', color: '#107C10',
    icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>', animate: 'breath' },
  { key: 'online', label: '设备在线率', value: '99.2', unit: '%', color: '#00A6C8', live: true,
    icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M2 12h4l3-8 4 16 3-8h6"/></svg>', animate: 'none' },
  { key: 'risk', label: '安全风险指数', value: stats.value.riskIndex, unit: '', color: '#E0409A',
    icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>', animate: 'breath' }
])
</script>

<template>
  <div class="center-top-card">
    <div class="strip-head">
      <span class="strip-title">实时监测总览</span>
      <span class="live-badge"><span class="live-dot"></span>LIVE</span>
    </div>
    <div class="strip-body">
      <template v-for="(t, i) in tiles" :key="t.key">
        <div class="strip-tile">
          <div class="tile-icon" :class="t.animate" :style="{ color: t.color }" v-html="t.icon"></div>
          <div class="tile-num" :style="{ color: t.color }">
            {{ t.value }}<span v-if="t.unit" class="tile-unit">{{ t.unit }}</span>
          </div>
          <div class="tile-label">{{ t.label }}</div>
        </div>
        <div v-if="i < tiles.length - 1" class="strip-divider"></div>
      </template>
    </div>
  </div>
</template>

<style scoped>
.center-top-card {
  position: fixed;
  top: calc(var(--topbar-h) + 18px);
  left: calc(var(--sidebar-w) + 20px + 280px + 16px + 20px);
  right: calc(20px + 320px + 16px + 20px);
  z-index: 50;
  background: var(--card-bg);
  backdrop-filter: blur(22px) saturate(1.5);
  -webkit-backdrop-filter: blur(22px) saturate(1.5);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  box-shadow: var(--shadow-sm);
  padding: 12px 18px 14px;
}
.strip-head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 12px; }
.strip-title { font-size: 13px; font-weight: 600; color: var(--text); display: flex; align-items: center; gap: 8px; }
.strip-title::before { content: ''; width: 2.5px; height: 14px; background: var(--blue); border-radius: 2px; }
.live-badge { display: flex; align-items: center; gap: 5px; font-size: 10px; font-weight: 600; color: var(--green); }
.live-dot { width: 6px; height: 6px; border-radius: 50%; background: var(--green); animation: livepulse 1.4s ease-in-out infinite; }

.strip-body { display: flex; align-items: stretch; }
.strip-tile { flex: 1; display: flex; flex-direction: column; align-items: center; gap: 4px; min-width: 0; }
.tile-icon { width: 22px; height: 22px; }
.tile-icon svg { width: 22px; height: 22px; }
.tile-num { font-size: 20px; font-weight: 700; line-height: 1; letter-spacing: -0.5px; }
.tile-unit { font-size: 11px; font-weight: 500; margin-left: 1px; opacity: 0.7; }
.tile-label { font-size: 10px; color: var(--text-ter); white-space: nowrap; }
.strip-divider { width: 1px; background: rgba(0,0,0,0.06); margin: 2px 6px; }

@keyframes livepulse {
  0%, 100% { opacity: 1; box-shadow: 0 0 0 0 rgba(16,124,16,0.4); }
  50% { opacity: 0.5; box-shadow: 0 0 0 5px rgba(16,124,16,0); }
}
@keyframes breath {
  0%, 100% { transform: scale(1); opacity: 1; }
  50% { transform: scale(1.12); opacity: 0.75; }
}
.tile-icon.breath { animation: breath 2.6s ease-in-out infinite; }
</style>

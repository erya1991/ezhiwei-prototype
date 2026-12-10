<script setup>
import { computed, ref, defineAsyncComponent } from 'vue'
import { useRouter } from 'vue-router'
import * as echarts from 'echarts'
import { useEcharts } from '../composables/useEcharts'
import { stats, hazards, trend30d, SPECIALTIES, STATUS } from '../data/safety'
import { SPECIALTY_LIST, STATUS_META } from '../data/specialtyTwinData'
import CenterTopCard from '../components/dashboard/CenterTopCard.vue'
import CenterBottomCard from '../components/dashboard/CenterBottomCard.vue'

const DigitalTwinModal = defineAsyncComponent(() =>
  import('../components/dashboard/twin/DigitalTwinModal.vue')
)

const router = useRouter()

// —— 弹出式数字孪生状态 ——
const twinOpen = ref(false)
const activeSpecialtyId = ref('pure-water')
const twinStatusById = Object.fromEntries(SPECIALTY_LIST.map(s => [s.id, s.status]))

function openSpecialtyTwin(specialtyId) {
  activeSpecialtyId.value = specialtyId || 'pure-water'
  twinOpen.value = true
}

// —— 左栏 · 安全态势 4 项核心指标 ——
const kpiItems = computed(() => [
  { key: 'total', value: stats.value.total, label: '隐患总数', sub: '全量累计排查', color: '#D93025',
    icon: '<svg viewBox="0 0 24 24" fill="none" stroke="#D93025" stroke-width="1.5"><path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>' },
  { key: 'closedRate', value: stats.value.closedRate + '%', label: '闭环率', sub: '已销项 / 总数', color: '#107C10',
    icon: '<svg viewBox="0 0 24 24" fill="none" stroke="#107C10" stroke-width="1.5"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>' },
  { key: 'risk', value: stats.value.riskIndex, label: '安全风险指数', sub: '随销项持续下降', color: '#FF9500',
    icon: '<svg viewBox="0 0 24 24" fill="none" stroke="#FF9500" stroke-width="1.5"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>' },
  { key: 'open', value: stats.value.open, label: '待整改', sub: '待派单+整改中+待复核', color: '#2173D8',
    icon: '<svg viewBox="0 0 24 24" fill="none" stroke="#2173D8" stroke-width="1.5"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>' }
])

// —— 左栏 · 闭环状态 ——
const statusRows = computed(() => [
  { status: 'pending', cls: 'warn', dot: 'orange', label: '待派单', count: stats.value.byStatus.pending },
  { status: 'rectifying', cls: 'info', dot: 'blue', label: '整改中', count: stats.value.byStatus.rectifying },
  { status: 'reviewing', cls: 'fire', dot: 'red', label: '待复核', count: stats.value.byStatus.reviewing },
  { status: 'closed', cls: 'ok', dot: 'green', label: '已销项', count: stats.value.byStatus.closed }
])

// —— 右栏 · 三重防线 ——
const sourceRows = [
  { source: 'device', label: '设备监测', sub: '事前 · 主动预警', color: '#00A6C8', target: '/twin',
    icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><path d="M3.27 6.96 12 12.01l8.73-5.05"/></svg>' },
  { source: 'ai', label: 'AI 巡检', sub: '事中 · 现场识别', color: '#7A5AF8', target: '/snapshot',
    icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>' },
  { source: 'expert', label: '医工委体检', sub: '事后 · 权威体检', color: '#2173D8', target: '/expert',
    icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M8 2v4"/><path d="M16 2v4"/><path d="M3 9h18"/><path d="M8 14l2 2 4-4"/></svg>' }
]

// —— 右栏 · 八大专项风险分布 ——
const maxSpec = computed(() => Math.max(1, ...Object.values(stats.value.bySpecialty)))
const specRows = computed(() => SPECIALTIES.map(s => ({
  ...s,
  count: stats.value.bySpecialty[s.id] || 0,
  twinStatus: twinStatusById[s.id] || 'normal'
})))

// —— 右栏 · 隐患趋势 ——
const trendRef = ref(null)
const trendChart = useEcharts(trendRef, () => ({
  tooltip: {
    trigger: 'axis',
    backgroundColor: 'rgba(255,255,255,0.94)',
    borderColor: 'rgba(0,0,0,0.08)',
    textStyle: { color: '#1D1D1D', fontSize: 11, fontWeight: 500 }
  },
  legend: { bottom: 0, textStyle: { fontSize: 10, color: '#6B6B6B' }, itemWidth: 10, itemHeight: 6, itemGap: 16 },
  grid: { left: 4, right: 12, top: 8, bottom: 26 },
  xAxis: {
    type: 'category', data: trend30d.labels,
    axisLine: { lineStyle: { color: 'rgba(0,0,0,0.06)' } },
    axisTick: { show: false },
    axisLabel: { color: '#9B9B9B', fontSize: 9, interval: 2 }
  },
  yAxis: {
    type: 'value',
    splitLine: { lineStyle: { color: 'rgba(0,0,0,0.04)' } },
    axisLabel: { color: '#9B9B9B', fontSize: 9 }
  },
  series: [
    {
      name: '发现隐患', type: 'line', smooth: true, symbol: 'none',
      lineStyle: { color: '#D93025', width: 1.5 },
      areaStyle: { color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [{ offset: 0, color: 'rgba(217,48,37,0.08)' }, { offset: 1, color: 'rgba(217,48,37,0)' }]) },
      data: trend30d.found
    },
    {
      name: '销项隐患', type: 'line', smooth: true, symbol: 'none',
      lineStyle: { color: '#107C10', width: 1.5 },
      areaStyle: { color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [{ offset: 0, color: 'rgba(16,124,16,0.08)' }, { offset: 1, color: 'rgba(16,124,16,0)' }]) },
      data: trend30d.closed
    }
  ]
}))

// —— 最新隐患（右栏底部备用，滚动 8 条）——
const recentHazards = computed(() =>
  [...hazards].sort((a, b) => (b.foundAt > a.foundAt ? 1 : -1)).slice(0, 8)
)

function handleSourceClick(s) {
  if (s.source === 'device') {
    openSpecialtyTwin('pure-water')
    return
  }
  go(s.target)
}

function go(path) { router.push(path) }
</script>

<template>
  <CenterTopCard />
  <CenterBottomCard />
  <DigitalTwinModal
    :visible="twinOpen"
    :initial-specialty-id="activeSpecialtyId"
    @close="twinOpen = false"
  />

  <div class="main">
    <!-- ===== 左栏 ===== -->
    <div class="left-panel">
      <div class="card">
        <div class="card-header">
          <span class="card-header-left">安全态势</span>
          <span class="card-subtitle">缺陷期 · 实时</span>
        </div>
        <div class="card-body">
          <div class="kpi-mini-grid">
            <div v-for="k in kpiItems" :key="k.key" class="kpi-mini-item">
              <div class="kpi-icon" v-html="k.icon"></div>
              <div class="kpi-mini-value" :style="{ color: k.color }">{{ k.value }}</div>
              <div class="kpi-mini-label">{{ k.label }}</div>
              <div class="kpi-mini-sub" style="color:var(--text-ter)">{{ k.sub }}</div>
            </div>
          </div>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <span class="card-header-left">隐患闭环状态</span>
          <span class="card-subtitle">点击查看</span>
        </div>
        <div class="card-body">
          <div class="todo-mini-list">
            <div
              v-for="r in statusRows" :key="r.status"
              class="todo-mini-item" :class="r.cls"
              @click="go(r.status === 'closed' ? '/hazards' : '/work-order')"
            >
              <div class="todo-mini-dot" :class="r.dot"></div>
              <div class="todo-mini-info">
                <div class="todo-mini-title">{{ r.label }}</div>
                <div class="todo-mini-meta">{{ STATUS[r.status].label }}</div>
              </div>
              <span class="todo-mini-count">{{ r.count }}</span>
              <span class="todo-mini-arrow">›</span>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- ===== 中栏：留空，透出效果图 ===== -->
    <div class="center-panel"></div>

    <!-- ===== 右栏 ===== -->
    <div class="right-panel">
      <div class="card">
        <div class="card-header">
          <span class="card-header-left">三重防线 · 隐患来源</span>
          <span class="card-subtitle">三只眼睛</span>
        </div>
        <div class="card-body">
          <div class="source-list">
            <div
              v-for="s in sourceRows" :key="s.source"
              class="source-item" @click="handleSourceClick(s)"
            >
              <div class="source-icon" :style="{ color: s.color }" v-html="s.icon"></div>
              <div class="source-info">
                <div class="source-name">{{ s.label }}</div>
                <div class="source-sub">{{ s.sub }}</div>
              </div>
              <div class="source-count" :style="{ color: s.color }">{{ stats.bySource[s.source] }}</div>
              <span class="source-arrow">›</span>
            </div>
          </div>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <span class="card-header-left">八大专项风险分布</span>
          <span class="card-subtitle spec-entry-hint">点击进入数字孪生 ›</span>
        </div>
        <div class="card-body">
          <div class="spec-list">
            <button
              v-for="s in specRows"
              :key="s.id"
              type="button"
              class="spec-row"
              :title="`点击打开${s.name}数字孪生监测`"
              @click="openSpecialtyTwin(s.id)"
            >
              <span class="spec-icon">{{ s.icon }}</span>
              <span class="spec-name">{{ s.short }}</span>
              <span class="spec-bar">
                <span class="spec-bar-fill" :style="{ width: (s.count / maxSpec * 100) + '%', background: s.color }"></span>
              </span>
              <span class="spec-count" :style="{ color: s.color }">{{ s.count }}</span>
              <span
                class="spec-status"
                :style="{
                  color: STATUS_META[s.twinStatus].textColor || STATUS_META[s.twinStatus].color,
                  background: STATUS_META[s.twinStatus].bg
                }"
              >
                {{ STATUS_META[s.twinStatus].label }}
              </span>
              <span class="spec-arrow">›</span>
            </button>
          </div>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <span class="card-header-left">隐患趋势</span>
          <span class="card-subtitle">近 30 天</span>
        </div>
        <div class="card-body">
          <div class="chart-container" ref="trendRef"></div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
/* 三重防线列表 */
.source-list { display: flex; flex-direction: column; gap: 6px; }
.source-item {
  display: flex; align-items: center; gap: 10px;
  padding: 10px 12px; border-radius: var(--radius-sm);
  cursor: pointer; transition: background var(--transition);
}
.source-item:hover { background: rgba(255,255,255,0.48); }
.source-icon { flex-shrink: 0; width: 22px; height: 22px; }
.source-icon svg { width: 22px; height: 22px; }
.source-info { flex: 1; min-width: 0; }
.source-name { font-size: 12px; font-weight: 500; color: var(--text); }
.source-sub { font-size: 10px; color: var(--text-ter); margin-top: 2px; }
.source-count { font-size: 18px; font-weight: 700; line-height: 1; }
.source-arrow { color: var(--text-ter); font-size: 14px; flex-shrink: 0; }

/* 闭环状态计数 */
.todo-mini-count { font-size: 18px; font-weight: 700; color: var(--text); flex-shrink: 0; }

/* 八大专项分布 */
.spec-entry-hint { color: var(--blue); font-weight: 500; }
.spec-list { display: flex; flex-direction: column; gap: 6px; }
.spec-row {
  display: flex; align-items: center; gap: 6px; width: 100%;
  border: 1px solid transparent; background: rgba(255,255,255,0.34);
  cursor: pointer; border-radius: 7px; padding: 4px 6px; text-align: left;
  transition: all var(--transition);
}
.spec-row:hover {
  background: rgba(232,241,252,0.78);
  border-color: rgba(33,115,216,0.25);
  transform: translateX(1px);
}
.spec-icon { flex-shrink: 0; width: 18px; text-align: center; font-size: 13px; }
.spec-name { flex-shrink: 0; width: 56px; font-size: 11px; color: var(--text); font-weight: 600; }
.spec-bar { flex: 1; height: 6px; background: rgba(0,0,0,0.06); border-radius: 999px; overflow: hidden; }
.spec-bar-fill { display: block; height: 100%; border-radius: 999px; transition: width 400ms ease; }
.spec-count { flex-shrink: 0; width: 16px; text-align: right; font-size: 12px; font-weight: 700; }
.spec-status { flex-shrink: 0; font-size: 10px; font-weight: 600; padding: 1px 5px; border-radius: 4px; line-height: 1.3; }
.spec-arrow { flex-shrink: 0; font-size: 13px; color: var(--text-ter); line-height: 1; }
.spec-row:hover .spec-arrow { color: var(--blue); }
</style>

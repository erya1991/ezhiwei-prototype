<script setup>
import { computed, ref, watch, nextTick, defineAsyncComponent } from 'vue'
import { useRouter } from 'vue-router'
import * as echarts from 'echarts'
import { useEcharts } from '../composables/useEcharts'
import { showToast } from '../composables/useToast'
import { SPECIALTY_LIST, STATUS_META } from '../data/specialtyTwinData'
import {
  TIME_RANGES,
  RISK_LEDGER_SUMMARY,
  DASHBOARD_BY_RANGE,
  RECENT_ACTIVITIES
} from '../data/dashboardV14'

const DigitalTwinModal = defineAsyncComponent(() =>
  import('../components/dashboard/twin/DigitalTwinModal.vue')
)

const router = useRouter()

// ==================== 顶部时间范围与刷新 ====================
const timeRange = ref('month')
const currentData = computed(() => DASHBOARD_BY_RANGE[timeRange.value] || DASHBOARD_BY_RANGE.month)

function refreshDashboard() {
  showToast('驾驶舱数据已与最新业务台账同步')
}

// ==================== 弹出式八大专项数字孪生 ====================
const twinOpen = ref(false)
const activeSpecialtyId = ref('pure-water')

function openSpecialtyTwin(specialtyId) {
  activeSpecialtyId.value = specialtyId || 'pure-water'
  twinOpen.value = true
}

const specialtyCards = computed(() =>
  SPECIALTY_LIST.map((s) => ({
    id: s.id,
    short: s.short,
    name: s.name,
    icon: s.icon,
    color: s.color,
    riskCount: s.riskCount,
    status: s.status,
    statusMeta: STATUS_META[s.status] || STATUS_META.normal,
    online: s.deviceSummary.online,
    total: s.deviceSummary.total
  }))
)

// ==================== 左栏：平台运维总览（4 项零重复核心指标） ====================
const overviewKpis = computed(() => {
  const h = currentData.value.hazard
  const w = currentData.value.workOrder
  return [
    {
      key: 'hazard',
      label: '待处理隐患',
      main: h.pending,
      total: h.total,
      color: '#D93025',
      sub: `已处理 ${h.resolved} · 闭环 ${h.closeRate}%`,
      target: '/hazards'
    },
    {
      key: 'workorder',
      label: '在办工单',
      main: w.inProgressTotal,
      total: w.total,
      color: '#2173D8',
      sub: `已关闭 ${w.closed} · 闭环 ${w.closeRate}%`,
      target: '/work-order'
    },
    {
      key: 'risk',
      label: '风险点 / 危险源',
      main: RISK_LEDGER_SUMMARY.totalPoints,
      total: RISK_LEDGER_SUMMARY.totalHazards,
      color: '#7A5AF8',
      sub: `全院专业通用 · 措施 ${RISK_LEDGER_SUMMARY.measureCoverage}%`,
      target: '/hazards'
    },
    {
      key: 'asset',
      label: '设备 / 责任主体',
      main: RISK_LEDGER_SUMMARY.deviceTotal,
      total: RISK_LEDGER_SUMMARY.subjectTotal,
      color: '#00A6C8',
      sub: '1院方 · 1总包 · 4分包',
      target: '/work-order'
    }
  ]
})

// ==================== 中栏上：工单四态闭环流转（V1.4 四态） ====================
const funnelSteps = computed(() => {
  const w = currentData.value.workOrder
  return [
    { key: 'pending', label: '待处理', desc: '自动分配主体', count: w.pending, color: '#FF9500' },
    { key: 'processing', label: '处理中', desc: '接单 / 主体转单', count: w.processing, color: '#2173D8' },
    { key: 'inspecting', label: '待验收', desc: '三方闭环验收', count: w.inspecting, color: '#7A5AF8' },
    { key: 'closed', label: '已关闭', desc: '隐患同步已处理', count: w.closed, color: '#107C10' }
  ]
})

// ==================== 右栏上：工单多维统计（3 Tab ECharts） ====================
const analysisTab = ref('category') // 'category' | 'source' | 'trend'
const analysisChartRef = ref(null)

function buildAnalysisOption() {
  const w = currentData.value.workOrder
  if (analysisTab.value === 'category') {
    const list = [...w.byCategory].reverse()
    return {
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'shadow' },
        backgroundColor: 'rgba(255,255,255,0.96)',
        borderColor: 'rgba(0,0,0,0.08)',
        textStyle: { color: '#1D1D1D', fontSize: 11 }
      },
      grid: { left: 68, right: 24, top: 6, bottom: 6 },
      xAxis: {
        type: 'value',
        show: false,
        max: (v) => Math.max(v.max + 2, 10)
      },
      yAxis: {
        type: 'category',
        data: list.map((i) => i.name),
        axisLine: { show: false },
        axisTick: { show: false },
        axisLabel: { color: '#4B5563', fontSize: 10 }
      },
      series: [
        {
          type: 'bar',
          barWidth: 8,
          data: list.map((i) => ({
            value: i.value,
            itemStyle: { color: i.color, borderRadius: [0, 4, 4, 0] }
          })),
          label: {
            show: true,
            position: 'right',
            color: '#1D1D1D',
            fontSize: 10,
            fontWeight: 600
          }
        }
      ]
    }
  }

  if (analysisTab.value === 'source') {
    return {
      tooltip: {
        trigger: 'item',
        formatter: '{b}：{c} 单 ({d}%)',
        backgroundColor: 'rgba(255,255,255,0.96)',
        borderColor: 'rgba(0,0,0,0.08)',
        textStyle: { color: '#1D1D1D', fontSize: 11 }
      },
      legend: {
        right: 4,
        top: 'middle',
        orient: 'vertical',
        itemWidth: 8,
        itemHeight: 8,
        textStyle: { fontSize: 10, color: '#4B5563' }
      },
      series: [
        {
          type: 'pie',
          radius: ['48%', '74%'],
          center: ['30%', '50%'],
          avoidLabelOverlap: true,
          itemStyle: { borderColor: '#fff', borderWidth: 2, borderRadius: 5 },
          label: { show: false },
          data: w.bySource.map((s) => ({
            name: s.name,
            value: s.value,
            itemStyle: { color: s.color }
          }))
        }
      ]
    }
  }

  return {
    tooltip: {
      trigger: 'axis',
      backgroundColor: 'rgba(255,255,255,0.96)',
      borderColor: 'rgba(0,0,0,0.08)',
      textStyle: { color: '#1D1D1D', fontSize: 11 }
    },
    legend: {
      bottom: 0,
      itemWidth: 10,
      itemHeight: 6,
      itemGap: 14,
      textStyle: { fontSize: 10, color: '#6B6B6B' }
    },
    grid: { left: 24, right: 10, top: 10, bottom: 24 },
    xAxis: {
      type: 'category',
      data: w.trend.labels,
      axisLine: { lineStyle: { color: 'rgba(0,0,0,0.08)' } },
      axisTick: { show: false },
      axisLabel: { color: '#9B9B9B', fontSize: 9 }
    },
    yAxis: {
      type: 'value',
      splitNumber: 3,
      splitLine: { lineStyle: { color: 'rgba(0,0,0,0.05)' } },
      axisLabel: { color: '#9B9B9B', fontSize: 9 }
    },
    series: [
      {
        name: '新增工单',
        type: 'line',
        smooth: true,
        symbol: 'none',
        lineStyle: { color: '#2173D8', width: 2 },
        areaStyle: {
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: 'rgba(33,115,216,0.18)' },
            { offset: 1, color: 'rgba(33,115,216,0.01)' }
          ])
        },
        data: w.trend.created
      },
      {
        name: '已关闭工单',
        type: 'line',
        smooth: true,
        symbol: 'none',
        lineStyle: { color: '#107C10', width: 2 },
        areaStyle: {
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: 'rgba(16,124,16,0.16)' },
            { offset: 1, color: 'rgba(16,124,16,0.01)' }
          ])
        },
        data: w.trend.closed
      }
    ]
  }
}

const analysisChart = useEcharts(analysisChartRef, buildAnalysisOption)

watch([analysisTab, timeRange], () => {
  nextTick(() => {
    analysisChart.setOption(buildAnalysisOption(), true)
    analysisChart.resize()
  })
})

// ==================== 右栏中：责任主体履约 / 物资消耗切换 ====================
const opsTab = ref('subjects') // 'subjects' | 'materials'

function go(path) {
  router.push(path)
}
</script>

<template>
  <DigitalTwinModal
    :visible="twinOpen"
    :initial-specialty-id="activeSpecialtyId"
    @close="twinOpen = false"
  />

  <div class="dash-v14">
    <!-- 顶部精简状态与筛选栏（不占用过多纵向空间，右边缘无裁切） -->
    <div class="dash-bar">
      <div class="dash-bar-left">
        <span class="dash-project-dot"></span>
        <span class="dash-project-name">南京市浦口人民医院 · 智慧后勤安全运维驾驶舱</span>
        <span class="dash-scope-chip">口径与台账实时一致</span>
      </div>
      <div class="dash-bar-right">
        <div class="range-group" role="tablist" aria-label="统计时间范围">
          <button
            v-for="r in TIME_RANGES"
            :key="r.key"
            type="button"
            class="range-btn"
            :class="{ active: timeRange === r.key }"
            @click="timeRange = r.key"
          >
            {{ r.label }}
          </button>
        </div>
        <span class="dash-updated">更新：{{ currentData.updatedAt }}</span>
        <button type="button" class="refresh-btn" @click="refreshDashboard">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
            <path d="M21 12a9 9 0 1 1-2.64-6.36" />
            <polyline points="21 3 21 9 15 9" />
          </svg>
          <span>刷新</span>
        </button>
      </div>
    </div>

    <!-- 主体三栏：左（家底与风险） / 中（闭环漏斗 + 建筑视野 + 八大专项） / 右（工单效能与动态） -->
    <div class="dash-grid">
      <!-- ===== 左栏 ===== -->
      <section class="col-left">
        <!-- 1. 平台运维总览 -->
        <div class="glass-card">
          <div class="gc-head">
            <span class="gc-title">平台运维总览</span>
            <span class="gc-sub">点击下钻台账</span>
          </div>
          <div class="kpi-4grid">
            <button
              v-for="k in overviewKpis"
              :key="k.key"
              type="button"
              class="kpi-tile"
              @click="go(k.target)"
            >
              <div class="kpi-tile-label">{{ k.label }}</div>
              <div class="kpi-tile-nums">
                <span class="kpi-main" :style="{ color: k.color }">{{ k.main }}</span>
                <span class="kpi-slash">/</span>
                <span class="kpi-total">{{ k.total }}</span>
              </div>
              <div class="kpi-tile-sub">{{ k.sub }}</div>
            </button>
          </div>
        </div>

        <!-- 2. 风险管控与隐患排查 -->
        <div class="glass-card col-grow">
          <div class="gc-head">
            <span class="gc-title">风险管控与隐患排查</span>
            <button type="button" class="gc-link" @click="go('/hazards')">隐患台账 ›</button>
          </div>

          <!-- 风险分级分布（LECD） -->
          <div class="sub-block">
            <div class="sb-row">
              <span class="sb-label">风险台账分级（LECD）</span>
              <span class="sb-meta">五类措施覆盖 {{ RISK_LEDGER_SUMMARY.measureCoverage }}%</span>
            </div>
            <div class="risk-stack-bar">
              <span class="rs-seg high" :style="{ flex: RISK_LEDGER_SUMMARY.high }" title="高风险"></span>
              <span class="rs-seg mid" :style="{ flex: RISK_LEDGER_SUMMARY.mid }" title="中风险"></span>
              <span class="rs-seg low" :style="{ flex: RISK_LEDGER_SUMMARY.low }" title="低风险"></span>
            </div>
            <div class="risk-legend">
              <span class="rl-item"><i class="dot high"></i>高风险 <b>{{ RISK_LEDGER_SUMMARY.high }}</b></span>
              <span class="rl-item"><i class="dot mid"></i>中风险 <b>{{ RISK_LEDGER_SUMMARY.mid }}</b></span>
              <span class="rl-item"><i class="dot low"></i>低风险 <b>{{ RISK_LEDGER_SUMMARY.low }}</b></span>
            </div>
          </div>

          <!-- 隐患两态闭环进度（待处理 vs 已处理） -->
          <div class="sub-block">
            <div class="sb-row">
              <span class="sb-label">隐患闭环进度（两态）</span>
              <span class="sb-rate">{{ currentData.hazard.closeRate }}%</span>
            </div>
            <div class="close-bar">
              <span class="cb-fill" :style="{ width: currentData.hazard.closeRate + '%' }"></span>
            </div>
            <div class="two-state-row">
              <div class="ts-pill pending">
                <span>待处理</span>
                <strong>{{ currentData.hazard.pending }}</strong>
              </div>
              <div class="ts-pill resolved">
                <span>已处理</span>
                <strong>{{ currentData.hazard.resolved }}</strong>
              </div>
            </div>
          </div>

          <!-- 隐患发现来源（突出 AI 随手拍） -->
          <div class="sub-block">
            <div class="sb-row">
              <span class="sb-label">隐患上报来源</span>
              <span class="sb-meta">均强制绑定风险点</span>
            </div>
            <div class="source-bars">
              <div
                v-for="s in currentData.hazard.bySource"
                :key="s.name"
                class="src-row"
              >
                <span class="src-name">{{ s.name }}</span>
                <span class="src-track">
                  <span
                    class="src-fill"
                    :style="{
                      width: (s.value / currentData.hazard.total * 100) + '%',
                      background: s.color
                    }"
                  ></span>
                </span>
                <span class="src-val">{{ s.value }}</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- ===== 中栏：工单闭环横条 + 医院全景视野 + 八大医疗专项 ===== -->
      <section class="col-center">
        <!-- 3. 极简工单四态闭环横条 -->
        <div class="glass-card funnel-card">
          <div class="funnel-steps">
            <template v-for="(st, idx) in funnelSteps" :key="st.key">
              <button type="button" class="funnel-node" @click="go('/work-order')">
                <div class="fn-top">
                  <span class="fn-dot" :style="{ background: st.color }"></span>
                  <span class="fn-label">{{ st.label }}</span>
                  <span class="fn-count" :style="{ color: st.color }">{{ st.count }}</span>
                </div>
                <div class="fn-desc">{{ st.desc }}</div>
              </button>
              <span v-if="idx < funnelSteps.length - 1" class="funnel-arrow">›</span>
            </template>
          </div>
          <div class="funnel-kpis">
            <div class="fk-item">
              <span class="fk-label">闭环率</span>
              <strong class="fk-val green">{{ currentData.workOrder.closeRate }}%</strong>
            </div>
            <div class="fk-sep"></div>
            <div class="fk-item">
              <span class="fk-label">平均实际处理</span>
              <strong class="fk-val blue">{{ currentData.workOrder.avgHandleHours }}h</strong>
            </div>
          </div>
        </div>

        <!-- 留白视野：完整展示无水印医院全景背景 -->
        <div class="center-skyline"></div>

        <!-- 4. 八大医疗专项 · 数字孪生监测（内容全保留，4×2 精致毛玻璃网格） -->
        <div class="glass-card twin-entry-card">
          <div class="gc-head">
            <span class="gc-title">八大医疗专项 · 数字孪生监测</span>
            <span class="gc-sub twin-hint">点击任意专业进入三维孪生视图 ›</span>
          </div>
          <div class="spec-grid">
            <button
              v-for="s in specialtyCards"
              :key="s.id"
              type="button"
              class="spec-tile"
              :class="`state-${s.status}`"
              :title="`点击打开${s.name}三维数字孪生`"
              @click="openSpecialtyTwin(s.id)"
            >
              <div class="st-top">
                <span class="st-icon">{{ s.icon }}</span>
                <span class="st-name">{{ s.short }}</span>
                <span
                  class="st-badge"
                  :style="{
                    color: s.statusMeta.textColor || s.statusMeta.color,
                    background: s.statusMeta.bg
                  }"
                >
                  {{ s.statusMeta.label }}
                </span>
              </div>
              <div class="st-bottom">
                <span class="st-meta">风险 <b :style="{ color: s.color }">{{ s.riskCount }}</b></span>
                <span class="st-sep">|</span>
                <span class="st-meta">设备 <b>{{ s.online }}/{{ s.total }}</b></span>
                <span class="st-go">3D ›</span>
              </div>
            </button>
          </div>
        </div>
      </section>

      <!-- ===== 右栏 ===== -->
      <section class="col-right">
        <!-- 5. 工单多维统计分析 -->
        <div class="glass-card">
          <div class="gc-head">
            <span class="gc-title">工单多维统计</span>
            <div class="mini-tabs">
              <button
                type="button"
                class="mt-btn"
                :class="{ active: analysisTab === 'category' }"
                @click="analysisTab = 'category'"
              >
                责任分类
              </button>
              <button
                type="button"
                class="mt-btn"
                :class="{ active: analysisTab === 'source' }"
                @click="analysisTab = 'source'"
              >
                来源
              </button>
              <button
                type="button"
                class="mt-btn"
                :class="{ active: analysisTab === 'trend' }"
                @click="analysisTab = 'trend'"
              >
                趋势
              </button>
            </div>
          </div>
          <div ref="analysisChartRef" class="analysis-chart"></div>
        </div>

        <!-- 6. 责任主体履约 / 工单物资消耗 -->
        <div class="glass-card">
          <div class="gc-head">
            <span class="gc-title">{{ opsTab === 'subjects' ? '责任主体履约效能' : '工单物资自动出库' }}</span>
            <div class="mini-tabs">
              <button
                type="button"
                class="mt-btn"
                :class="{ active: opsTab === 'subjects' }"
                @click="opsTab = 'subjects'"
              >
                主体履约
              </button>
              <button
                type="button"
                class="mt-btn"
                :class="{ active: opsTab === 'materials' }"
                @click="opsTab = 'materials'"
              >
                物资消耗
              </button>
            </div>
          </div>

          <div v-if="opsTab === 'subjects'" class="subject-list">
            <div v-for="sub in currentData.subjects" :key="sub.name" class="subject-row">
              <div class="sr-main">
                <div class="sr-title-line">
                  <span class="sr-role" :class="sub.role === '总包' ? 'gc' : 'sc'">{{ sub.role }}</span>
                  <span class="sr-name">{{ sub.name }}</span>
                </div>
                <div class="sr-scope">{{ sub.scope }}</div>
              </div>
              <div class="sr-metrics">
                <span class="sr-ratio"><b>{{ sub.closed }}</b>/{{ sub.total }}</span>
                <span class="sr-time">均时 {{ sub.avgHours }}h</span>
              </div>
            </div>
          </div>

          <div v-else class="material-panel">
            <div class="mat-summary">
              <span>关联出库 <b>{{ currentData.materials.outboundOrders }}</b> 单</span>
              <span class="mat-warn">库存预警 <b>{{ currentData.materials.lowStockAlerts }}</b> 项</span>
            </div>
            <div class="mat-list">
              <div v-for="m in currentData.materials.topItems" :key="m.name" class="mat-row">
                <div class="mr-info">
                  <span class="mr-name">{{ m.name }}</span>
                  <span class="mr-spec">{{ m.spec }}</span>
                </div>
                <span class="mr-qty">出库 {{ m.qty }}{{ m.unit }}</span>
                <span v-if="m.warn" class="mr-tag warn">低库存</span>
                <span v-else class="mr-tag ok">余 {{ m.stock }}</span>
              </div>
            </div>
          </div>
        </div>

        <!-- 7. 最新业务闭环动态 -->
        <div class="glass-card col-grow">
          <div class="gc-head">
            <span class="gc-title">最新闭环动态</span>
            <span class="gc-sub">全流程实时追踪</span>
          </div>
          <div class="activity-list">
            <button
              v-for="act in RECENT_ACTIVITIES"
              :key="act.id"
              type="button"
              class="act-row"
              @click="go(act.target)"
            >
              <span class="act-tag" :class="act.tagType">{{ act.tag }}</span>
              <div class="act-body">
                <div class="act-title">{{ act.title }}</div>
                <div class="act-meta">{{ act.meta }}</div>
              </div>
              <span class="act-time">{{ act.time }}</span>
            </button>
          </div>
        </div>
      </section>
    </div>
  </div>
</template>

<style scoped>
.dash-v14 {
  position: fixed;
  top: var(--topbar-h);
  left: var(--sidebar-w);
  right: 0;
  bottom: 0;
  padding: 10px 16px 12px;
  display: flex;
  flex-direction: column;
  gap: 10px;
  overflow: hidden;
}

/* ===== 顶部精简状态栏 ===== */
.dash-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  height: 34px;
  padding: 0 12px;
  background: rgba(255, 255, 255, 0.72);
  backdrop-filter: blur(20px) saturate(1.5);
  -webkit-backdrop-filter: blur(20px) saturate(1.5);
  border: 1px solid var(--border);
  border-radius: 10px;
  flex-shrink: 0;
}
.dash-bar-left {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}
.dash-project-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--green);
  flex-shrink: 0;
}
.dash-project-name {
  font-size: 13px;
  font-weight: 700;
  color: var(--text);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.dash-scope-chip {
  font-size: 10px;
  font-weight: 600;
  color: var(--blue);
  background: var(--blue-light);
  padding: 2px 7px;
  border-radius: 999px;
  white-space: nowrap;
}
.dash-bar-right {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-shrink: 0;
}
.range-group {
  display: inline-flex;
  background: rgba(0, 0, 0, 0.04);
  padding: 2px;
  border-radius: 7px;
}
.range-btn {
  border: none;
  background: transparent;
  padding: 3px 9px;
  font-size: 11px;
  font-weight: 500;
  color: var(--text-sec);
  border-radius: 5px;
  cursor: pointer;
  transition: all 150ms ease;
}
.range-btn.active {
  background: #fff;
  color: var(--blue);
  font-weight: 600;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08);
}
.dash-updated {
  font-size: 11px;
  color: var(--text-ter);
  white-space: nowrap;
}
.refresh-btn {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  height: 24px;
  padding: 0 9px;
  border-radius: 6px;
  border: 1px solid rgba(33, 115, 216, 0.22);
  background: rgba(255, 255, 255, 0.85);
  color: var(--blue);
  font-size: 11px;
  font-weight: 600;
  cursor: pointer;
  transition: all 150ms ease;
}
.refresh-btn svg {
  width: 12px;
  height: 12px;
}
.refresh-btn:hover {
  background: var(--blue-light);
}

/* ===== 三栏网格 ===== */
.dash-grid {
  flex: 1;
  min-height: 0;
  display: grid;
  grid-template-columns: 286px minmax(0, 1fr) 348px;
  gap: 12px;
}

.col-left,
.col-center,
.col-right {
  min-width: 0;
  min-height: 0;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.glass-card {
  background: rgba(255, 255, 255, 0.72);
  backdrop-filter: blur(22px) saturate(1.5);
  -webkit-backdrop-filter: blur(22px) saturate(1.5);
  border: 1px solid rgba(255, 255, 255, 0.7);
  box-shadow: 0 4px 18px rgba(18, 42, 76, 0.07);
  border-radius: 14px;
  padding: 11px 13px;
  display: flex;
  flex-direction: column;
  min-height: 0;
}
.col-grow {
  flex: 1;
}

.gc-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 9px;
  flex-shrink: 0;
}
.gc-title {
  font-size: 13px;
  font-weight: 700;
  color: var(--text);
  display: flex;
  align-items: center;
  gap: 7px;
  white-space: nowrap;
}
.gc-title::before {
  content: '';
  width: 3px;
  height: 13px;
  border-radius: 2px;
  background: var(--blue);
}
.gc-sub {
  font-size: 10px;
  color: var(--text-ter);
  white-space: nowrap;
}
.gc-link {
  border: none;
  background: transparent;
  font-size: 11px;
  font-weight: 600;
  color: var(--blue);
  cursor: pointer;
  white-space: nowrap;
}
.twin-hint {
  color: var(--blue);
  font-weight: 500;
}

/* ===== 左栏 1：平台运维总览 2×2 ===== */
.kpi-4grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
}
.kpi-tile {
  border: 1px solid rgba(0, 0, 0, 0.05);
  background: rgba(255, 255, 255, 0.68);
  border-radius: 10px;
  padding: 9px 10px;
  text-align: left;
  cursor: pointer;
  transition: all 160ms ease;
}
.kpi-tile:hover {
  background: rgba(255, 255, 255, 0.94);
  border-color: rgba(33, 115, 216, 0.25);
  transform: translateY(-1px);
}
.kpi-tile-label {
  font-size: 11px;
  font-weight: 600;
  color: var(--text-sec);
  white-space: nowrap;
}
.kpi-tile-nums {
  display: flex;
  align-items: baseline;
  gap: 2px;
  margin-top: 4px;
}
.kpi-main {
  font-size: 22px;
  font-weight: 700;
  line-height: 1.05;
  letter-spacing: -0.5px;
}
.kpi-slash {
  font-size: 12px;
  color: var(--text-ter);
  margin: 0 1px;
}
.kpi-total {
  font-size: 12px;
  font-weight: 600;
  color: var(--text-sec);
}
.kpi-tile-sub {
  font-size: 10px;
  color: var(--text-ter);
  margin-top: 4px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

/* ===== 左栏 2：风险管控与隐患排查 ===== */
.sub-block {
  padding: 9px 10px;
  border-radius: 10px;
  background: rgba(246, 249, 254, 0.72);
  border: 1px solid rgba(0, 0, 0, 0.04);
  margin-bottom: 8px;
}
.sub-block:last-child {
  margin-bottom: 0;
}
.sb-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 7px;
}
.sb-label {
  font-size: 11px;
  font-weight: 600;
  color: var(--text);
}
.sb-meta {
  font-size: 10px;
  color: var(--text-ter);
}
.sb-rate {
  font-size: 13px;
  font-weight: 700;
  color: var(--green);
}

.risk-stack-bar {
  display: flex;
  height: 8px;
  border-radius: 999px;
  overflow: hidden;
  gap: 2px;
  margin-bottom: 7px;
}
.rs-seg.high { background: #D93025; }
.rs-seg.mid { background: #FF9500; }
.rs-seg.low { background: #2173D8; }

.risk-legend {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 11px;
  color: var(--text-sec);
}
.rl-item {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}
.rl-item b {
  color: var(--text);
  font-weight: 700;
}
.rl-item .dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
}
.rl-item .dot.high { background: #D93025; }
.rl-item .dot.mid { background: #FF9500; }
.rl-item .dot.low { background: #2173D8; }

.close-bar {
  height: 7px;
  background: rgba(217, 48, 37, 0.14);
  border-radius: 999px;
  overflow: hidden;
  margin-bottom: 8px;
}
.cb-fill {
  display: block;
  height: 100%;
  background: linear-gradient(90deg, #2173D8, #107C10);
  border-radius: 999px;
  transition: width 360ms ease;
}
.two-state-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
}
.ts-pill {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 5px 9px;
  border-radius: 7px;
  font-size: 11px;
}
.ts-pill.pending {
  background: var(--red-bg);
  color: var(--red);
}
.ts-pill.resolved {
  background: var(--green-bg);
  color: var(--green);
}
.ts-pill strong {
  font-size: 14px;
  font-weight: 700;
}

.source-bars {
  display: flex;
  flex-direction: column;
  gap: 7px;
}
.src-row {
  display: flex;
  align-items: center;
  gap: 8px;
}
.src-name {
  width: 72px;
  flex-shrink: 0;
  font-size: 11px;
  color: var(--text-sec);
}
.src-track {
  flex: 1;
  height: 6px;
  background: rgba(0, 0, 0, 0.06);
  border-radius: 999px;
  overflow: hidden;
}
.src-fill {
  display: block;
  height: 100%;
  border-radius: 999px;
}
.src-val {
  width: 20px;
  text-align: right;
  font-size: 11px;
  font-weight: 700;
  color: var(--text);
}

/* ===== 中栏上：极简工单四态闭环横条 ===== */
.funnel-card {
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 9px 14px;
  flex-shrink: 0;
}
.funnel-steps {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  min-width: 0;
}
.funnel-node {
  flex: 1;
  border: 1px solid rgba(0, 0, 0, 0.05);
  background: rgba(255, 255, 255, 0.65);
  border-radius: 9px;
  padding: 6px 9px;
  text-align: left;
  cursor: pointer;
  transition: all 150ms ease;
  min-width: 0;
}
.funnel-node:hover {
  background: rgba(255, 255, 255, 0.96);
  border-color: rgba(33, 115, 216, 0.25);
}
.fn-top {
  display: flex;
  align-items: center;
  gap: 5px;
}
.fn-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  flex-shrink: 0;
}
.fn-label {
  font-size: 11px;
  font-weight: 600;
  color: var(--text);
}
.fn-count {
  margin-left: auto;
  font-size: 16px;
  font-weight: 700;
  line-height: 1;
}
.fn-desc {
  font-size: 10px;
  color: var(--text-ter);
  margin-top: 3px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.funnel-arrow {
  color: var(--text-ter);
  font-size: 15px;
  flex-shrink: 0;
}
.funnel-kpis {
  display: flex;
  align-items: center;
  gap: 12px;
  padding-left: 12px;
  border-left: 1px solid var(--border);
  flex-shrink: 0;
}
.fk-item {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
}
.fk-label {
  font-size: 10px;
  color: var(--text-ter);
  white-space: nowrap;
}
.fk-val {
  font-size: 16px;
  font-weight: 700;
  line-height: 1.2;
}
.fk-val.green { color: var(--green); }
.fk-val.blue { color: var(--blue); }
.fk-sep {
  width: 1px;
  height: 24px;
  background: var(--border);
}

.center-skyline {
  flex: 1;
  min-height: 40px;
  pointer-events: none;
}

/* ===== 中栏下：八大医疗专项 4×2 网格 ===== */
.twin-entry-card {
  flex-shrink: 0;
  padding: 10px 13px 11px;
}
.spec-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 8px;
}
.spec-tile {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 9px 10px 8px 12px;
  border-radius: 10px;
  border: 1px solid rgba(33, 115, 216, 0.14);
  background: rgba(255, 255, 255, 0.82);
  text-align: left;
  cursor: pointer;
  overflow: hidden;
  transition: all 170ms ease;
}
.spec-tile::before {
  content: '';
  position: absolute;
  left: 0;
  top: 0;
  bottom: 0;
  width: 3px;
  background: rgba(33, 115, 216, 0.25);
}
.spec-tile.state-alarm {
  border-color: rgba(217, 48, 37, 0.28);
  background: rgba(255, 250, 250, 0.9);
}
.spec-tile.state-alarm::before { background: #D93025; }
.spec-tile.state-warn {
  border-color: rgba(255, 149, 0, 0.32);
  background: rgba(255, 253, 248, 0.9);
}
.spec-tile.state-warn::before { background: #FF9500; }

.spec-tile:hover {
  transform: translateY(-2px);
  border-color: var(--blue);
  box-shadow: 0 6px 16px rgba(33, 115, 216, 0.14);
  background: #fff;
}
.st-top {
  display: flex;
  align-items: center;
  gap: 5px;
}
.st-icon {
  font-size: 16px;
  flex-shrink: 0;
}
.st-name {
  font-size: 12px;
  font-weight: 700;
  color: var(--text);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.st-badge {
  margin-left: auto;
  font-size: 10px;
  font-weight: 600;
  padding: 1px 6px;
  border-radius: 999px;
  flex-shrink: 0;
}
.st-bottom {
  display: flex;
  align-items: center;
  gap: 5px;
  font-size: 10px;
  color: var(--text-sec);
}
.st-meta b {
  font-weight: 700;
  color: var(--text);
}
.st-sep {
  color: rgba(0, 0, 0, 0.16);
}
.st-go {
  margin-left: auto;
  font-weight: 600;
  color: var(--blue);
  opacity: 0.72;
}
.spec-tile:hover .st-go {
  opacity: 1;
}

/* ===== 右栏：Tab 按钮 + 图表 + 主体履约/物资 + 动态 ===== */
.mini-tabs {
  display: inline-flex;
  background: rgba(0, 0, 0, 0.05);
  border-radius: 6px;
  padding: 2px;
  gap: 2px;
}
.mt-btn {
  border: none;
  background: transparent;
  padding: 2px 7px;
  border-radius: 4px;
  font-size: 10px;
  font-weight: 500;
  color: var(--text-sec);
  cursor: pointer;
}
.mt-btn.active {
  background: #fff;
  color: var(--blue);
  font-weight: 600;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.06);
}

.analysis-chart {
  width: 100%;
  height: 158px;
}

/* 责任主体履约 */
.subject-list {
  display: flex;
  flex-direction: column;
  gap: 5px;
}
.subject-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 5px 8px;
  border-radius: 8px;
  background: rgba(246, 249, 254, 0.78);
}
.sr-main {
  min-width: 0;
  flex: 1;
}
.sr-title-line {
  display: flex;
  align-items: center;
  gap: 5px;
}
.sr-role {
  font-size: 9px;
  font-weight: 700;
  padding: 1px 5px;
  border-radius: 4px;
  flex-shrink: 0;
}
.sr-role.gc { background: #E8F1FC; color: #2173D8; }
.sr-role.sc { background: #E8F4E8; color: #107C10; }
.sr-name {
  font-size: 11px;
  font-weight: 600;
  color: var(--text);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.sr-scope {
  font-size: 10px;
  color: var(--text-ter);
  margin-top: 1px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.sr-metrics {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  flex-shrink: 0;
}
.sr-ratio {
  font-size: 11px;
  color: var(--text-sec);
}
.sr-ratio b {
  color: var(--green);
  font-weight: 700;
}
.sr-time {
  font-size: 10px;
  color: var(--blue);
  font-weight: 500;
}

/* 物资自动出库 */
.material-panel {
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.mat-summary {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 11px;
  color: var(--text-sec);
  padding: 5px 8px;
  border-radius: 7px;
  background: var(--blue-light);
}
.mat-summary b {
  color: var(--blue);
}
.mat-warn b {
  color: var(--red);
}
.mat-list {
  display: flex;
  flex-direction: column;
  gap: 5px;
}
.mat-row {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 5px 8px;
  border-radius: 7px;
  background: rgba(246, 249, 254, 0.78);
  font-size: 11px;
}
.mr-info {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
}
.mr-name {
  font-weight: 600;
  color: var(--text);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.mr-spec {
  font-size: 9px;
  color: var(--text-ter);
}
.mr-qty {
  font-weight: 600;
  color: var(--blue);
  white-space: nowrap;
}
.mr-tag {
  font-size: 9px;
  font-weight: 600;
  padding: 1px 5px;
  border-radius: 4px;
  white-space: nowrap;
}
.mr-tag.warn { background: var(--red-bg); color: var(--red); }
.mr-tag.ok { background: var(--green-bg); color: var(--green); }

/* 最新闭环动态 */
.activity-list {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.act-row {
  display: flex;
  align-items: flex-start;
  gap: 7px;
  padding: 6px 8px;
  border-radius: 8px;
  border: 1px solid transparent;
  background: rgba(246, 249, 254, 0.75);
  text-align: left;
  cursor: pointer;
  transition: all 150ms ease;
}
.act-row:hover {
  background: #fff;
  border-color: rgba(33, 115, 216, 0.22);
}
.act-tag {
  font-size: 9px;
  font-weight: 700;
  padding: 2px 5px;
  border-radius: 4px;
  flex-shrink: 0;
  margin-top: 1px;
}
.act-tag.primary { background: var(--blue-light); color: var(--blue); }
.act-tag.info { background: #F2EEFF; color: #7A5AF8; }
.act-tag.warning { background: var(--orange-bg); color: #8A4B00; }
.act-tag.success { background: var(--green-bg); color: var(--green); }

.act-body {
  flex: 1;
  min-width: 0;
}
.act-title {
  font-size: 11px;
  font-weight: 600;
  color: var(--text);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.act-meta {
  font-size: 10px;
  color: var(--text-ter);
  margin-top: 2px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.act-time {
  font-size: 10px;
  color: var(--text-ter);
  flex-shrink: 0;
  white-space: nowrap;
}

/* ===== 1366×768 紧凑自适应 ===== */
@media (max-width: 1440px) {
  .dash-v14 {
    padding: 8px 12px 10px;
    gap: 8px;
  }
  .dash-grid {
    grid-template-columns: 256px minmax(0, 1fr) 316px;
    gap: 10px;
  }
  .glass-card {
    padding: 9px 11px;
  }
  .kpi-main {
    font-size: 19px;
  }
  .analysis-chart {
    height: 136px;
  }
  .spec-tile {
    padding: 7px 8px 7px 10px;
  }
  .st-name {
    font-size: 11px;
  }
  .funnel-kpis {
    gap: 8px;
    padding-left: 8px;
  }
  .fk-val {
    font-size: 14px;
  }
}
</style>

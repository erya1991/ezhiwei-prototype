<script setup>
import { computed, ref, defineAsyncComponent } from 'vue'
import { useRouter } from 'vue-router'
import { showToast } from '../composables/useToast'
import { SPECIALTY_LIST, STATUS_META } from '../data/specialtyTwinData'
import {
  TIME_RANGES,
  RISK_BASE,
  DASHBOARD_BY_RANGE
} from '../data/dashboardV14'
import SourceDonutChart from '../components/dashboard/charts/SourceDonutChart.vue'
import HazardPieChart from '../components/dashboard/charts/HazardPieChart.vue'
import SevenSystemsChart from '../components/dashboard/charts/SevenSystemsChart.vue'
import TrendAreaChart from '../components/dashboard/charts/TrendAreaChart.vue'

const DigitalTwinModal = defineAsyncComponent(() =>
  import('../components/dashboard/twin/DigitalTwinModal.vue')
)

const router = useRouter()

// ==================== 顶部时间范围与刷新 ====================
const timeRange = ref('month')
const currentData = computed(() => DASHBOARD_BY_RANGE[timeRange.value] || DASHBOARD_BY_RANGE.month)

function refreshDashboard() {
  showToast('维保期驾驶舱数据已同步至最新台账')
}

// ==================== 弹出式八大医疗专项数字孪生 ====================
const twinOpen = ref(false)
const activeSpecialtyId = ref('pure-water')

function openSpecialtyTwin(specialtyId) {
  activeSpecialtyId.value = specialtyId || 'pure-water'
  twinOpen.value = true
}

const SPECIALTY_SVG_ICONS = {
  'medical-gas': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v3m-4 2h8a2 2 0 0 1 2 2v8a3 3 0 0 1-3 3H9a3 3 0 0 1-3-3v-8a2 2 0 0 1 2-2z"/><path d="M10 13h4m-2-2v4"/></svg>',
  'pure-water': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"/></svg>',
  purification: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9.59 4.59A2 2 0 1 1 11 8H2m10.59 11.41A2 2 0 1 0 14 16H2m15.73-8.27A2.5 2.5 0 1 1 19.5 12H2"/></svg>',
  radiation: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="2.5"/><path d="M12 3v4m7.8 9.5l-3.5-2M4.2 16.5l3.5-2"/></svg>',
  logistics: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/></svg>',
  sewage: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12c2-2 4-2 6 0s4 2 6 0 4-2 6 0"/><path d="M2 17c2-2 4-2 6 0s4 2 6 0 4-2 6 0"/><path d="M12 3v5m-3-2l3 2 3-2"/></svg>',
  call: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>',
  hyperbaric: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="7" width="20" height="10" rx="5"/><circle cx="8" cy="12" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="16" cy="12" r="1.5"/></svg>'
}

const specialtyCards = computed(() =>
  SPECIALTY_LIST.map((s) => ({
    id: s.id,
    short: s.short,
    name: s.name,
    svgIcon: SPECIALTY_SVG_ICONS[s.id] || SPECIALTY_SVG_ICONS['pure-water'],
    color: s.color,
    riskCount: s.riskCount,
    status: s.status,
    statusMeta: STATUS_META[s.status] || STATUS_META.normal,
    online: s.deviceSummary.online,
    total: s.deviceSummary.total
  }))
)

function go(path) {
  router.push(path)
}

// ==================== 中央中：七大系统维保总览图表控制 ====================
const sevenChartTab = ref('orders') // 'orders' 维保工单态势 | 'devices' 在管设备分布

function handleSevenSystemSelect(sys) {
  if (!sys) return
  if (sys.isCore) {
    openSpecialtyTwin('pure-water')
    return
  }
  router.push('/work-order')
}
</script>

<template>
  <DigitalTwinModal
    :visible="twinOpen"
    :initial-specialty-id="activeSpecialtyId"
    @close="twinOpen = false"
  />

  <div class="dash-bigscreen">
    <!-- 顶部大屏导航状态条 -->
    <header class="bs-header">
      <div class="bs-head-left">
        <span class="bs-live-dot"></span>
        <h1 class="bs-title">南京市浦口人民医院 · 维保期安全运维总览</h1>
        <span class="bs-role-chip">总包统筹分包 · 七大系统</span>
      </div>
      <div class="bs-head-right">
        <div class="bs-range-tabs" role="tablist" aria-label="统计周期">
          <button
            v-for="r in TIME_RANGES"
            :key="r.key"
            type="button"
            class="bs-range-btn"
            :class="{ active: timeRange === r.key }"
            @click="timeRange = r.key"
          >
            {{ r.label }}
          </button>
        </div>
        <span class="bs-updated">更新 {{ currentData.updatedAt }}</span>
        <button type="button" class="bs-refresh" @click="refreshDashboard">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M21 12a9 9 0 1 1-2.64-6.36" />
            <polyline points="21 3 21 9 15 9" />
          </svg>
          <span>刷新</span>
        </button>
      </div>
    </header>

    <!-- 主体大屏三区：左(源头与风险) · 中(全域总览 + 七大系统 + 八大医疗专项) · 右(分包履约与督办) -->
    <div class="bs-grid">
      <!-- ==================== 左翼（约 23%）：源头与风险底数 ==================== -->
      <section class="bs-col-side">
        <!-- 1. 问题与隐患来源（总包自查 vs 院方提报） -->
        <div class="bs-card">
          <div class="card-head">
            <span class="card-title">问题来源构成</span>
          </div>

          <div class="source-split-cards">
            <div class="ss-box primary">
              <div class="ss-label">总包自查（AI+巡检）</div>
              <div class="ss-val-row">
                <strong class="ss-num">{{ currentData.sources.selfCheck }}</strong>
                <span class="ss-pct">{{ currentData.sources.selfRate }}%</span>
              </div>
            </div>
            <div class="ss-box teal">
              <div class="ss-label">院方科室提报</div>
              <div class="ss-val-row">
                <strong class="ss-num">{{ currentData.sources.hospitalReport }}</strong>
                <span class="ss-pct">{{ currentData.sources.hospitalRate }}%</span>
              </div>
            </div>
          </div>

          <div class="source-chart">
            <SourceDonutChart
              :total="currentData.sources.total"
              :self-check="currentData.sources.selfCheck"
              :hospital-report="currentData.sources.hospitalReport"
              :self-rate="currentData.sources.selfRate"
              :hospital-rate="currentData.sources.hospitalRate"
            />
          </div>
        </div>

        <!-- 2. 风险管控与隐患闭环 -->
        <div class="bs-card bs-grow">
          <div class="card-head">
            <span class="card-title">风险管控与隐患闭环</span>
            <button type="button" class="card-link" @click="go('/hazards')">隐患台账 ›</button>
          </div>

          <div class="risk-summary-box">
            <div class="rs-top">
              <span class="rs-label">全院风险点台账</span>
              <strong class="rs-total">{{ RISK_BASE.total }} 处</strong>
            </div>
            <div class="risk-3grid">
              <div class="rk-pill high">
                <span>高风险</span>
                <strong>{{ RISK_BASE.high }}</strong>
              </div>
              <div class="rk-pill mid">
                <span>中风险</span>
                <strong>{{ RISK_BASE.mid }}</strong>
              </div>
              <div class="rk-pill low">
                <span>低风险</span>
                <strong>{{ RISK_BASE.low }}</strong>
              </div>
            </div>
          </div>

          <div class="hazard-close-box">
            <div class="hc-top">
              <span class="hc-label">隐患闭环率</span>
            </div>
            <div class="hc-pie-row">
              <div class="hc-pie-canvas">
                <HazardPieChart
                  :resolved="currentData.hazard.resolved"
                  :pending="currentData.hazard.pending"
                  :total="currentData.hazard.total"
                  :close-rate="currentData.hazard.closeRate"
                />
              </div>
              <div class="hc-pie-legend">
                <button type="button" class="hpl-item resolved" @click="go('/hazards')">
                  <span class="hpl-dot"></span>
                  <span class="hpl-lbl">已处理</span>
                  <strong class="hpl-val">{{ currentData.hazard.resolved }}</strong>
                </button>
                <button type="button" class="hpl-item pending" @click="go('/hazards')">
                  <span class="hpl-dot"></span>
                  <span class="hpl-lbl">待处理</span>
                  <strong class="hpl-val">{{ currentData.hazard.pending }}</strong>
                </button>
                <div class="hpl-total">
                  <span>总数</span>
                  <b>{{ currentData.hazard.total }} 项</b>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- ==================== 正中 C 位（约 52%）：平台运维总览 + 七大系统 + 八大医疗专项 ==================== -->
      <section class="bs-col-center">
        <!-- 3. 维保期全域核心总览（超大字号核心指标带） -->
        <div class="center-hero-strip">
          <button type="button" class="hero-kpi" @click="go('/work-order')">
            <div class="hk-label">维保在管设备</div>
            <div class="hk-num-row">
              <strong class="hk-num primary">{{ currentData.overview.totalDevices }}</strong>
              <span class="hk-unit">台套</span>
            </div>
            <div class="hk-foot">覆盖七大专业系统</div>
          </button>

          <button type="button" class="hero-kpi" @click="go('/work-order')">
            <div class="hk-label">当前在办维保单</div>
            <div class="hk-num-row">
              <strong class="hk-num warn">{{ currentData.overview.inProgressOrders }}</strong>
              <span class="hk-unit">单</span>
            </div>
            <div class="hk-state-pills">
              <span class="sp-wait">待接 {{ currentData.overview.orderStates.pending }}</span>
              <span class="sp-proc">处理 {{ currentData.overview.orderStates.processing }}</span>
              <span class="sp-insp">待验 {{ currentData.overview.orderStates.inspecting }}</span>
            </div>
          </button>

          <button type="button" class="hero-kpi" @click="go('/work-order')">
            <div class="hk-label">维保工单闭环率</div>
            <div class="hk-num-row">
              <strong class="hk-num green">{{ currentData.overview.closeRate }}</strong>
              <span class="hk-unit">%</span>
            </div>
            <div class="hk-foot">已关闭 {{ currentData.overview.closedOrders }} / {{ currentData.overview.totalOrders }} 单</div>
          </button>

          <div class="hero-kpi static">
            <div class="hk-label">平均实际处置时长</div>
            <div class="hk-num-row">
              <strong class="hk-num cyan">{{ currentData.overview.avgHandleHours }}</strong>
              <span class="hk-unit">小时</span>
            </div>
            <div class="hk-foot">24h 及时率 {{ currentData.overview.timelyRate }}%</div>
          </div>
        </div>

        <!-- 4. 七大系统维保态势总览（纯 Vue + 原生矢量组合图：维保工单态势 / 在管设备分布） -->
        <div class="bs-card seven-systems-card">
          <div class="card-head">
            <span class="card-title">七大系统维保总览</span>
            <div class="bs-range-tabs seven-tabs" role="tablist" aria-label="七大系统图表维度">
              <button
                type="button"
                class="bs-range-btn"
                :class="{ active: sevenChartTab === 'orders' }"
                @click="sevenChartTab = 'orders'"
              >
                维保工单态势
              </button>
              <button
                type="button"
                class="bs-range-btn"
                :class="{ active: sevenChartTab === 'devices' }"
                @click="sevenChartTab = 'devices'"
              >
                在管设备分布
              </button>
            </div>
          </div>

          <div class="seven-chart">
            <SevenSystemsChart
              :systems="currentData.systems"
              :mode="sevenChartTab"
              :total-devices="currentData.overview.totalDevices"
              @select="handleSevenSystemSelect"
            />
          </div>
        </div>

        <!-- 5. 八大医疗专项 · 三维数字孪生监测（内容全保留，大字高对比 4×2 卡片） -->
        <div class="bs-card twin-grid-card">
          <div class="card-head">
            <span class="card-title">八大医疗专项 · 数字孪生监测</span>
            <span class="card-link">点击任意专项弹出 3D 孪生 ›</span>
          </div>

          <div class="eight-spec-grid">
            <button
              v-for="s in specialtyCards"
              :key="s.id"
              type="button"
              class="spec-card"
              :class="`state-${s.status}`"
              :title="`点击打开${s.name}数字孪生`"
              @click="openSpecialtyTwin(s.id)"
            >
              <div class="sc-top">
                <span
                  class="sc-icon-svg"
                  :style="{ color: s.color, background: s.color + '16' }"
                  v-html="s.svgIcon"
                ></span>
                <span class="sc-name">{{ s.short }}</span>
                <span
                  class="sc-badge"
                  :style="{
                    color: s.statusMeta.textColor || s.statusMeta.color,
                    background: s.statusMeta.bg
                  }"
                >
                  {{ s.statusMeta.label }}
                </span>
              </div>
              <div class="sc-bottom">
                <span class="sc-stat">风险 <b :style="{ color: s.color }">{{ s.riskCount }}</b></span>
                <span class="sc-stat">在线 <b>{{ s.online }}/{{ s.total }}</b></span>
              </div>
            </button>
          </div>
        </div>
      </section>

      <!-- ==================== 右翼（约 25%）：分包履约与重点督办 ==================== -->
      <section class="bs-col-side">
        <!-- 6. 分包单位履约督办排行 -->
        <div class="bs-card">
          <div class="card-head">
            <span class="card-title">分包单位履约督办</span>
            <button type="button" class="card-link" @click="go('/work-order')">工单台账 ›</button>
          </div>

          <div class="vendor-list">
            <div v-for="v in currentData.vendors" :key="v.name" class="vendor-row">
              <div class="vr-top">
                <div class="vr-title-wrap">
                  <span class="vr-name">{{ v.name }}</span>
                  <span class="vr-scope">{{ v.scope }}</span>
                </div>
                <span class="vr-pending" :class="{ warn: v.inProgress >= 3 }">
                  在办 {{ v.inProgress }}
                </span>
              </div>
              <div class="vr-bottom">
                <div class="vr-bar-track">
                  <span class="vr-bar-fill" :style="{ width: v.closeRate + '%' }"></span>
                </div>
                <span class="vr-rate">{{ v.closeRate }}%</span>
                <span class="vr-time">均 {{ v.avgHours }}h</span>
              </div>
            </div>
          </div>
        </div>

        <!-- 7. 重点督办预警 & 维保闭环趋势 -->
        <div class="bs-card bs-grow">
          <div class="card-head">
            <span class="card-title">重点督办与闭环趋势</span>
            <span class="card-tag">超期零容忍</span>
          </div>

          <div class="supervise-strip">
            <div class="sup-tile" :class="currentData.supervision.overdue > 0 ? 'alarm' : 'ok'">
              <span class="sup-lbl">超24h滞留单</span>
              <strong class="sup-val">{{ currentData.supervision.overdue }}</strong>
            </div>
            <button
              type="button"
              class="sup-tile clickable alarm"
              :title="`点击定位：${currentData.supervision.highRiskLabel}`"
              @click="openSpecialtyTwin(currentData.supervision.highRiskTargetId)"
            >
              <span class="sup-lbl">高风险未销号</span>
              <strong class="sup-val">{{ currentData.supervision.highRiskActive }}</strong>
            </button>
            <button type="button" class="sup-tile clickable info" @click="go('/work-order')">
              <span class="sup-lbl">待院方验收</span>
              <strong class="sup-val">{{ currentData.supervision.awaitingAccept }}</strong>
            </button>
          </div>

          <div class="trend-chart">
            <TrendAreaChart
              :labels="currentData.trend.labels"
              :created="currentData.trend.created"
              :closed="currentData.trend.closed"
            />
          </div>
        </div>
      </section>
    </div>
  </div>
</template>

<style scoped>
/* 铺满工作区并遮罩原医院底图，呈现清爽高对比的蓝白大屏底板 */
.dash-bigscreen {
  position: fixed;
  top: var(--topbar-h);
  left: var(--sidebar-w);
  right: 0;
  bottom: 0;
  z-index: 2;
  padding: 12px 16px 14px;
  display: flex;
  flex-direction: column;
  gap: 12px;
  overflow: hidden;
  background-color: #EDF3FA;
  background-image:
    radial-gradient(circle at 50% 0%, rgba(33, 115, 216, 0.08) 0%, transparent 55%),
    linear-gradient(180deg, #F3F7FC 0%, #E7EFF9 100%);
}

/* ===== 顶部状态条 ===== */
.bs-header {
  height: 40px;
  padding: 0 14px;
  border-radius: 12px;
  background: rgba(255, 255, 255, 0.92);
  border: 1px solid rgba(33, 115, 216, 0.14);
  box-shadow: 0 2px 10px rgba(15, 38, 72, 0.05);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-shrink: 0;
}
.bs-head-left {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
}
.bs-live-dot {
  width: 9px;
  height: 9px;
  border-radius: 50%;
  background: #107C10;
  box-shadow: 0 0 0 3px rgba(16, 124, 16, 0.18);
  flex-shrink: 0;
}
.bs-title {
  font-size: 16px;
  font-weight: 700;
  color: #0F172A;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.bs-role-chip {
  font-size: 12px;
  font-weight: 600;
  color: #2173D8;
  background: #E8F1FC;
  padding: 3px 10px;
  border-radius: 999px;
  white-space: nowrap;
}
.bs-head-right {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-shrink: 0;
}
.bs-range-tabs {
  display: inline-flex;
  background: #EEF3FA;
  padding: 3px;
  border-radius: 8px;
  gap: 2px;
}
.bs-range-btn {
  border: none;
  background: transparent;
  padding: 4px 12px;
  border-radius: 6px;
  font-size: 12px;
  font-weight: 600;
  color: #475569;
  cursor: pointer;
  transition: all 150ms ease;
}
.bs-range-btn.active {
  background: #fff;
  color: #2173D8;
  box-shadow: 0 1px 4px rgba(15, 38, 72, 0.1);
}
.bs-updated {
  font-size: 12px;
  color: #64748B;
  white-space: nowrap;
}
.bs-refresh {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  height: 28px;
  padding: 0 12px;
  border-radius: 7px;
  border: 1px solid rgba(33, 115, 216, 0.25);
  background: #fff;
  color: #2173D8;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
}
.bs-refresh svg { width: 13px; height: 13px; }
.bs-refresh:hover { background: #E8F1FC; }

/* ===== 主体三栏：左 22fr · 中 54fr · 右 24fr ===== */
.bs-grid {
  flex: 1;
  min-height: 0;
  display: grid;
  grid-template-columns: 22fr 54fr 24fr;
  gap: 12px;
}
.bs-col-side,
.bs-col-center {
  min-width: 0;
  min-height: 0;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.bs-card {
  background: rgba(255, 255, 255, 0.92);
  border: 1px solid rgba(33, 115, 216, 0.12);
  border-radius: 16px;
  padding: 14px 16px;
  box-shadow: 0 4px 18px rgba(15, 38, 72, 0.05);
  display: flex;
  flex-direction: column;
  min-height: 0;
}
.bs-grow { flex: 1; }

.card-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 10px;
  flex-shrink: 0;
}
.card-title {
  font-size: 16px;
  font-weight: 700;
  color: #0F172A;
  display: flex;
  align-items: center;
  gap: 8px;
  white-space: nowrap;
}
.card-title::before {
  content: '';
  width: 4px;
  height: 16px;
  border-radius: 2px;
  background: #2173D8;
}
.card-tag {
  font-size: 12px;
  font-weight: 500;
  color: #64748B;
  white-space: nowrap;
}
.card-link {
  border: none;
  background: transparent;
  font-size: 12px;
  font-weight: 600;
  color: #2173D8;
  cursor: pointer;
  white-space: nowrap;
}

/* ==================== 左翼：问题来源与风险销号 ==================== */
.source-split-cards {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
  margin-bottom: 8px;
}
.ss-box {
  padding: 10px 12px;
  border-radius: 11px;
  background: #F4F8FD;
  border: 1px solid rgba(33, 115, 216, 0.12);
}
.ss-box.teal {
  background: #F0FAF9;
  border-color: rgba(0, 184, 169, 0.2);
}
.ss-label {
  font-size: 12px;
  font-weight: 600;
  color: #475569;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.ss-val-row {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  margin-top: 4px;
}
.ss-num {
  font-size: 26px;
  font-weight: 700;
  line-height: 1.1;
  color: #2173D8;
}
.ss-box.teal .ss-num { color: #009B8E; }
.ss-pct {
  font-size: 13px;
  font-weight: 700;
  color: #334155;
}
.source-chart {
  width: 100%;
  height: 158px;
}

.risk-summary-box {
  padding: 11px 12px;
  border-radius: 12px;
  background: #F7FAFE;
  border: 1px solid rgba(0, 0, 0, 0.05);
  margin-bottom: 10px;
}
.rs-top {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  margin-bottom: 8px;
}
.rs-label { font-size: 13px; font-weight: 600; color: #334155; }
.rs-total { font-size: 18px; font-weight: 700; color: #0F172A; }

.risk-3grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 8px;
}
.rk-pill {
  padding: 8px 6px;
  border-radius: 9px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
  font-size: 12px;
  font-weight: 600;
}
.rk-pill strong { font-size: 20px; font-weight: 700; line-height: 1.1; }
.rk-pill.high { background: #FDE8E7; color: #D93025; }
.rk-pill.mid { background: #FFF4E5; color: #B26200; }
.rk-pill.low { background: #E8F1FC; color: #2173D8; }

.hazard-close-box {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 11px 12px;
  border-radius: 12px;
  background: #F7FAFE;
  border: 1px solid rgba(0, 0, 0, 0.05);
}
.hc-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-shrink: 0;
}
.hc-label { font-size: 13px; font-weight: 600; color: #334155; }
.hc-pie-row {
  flex: 1;
  min-height: 0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
.hc-pie-canvas {
  flex: 1;
  min-width: 0;
  height: 100%;
  min-height: 174px;
  display: flex;
  align-items: center;
  justify-content: center;
}
.hc-pie-legend {
  width: 112px;
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
  gap: 7px;
}
.hpl-item {
  border: none;
  padding: 7px 9px;
  border-radius: 9px;
  display: flex;
  align-items: center;
  gap: 6px;
  cursor: pointer;
  transition: transform 140ms ease, filter 140ms ease;
}
.hpl-item:hover {
  transform: translateX(2px);
  filter: brightness(0.97);
}
.hpl-item.resolved { background: #EAF2FD; color: #1D63C8; }
.hpl-item.pending { background: #FFF6E5; color: #D97706; }
.hpl-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  flex-shrink: 0;
}
.hpl-item.resolved .hpl-dot { background: #2F80ED; }
.hpl-item.pending .hpl-dot { background: #F59E0B; }
.hpl-lbl {
  font-size: 12px;
  font-weight: 600;
  white-space: nowrap;
}
.hpl-val {
  margin-left: auto;
  font-size: 17px;
  font-weight: 800;
  line-height: 1;
}
.hpl-total {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 3px 8px 0;
  font-size: 12px;
  color: #64748B;
}
.hpl-total b {
  font-size: 13px;
  font-weight: 700;
  color: #0F172A;
}

/* ==================== 中央 C 位：全域总览横幅 ==================== */
.center-hero-strip {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 10px;
  flex-shrink: 0;
}
.hero-kpi {
  background: rgba(255, 255, 255, 0.96);
  border: 1px solid rgba(33, 115, 216, 0.16);
  border-radius: 14px;
  padding: 13px 15px;
  text-align: left;
  box-shadow: 0 4px 16px rgba(15, 38, 72, 0.06);
  cursor: pointer;
  transition: all 160ms ease;
}
.hero-kpi.static { cursor: default; }
.hero-kpi:not(.static):hover {
  transform: translateY(-2px);
  border-color: #2173D8;
}
.hk-label {
  font-size: 14px;
  font-weight: 600;
  color: #475569;
  white-space: nowrap;
}
.hk-num-row {
  display: flex;
  align-items: baseline;
  gap: 5px;
  margin-top: 6px;
}
.hk-num {
  font-size: 38px;
  font-weight: 800;
  line-height: 1.04;
  letter-spacing: -0.8px;
}
.hk-num.primary { color: #2173D8; }
.hk-num.warn { color: #E67E00; }
.hk-num.green { color: #107C10; }
.hk-num.cyan { color: #008CA8; }
.hk-unit { font-size: 15px; font-weight: 600; color: #64748B; }
.hk-foot {
  margin-top: 6px;
  font-size: 13px;
  color: #64748B;
  white-space: nowrap;
}
.hk-state-pills {
  margin-top: 6px;
  display: flex;
  align-items: center;
  gap: 7px;
  font-size: 13px;
  font-weight: 600;
  white-space: nowrap;
}
.sp-wait { color: #B26200; }
.sp-proc { color: #2173D8; }
.sp-insp { color: #7A5AF8; }

/* ==================== 中央：七大系统维保总览图表 ==================== */
.seven-systems-card {
  flex: 1.15;
  min-height: 0;
}
.seven-tabs .bs-range-btn {
  padding: 3px 10px;
}
.seven-chart {
  flex: 1;
  width: 100%;
  min-height: 170px;
}

/* ==================== 中央下：八大医疗专项 4×2 ==================== */
.twin-grid-card {
  flex: 0.9;
  min-height: 0;
}
.eight-spec-grid {
  flex: 1;
  min-height: 0;
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  grid-template-rows: repeat(2, minmax(0, 1fr));
  gap: 9px;
}
.spec-card {
  position: relative;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  padding: 10px 12px;
  border-radius: 12px;
  border: 1px solid rgba(33, 115, 216, 0.16);
  background: #F8FBFF;
  text-align: left;
  cursor: pointer;
  overflow: hidden;
  transition: all 160ms ease;
}
.spec-card::before {
  content: '';
  position: absolute;
  left: 0;
  top: 0;
  bottom: 0;
  width: 4px;
  background: rgba(33, 115, 216, 0.25);
}
.spec-card.state-alarm {
  border-color: rgba(217, 48, 37, 0.35);
  background: #FFF9F9;
}
.spec-card.state-alarm::before { background: #D93025; }
.spec-card.state-warn {
  border-color: rgba(255, 149, 0, 0.38);
  background: #FFFCF6;
}
.spec-card.state-warn::before { background: #FF9500; }

.spec-card:hover {
  transform: translateY(-2px);
  border-color: #2173D8;
  background: #fff;
  box-shadow: 0 6px 16px rgba(33, 115, 216, 0.14);
}
.sc-top {
  display: flex;
  align-items: center;
  gap: 8px;
}
.sc-icon-svg {
  width: 28px;
  height: 28px;
  border-radius: 8px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}
.sc-icon-svg :deep(svg) {
  width: 17px;
  height: 17px;
  display: block;
}
.sc-name {
  font-size: 16px;
  font-weight: 700;
  color: #0F172A;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.sc-badge {
  margin-left: auto;
  font-size: 12px;
  font-weight: 600;
  padding: 2px 8px;
  border-radius: 999px;
  flex-shrink: 0;
}
.sc-bottom {
  display: flex;
  align-items: center;
  gap: 12px;
  font-size: 13px;
  color: #64748B;
  white-space: nowrap;
}
.sc-stat { display: inline-flex; align-items: baseline; gap: 4px; white-space: nowrap; }
.sc-stat b { font-size: 15px; font-weight: 700; color: #0F172A; }

/* ==================== 右翼：分包履约与重点督办 ==================== */
.vendor-list {
  display: flex;
  flex-direction: column;
  gap: 9px;
}
.vendor-row {
  padding: 9px 11px;
  border-radius: 10px;
  background: #F6F9FE;
  border: 1px solid rgba(0, 0, 0, 0.04);
}
.vr-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
.vr-title-wrap {
  display: flex;
  align-items: baseline;
  gap: 6px;
  min-width: 0;
}
.vr-name {
  font-size: 13px;
  font-weight: 700;
  color: #0F172A;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.vr-scope {
  font-size: 12px;
  color: #64748B;
  white-space: nowrap;
}
.vr-pending {
  font-size: 12px;
  font-weight: 700;
  color: #2173D8;
  background: #E8F1FC;
  padding: 2px 7px;
  border-radius: 6px;
  flex-shrink: 0;
}
.vr-pending.warn {
  color: #D93025;
  background: #FDE8E7;
}
.vr-bottom {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 7px;
}
.vr-bar-track {
  flex: 1;
  height: 7px;
  background: rgba(0, 0, 0, 0.07);
  border-radius: 999px;
  overflow: hidden;
}
.vr-bar-fill {
  display: block;
  height: 100%;
  background: linear-gradient(90deg, #2173D8, #107C10);
  border-radius: 999px;
}
.vr-rate { font-size: 13px; font-weight: 700; color: #107C10; }
.vr-time { font-size: 12px; font-weight: 600; color: #475569; white-space: nowrap; }

.supervise-strip {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 8px;
  margin-bottom: 6px;
  flex-shrink: 0;
}
.sup-tile {
  border: 1px solid transparent;
  padding: 9px 8px;
  border-radius: 10px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
  text-align: center;
}
.sup-tile.clickable { cursor: pointer; transition: transform 150ms ease; }
.sup-tile.clickable:hover { transform: translateY(-1px); }
.sup-tile.ok { background: #E8F4E8; color: #107C10; }
.sup-tile.alarm { background: #FDE8E7; color: #D93025; border-color: rgba(217, 48, 37, 0.22); }
.sup-tile.info { background: #E8F1FC; color: #2173D8; border-color: rgba(33, 115, 216, 0.2); }
.sup-lbl { font-size: 12px; font-weight: 600; white-space: nowrap; }
.sup-val { font-size: 24px; font-weight: 800; line-height: 1.1; }

.trend-chart {
  flex: 1;
  min-height: 120px;
  width: 100%;
}

/* ==================== 1366×768 大屏紧凑自适应 ==================== */
@media (max-width: 1440px) {
  .dash-bigscreen {
    padding: 8px 12px 10px;
    gap: 8px;
  }
  .bs-header {
    height: 36px;
    padding: 0 12px;
  }
  .bs-title { font-size: 15px; }
  .bs-grid { gap: 9px; }
  .bs-col-side, .bs-col-center { gap: 9px; }
  .bs-card { padding: 10px 12px; border-radius: 13px; }
  .card-head { margin-bottom: 7px; }
  .card-title { font-size: 15px; }

  .ss-num { font-size: 22px; }
  .source-chart { height: 118px; }
  .risk-summary-box { padding: 8px 10px; margin-bottom: 8px; }
  .hazard-close-box { padding: 8px 10px; gap: 4px; }
  .hc-pie-row { gap: 6px; }
  .hc-pie-canvas { min-width: 0; min-height: 122px; }
  .hc-pie-legend { width: 98px; gap: 4px; }
  .hpl-item { padding: 5px 7px; gap: 5px; }
  .hpl-lbl { font-size: 11px; }
  .hpl-val { font-size: 15px; }
  .hpl-total { padding: 2px 6px 0; font-size: 11px; }

  .hero-kpi { padding: 9px 11px; }
  .hk-num { font-size: 30px; }
  .hk-label { font-size: 13px; }
  .hk-unit { font-size: 13px; }
  .hk-foot, .hk-state-pills { font-size: 12px; margin-top: 3px; }

  .seven-chart { min-height: 136px; }

  .eight-spec-grid { gap: 7px; }
  .spec-card { padding: 8px 10px; }
  .sc-icon-svg { width: 24px; height: 24px; border-radius: 6px; }
  .sc-icon-svg :deep(svg) { width: 15px; height: 15px; }
  .sc-name { font-size: 14px; }
  .sc-badge { font-size: 11px; padding: 2px 6px; }
  .sc-bottom { gap: 10px; font-size: 12px; }
  .sc-stat b { font-size: 14px; }

  .vendor-list { gap: 6px; }
  .vendor-row { padding: 7px 9px; }
  .vr-scope { display: none; }
  .sup-val { font-size: 20px; }
  .trend-chart { min-height: 98px; }
}
</style>

<script setup>
import { ref, computed, watch, nextTick, onMounted, onBeforeUnmount } from 'vue'
import * as echarts from 'echarts'
import { showToast } from '../../../composables/useToast'
import {
  SPECIALTY_LIST,
  STATUS_META,
  HAZARD_STATUS_META,
  CURVE_TIMES,
  getSpecialtyById,
  getParamStatus
} from '../../../data/specialtyTwinData'
import TwinModelViewer from './TwinModelViewer.vue'

const props = defineProps({
  visible: { type: Boolean, default: false },
  initialSpecialtyId: { type: String, default: 'pure-water' }
})

const emit = defineEmits(['close'])

const activeId = ref(props.initialSpecialtyId || 'pure-water')
const selectedHotspotKey = ref('')

const activeSpec = computed(() => getSpecialtyById(activeId.value))
const activeStatusMeta = computed(() => STATUS_META[activeSpec.value.status] || STATUS_META.normal)

// 扁平化参数查找表，供热点参数联动使用
const flatParamMap = computed(() => {
  const map = new Map()
  activeSpec.value.groups.forEach((g) => {
    g.params.forEach((p) => map.set(p.label, p))
  })
  return map
})

const selectedHotspotDetail = computed(() => {
  if (!selectedHotspotKey.value) return null
  const hs = activeSpec.value.hotspots.find((h) => h.key === selectedHotspotKey.value)
  if (!hs) return null
  const params = hs.params
    .map((label) => flatParamMap.value.get(label))
    .filter(Boolean)
  const linkedHazards = hs.hazards
    .map((id) => activeSpec.value.hazards.find((h) => h.id === id))
    .filter(Boolean)
  return { ...hs, paramItems: params, linkedHazards }
})

const latestAlarm = computed(() => activeSpec.value.alarms[0] || null)

function selectSpecialty(id) {
  if (id === activeId.value) return
  activeId.value = id
  selectedHotspotKey.value = ''
}

function handleMarkerClick(hotspot) {
  selectedHotspotKey.value = selectedHotspotKey.value === hotspot.key ? '' : hotspot.key
}

function handleSimulateHazard() {
  showToast(`已生成【${activeSpec.value.short}】疑似隐患单，已同步至隐患台账`)
}

function closeModal() {
  emit('close')
}

// ESC 快捷键关闭
function onKeydown(e) {
  if (e.key === 'Escape' && props.visible) {
    closeModal()
  }
}

// ==================== 右侧趋势图（ECharts 动态管理，切换专业自动重建） ====================
const curveDomMap = new Map()
const chartInstances = new Map()

function setCurveRef(key, el) {
  if (el) {
    curveDomMap.set(key, el)
  } else {
    curveDomMap.delete(key)
  }
}

function disposeAllCharts() {
  chartInstances.forEach((inst) => inst.dispose())
  chartInstances.clear()
}

function buildCurveOption(curve) {
  const opt = {
    tooltip: {
      trigger: 'axis',
      backgroundColor: 'rgba(255, 255, 255, 0.96)',
      borderColor: 'rgba(0, 0, 0, 0.08)',
      textStyle: { color: '#1D1D1D', fontSize: 11 },
      formatter(params) {
        const pt = params[0]
        if (!pt) return ''
        return `${pt.axisValue}<br/>${curve.name}：<b>${pt.value} ${curve.unit}</b>`
      }
    },
    grid: { left: 32, right: 10, top: 12, bottom: 18 },
    xAxis: {
      type: 'category',
      data: CURVE_TIMES,
      boundaryGap: false,
      axisLine: { lineStyle: { color: 'rgba(0,0,0,0.08)' } },
      axisTick: { show: false },
      axisLabel: { color: '#9B9B9B', fontSize: 9, interval: 2 }
    },
    yAxis: {
      type: 'value',
      scale: true,
      splitNumber: 3,
      splitLine: { lineStyle: { color: 'rgba(0,0,0,0.05)' } },
      axisLabel: { color: '#9B9B9B', fontSize: 9 }
    },
    series: [
      {
        type: 'line',
        data: curve.points,
        smooth: true,
        symbol: 'circle',
        symbolSize: 4,
        showSymbol: false,
        lineStyle: { color: curve.color, width: 2 },
        itemStyle: { color: curve.color },
        areaStyle: {
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: curve.color + '33' },
            { offset: 1, color: curve.color + '04' }
          ])
        }
      }
    ]
  }
  if (curve.limit !== null && curve.limit !== undefined) {
    opt.series[0].markLine = {
      silent: true,
      symbol: 'none',
      lineStyle: { color: '#D93025', type: 'dashed', width: 1 },
      label: {
        show: true,
        position: 'insideEndTop',
        formatter: curve.limitLabel || `限值 ${curve.limit}`,
        color: '#D93025',
        fontSize: 9
      },
      data: [{ yAxis: curve.limit }]
    }
  }
  return opt
}

function renderCurves() {
  if (!props.visible) return
  disposeAllCharts()
  nextTick(() => {
    activeSpec.value.curves.forEach((c) => {
      const el = curveDomMap.get(c.key)
      if (!el || el.clientWidth === 0) return
      const inst = echarts.init(el, null, { renderer: 'svg' })
      inst.setOption(buildCurveOption(c))
      chartInstances.set(c.key, inst)
    })
  })
}

function handleWindowResize() {
  chartInstances.forEach((inst) => inst.resize())
}

watch(
  () => props.visible,
  (val) => {
    if (val) {
      activeId.value = props.initialSpecialtyId || 'pure-water'
      selectedHotspotKey.value = ''
      nextTick(() => renderCurves())
    } else {
      disposeAllCharts()
    }
  }
)

watch(
  () => props.initialSpecialtyId,
  (val) => {
    if (props.visible && val) {
      activeId.value = val
      selectedHotspotKey.value = ''
    }
  }
)

watch(activeId, () => {
  if (props.visible) {
    nextTick(() => renderCurves())
  }
})

onMounted(() => {
  window.addEventListener('keydown', onKeydown)
  window.addEventListener('resize', handleWindowResize)
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKeydown)
  window.removeEventListener('resize', handleWindowResize)
  disposeAllCharts()
})
</script>

<template>
  <Transition name="twin-modal">
    <div v-if="visible" class="twin-modal-backdrop" role="dialog" aria-modal="true" :aria-label="`${activeSpec.name}数字孪生监测`">
      <div class="twin-modal-shell">
        <!-- 1. 顶部信息栏 -->
        <header class="twin-header">
          <div class="twin-header-left">
            <span class="twin-spec-badge" :style="{ background: activeSpec.color + '18', color: activeSpec.color }">
              {{ activeSpec.icon }}
            </span>
            <div class="twin-title-wrap">
              <div class="twin-title-row">
                <h2 class="twin-title">{{ activeSpec.name }} · 数字孪生监测</h2>
                <span
                  class="twin-state-pill"
                  :style="{
                    color: activeStatusMeta.textColor || activeStatusMeta.color,
                    background: activeStatusMeta.bg
                  }"
                >
                  <span class="state-dot" :style="{ background: activeStatusMeta.color }"></span>
                  运行{{ activeStatusMeta.label }}
                </span>
              </div>
              <p class="twin-subtitle">
                {{ activeSpec.desc }} · <span>{{ activeSpec.location }}</span>
              </p>
            </div>
          </div>

          <div class="twin-header-right">
            <span class="monitor-time">监测时间：{{ activeSpec.monitorTime }}</span>
            <button type="button" class="close-btn" title="关闭并返回驾驶舱 (ESC)" @click="closeModal">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
              <span>返回驾驶舱</span>
            </button>
          </div>
        </header>

        <!-- 2. 八大专业横向切换条 -->
        <nav class="specialty-strip" aria-label="八大医疗专项切换">
          <button
            v-for="item in SPECIALTY_LIST"
            :key="item.id"
            type="button"
            class="spec-tab"
            :class="{ active: item.id === activeId }"
            @click="selectSpecialty(item.id)"
          >
            <span class="spec-tab-icon">{{ item.icon }}</span>
            <div class="spec-tab-info">
              <div class="spec-tab-name">{{ item.short }}</div>
              <div class="spec-tab-meta">
                <span class="spec-tab-dot" :style="{ background: STATUS_META[item.status].color }"></span>
                <span>{{ STATUS_META[item.status].label }}</span>
                <span class="spec-tab-risk" :style="{ color: item.color }">风险 {{ item.riskCount }}</span>
              </div>
            </div>
          </button>
        </nav>

        <!-- 3. 主体区：中央大尺寸 3D 视口 + 右侧监测数据面板 -->
        <div class="twin-body">
          <!-- 中央 3D 模型核心区 -->
          <section class="stage-col">
            <div class="stage-floating-head">
              <div class="stage-model-meta">
                <span class="stage-model-title">{{ activeSpec.modelTitle }}</span>
                <span class="stage-model-chip">
                  {{ activeSpec.modelType === 'glb' ? 'GLB 实景模型' : '3D 设备孪生模型' }}
                </span>
              </div>
              <!-- 快捷热点芯片，方便小屏或精准点击 -->
              <div class="stage-hotspot-chips">
                <button
                  v-for="hs in activeSpec.hotspots"
                  :key="hs.key"
                  type="button"
                  class="hs-chip"
                  :class="[hs.status, { active: selectedHotspotKey === hs.key }]"
                  @click="handleMarkerClick(hs)"
                >
                  <span class="hs-chip-dot"></span>
                  {{ hs.label }}
                </button>
              </div>
            </div>

            <div class="stage-canvas-wrap">
              <TwinModelViewer
                :specialty-id="activeSpec.id"
                :model-type="activeSpec.modelType"
                :model-src="activeSpec.modelSrc || ''"
                :hotspots="activeSpec.hotspots"
                :selected-hotspot-key="selectedHotspotKey"
                :active="visible"
                :fit-scale="activeSpec.modelFitScale || 1"
                @marker-click="handleMarkerClick"
              />
            </div>
          </section>

          <!-- 右侧监测数据面板 -->
          <aside class="data-col">
            <!-- 已选中监测点详情卡片 -->
            <div v-if="selectedHotspotDetail" class="data-card hotspot-focus-card">
              <div class="dc-head">
                <div class="dc-title">
                  监测点详情 · {{ selectedHotspotDetail.label }}
                </div>
                <div class="dc-head-right">
                  <span
                    class="mini-status-tag"
                    :style="{
                      color: STATUS_META[selectedHotspotDetail.status].textColor || STATUS_META[selectedHotspotDetail.status].color,
                      background: STATUS_META[selectedHotspotDetail.status].bg
                    }"
                  >
                    {{ STATUS_META[selectedHotspotDetail.status].label }}
                  </span>
                  <button type="button" class="text-btn" @click="selectedHotspotKey = ''">收起</button>
                </div>
              </div>
              <div class="hf-device-name">{{ selectedHotspotDetail.deviceName }}</div>
              <div class="hf-params">
                <div v-for="p in selectedHotspotDetail.paramItems" :key="p.label" class="hf-param-item">
                  <span class="hf-param-label">{{ p.label }}</span>
                  <span class="hf-param-val" :style="{ color: STATUS_META[getParamStatus(p)].color }">
                    {{ p.value }}<i>{{ p.unit }}</i>
                  </span>
                </div>
              </div>
              <div class="hf-hazards">
                <div class="hf-sub-title">关联隐患</div>
                <div v-if="selectedHotspotDetail.linkedHazards.length" class="hf-hazard-list">
                  <div v-for="hz in selectedHotspotDetail.linkedHazards" :key="hz.id" class="hf-hazard-row">
                    <span class="hz-id">{{ hz.id }}</span>
                    <span class="hz-title">{{ hz.title }}</span>
                    <span class="hz-status" :style="{ color: HAZARD_STATUS_META[hz.status].color }">
                      {{ HAZARD_STATUS_META[hz.status].label }}
                    </span>
                  </div>
                </div>
                <div v-else class="hf-empty">当前测点暂无未闭环关联隐患</div>
              </div>
            </div>

            <!-- 异常提示横幅 -->
            <div v-if="activeSpec.suspectBanner" class="suspect-banner" :class="activeSpec.status">
              <div class="sb-text">
                <div class="sb-title">{{ activeSpec.suspectBanner.title }}</div>
                <div class="sb-desc">{{ activeSpec.suspectBanner.desc }}</div>
              </div>
              <button type="button" class="sb-btn" @click="handleSimulateHazard">生成隐患</button>
            </div>

            <!-- 关键运行指标 2x2 -->
            <div class="kpi-grid">
              <div v-for="k in activeSpec.kpis" :key="k.key" class="kpi-box">
                <div class="kpi-head-row">
                  <span class="kpi-label">{{ k.label }}</span>
                  <span class="kpi-status-dot" :style="{ background: STATUS_META[getParamStatus(k)].color }"></span>
                </div>
                <div class="kpi-val" :style="{ color: STATUS_META[getParamStatus(k)].color }">
                  {{ k.value }}<span v-if="k.unit" class="kpi-unit">{{ k.unit }}</span>
                </div>
                <div class="kpi-desc">{{ k.desc }}</div>
              </div>
            </div>

            <!-- 近期趋势曲线 -->
            <div class="data-card">
              <div class="dc-head">
                <span class="dc-title">近期监测趋势</span>
                <span class="dc-sub">今日 08:00 - 13:30</span>
              </div>
              <div v-for="c in activeSpec.curves" :key="`${activeSpec.id}-${c.key}`" class="curve-item">
                <div class="curve-meta">
                  <span class="curve-name">{{ c.name }}</span>
                  <span class="curve-now" :style="{ color: c.color }">
                    {{ c.points[c.points.length - 1] }} {{ c.unit }}
                  </span>
                </div>
                <div class="curve-canvas" :ref="(el) => setCurveRef(c.key, el)"></div>
              </div>
            </div>

            <!-- 分组运行参数 -->
            <div class="data-card">
              <div class="dc-head">
                <span class="dc-title">设备运行参数</span>
                <span class="dc-sub">点击 3D 热点可定位</span>
              </div>
              <div v-for="g in activeSpec.groups" :key="g.name" class="param-group">
                <div class="pg-name">{{ g.name }}</div>
                <div class="pg-grid">
                  <div
                    v-for="p in g.params"
                    :key="p.label"
                    class="pg-item"
                    :class="{ highlighted: selectedHotspotDetail && selectedHotspotDetail.params.includes(p.label) }"
                  >
                    <span class="pg-dot" :style="{ background: STATUS_META[getParamStatus(p)].color }"></span>
                    <span class="pg-label">{{ p.label }}</span>
                    <span class="pg-val" :style="{ color: STATUS_META[getParamStatus(p)].color }">
                      {{ p.value }}<i>{{ p.unit }}</i>
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <!-- 当前告警与关联隐患 -->
            <div class="data-card">
              <div class="dc-head">
                <span class="dc-title">当前告警与关联隐患</span>
                <span class="dc-sub">告警 {{ activeSpec.alarms.length }} · 隐患 {{ activeSpec.hazards.length }}</span>
              </div>
              <div class="alarm-list">
                <div v-for="a in activeSpec.alarms" :key="a.title + a.time" class="alarm-row">
                  <span class="al-lvl" :class="a.level">{{ a.level === 'high' ? '高' : a.level === 'mid' ? '中' : '低' }}</span>
                  <div class="al-body">
                    <div class="al-title">{{ a.title }}</div>
                    <div class="al-detail">{{ a.detail }}</div>
                  </div>
                  <span class="al-time">{{ a.time }}</span>
                </div>
              </div>
              <div v-if="activeSpec.hazards.length" class="hazard-list">
                <div v-for="h in activeSpec.hazards" :key="h.id" class="hazard-row">
                  <span class="hz-id">{{ h.id }}</span>
                  <span class="hz-title">{{ h.title }}</span>
                  <span
                    class="hz-pill"
                    :style="{ color: HAZARD_STATUS_META[h.status].color, background: HAZARD_STATUS_META[h.status].bg }"
                  >
                    {{ HAZARD_STATUS_META[h.status].label }}
                  </span>
                </div>
              </div>
            </div>
          </aside>
        </div>

        <!-- 4. 底部紧凑状态与最新动态栏 -->
        <footer class="twin-footer">
          <div class="footer-stats">
            <span class="fs-item">
              在线设备 <strong>{{ activeSpec.deviceSummary.online }} / {{ activeSpec.deviceSummary.total }}</strong>
            </span>
            <span class="fs-sep"></span>
            <span class="fs-item ok">正常 <strong>{{ activeSpec.deviceSummary.normal }}</strong></span>
            <span class="fs-item warn">预警 <strong>{{ activeSpec.deviceSummary.warn }}</strong></span>
            <span class="fs-item alarm">告警 <strong>{{ activeSpec.deviceSummary.alarm }}</strong></span>
          </div>
          <div class="footer-ticker">
            <span class="ticker-badge">最新动态</span>
            <span v-if="latestAlarm" class="ticker-text">
              [{{ latestAlarm.time }}] {{ latestAlarm.title }} — {{ latestAlarm.detail }}
            </span>
            <span v-else class="ticker-text">当前专业运行平稳，暂无新增告警</span>
          </div>
        </footer>
      </div>
    </div>
  </Transition>
</template>

<style scoped>
/* 过渡动画 */
.twin-modal-enter-active,
.twin-modal-leave-active {
  transition: opacity 220ms cubic-bezier(0.4, 0, 0.2, 1);
}
.twin-modal-enter-active .twin-modal-shell,
.twin-modal-leave-active .twin-modal-shell {
  transition: transform 240ms cubic-bezier(0.22, 1, 0.36, 1), opacity 220ms ease;
}
.twin-modal-enter-from,
.twin-modal-leave-to {
  opacity: 0;
}
.twin-modal-enter-from .twin-modal-shell,
.twin-modal-leave-to .twin-modal-shell {
  transform: scale(0.985) translateY(8px);
  opacity: 0;
}

/* 覆盖驾驶舱内容区，保留顶部导航和左侧边栏 */
.twin-modal-backdrop {
  position: fixed;
  top: var(--topbar-h);
  left: var(--sidebar-w);
  right: 0;
  bottom: 0;
  z-index: 85;
  padding: 12px 16px;
  background: rgba(235, 242, 250, 0.72);
  backdrop-filter: blur(18px) saturate(1.4);
  -webkit-backdrop-filter: blur(18px) saturate(1.4);
  display: flex;
}

.twin-modal-shell {
  flex: 1;
  min-width: 0;
  min-height: 0;
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 12px 14px 10px;
  background: rgba(250, 252, 255, 0.86);
  border: 1px solid rgba(33, 115, 216, 0.16);
  border-radius: var(--radius);
  box-shadow: 0 12px 36px rgba(18, 42, 76, 0.14);
  overflow: hidden;
}

/* ===== 1. 顶部信息区 ===== */
.twin-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding-bottom: 8px;
  border-bottom: 1px solid var(--border);
  flex-shrink: 0;
}
.twin-header-left {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
}
.twin-spec-badge {
  width: 38px;
  height: 38px;
  border-radius: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 20px;
  flex-shrink: 0;
}
.twin-title-wrap {
  min-width: 0;
}
.twin-title-row {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}
.twin-title {
  font-size: 16px;
  font-weight: 700;
  color: var(--text);
  line-height: 1.2;
}
.twin-state-pill {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: 11px;
  font-weight: 600;
  padding: 2px 8px;
  border-radius: 999px;
}
.twin-state-pill .state-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
}
.demo-tag {
  font-size: 11px;
  font-weight: 500;
  color: var(--blue);
  background: var(--blue-light);
  padding: 2px 8px;
  border-radius: 999px;
}
.twin-subtitle {
  font-size: 11px;
  color: var(--text-sec);
  margin-top: 2px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.twin-subtitle span {
  color: var(--text-ter);
}

.twin-header-right {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-shrink: 0;
}
.monitor-time {
  font-size: 11px;
  color: var(--text-sec);
  white-space: nowrap;
}
.close-btn {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  height: 30px;
  padding: 0 12px;
  border-radius: 8px;
  border: 1px solid rgba(0, 0, 0, 0.1);
  background: rgba(255, 255, 255, 0.88);
  color: var(--text);
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  transition: all 160ms ease;
}
.close-btn svg {
  width: 14px;
  height: 14px;
}
.close-btn:hover {
  background: var(--red-bg);
  color: var(--red);
  border-color: rgba(217, 48, 37, 0.25);
}

/* ===== 2. 八大专业横向切换条 ===== */
.specialty-strip {
  display: grid;
  grid-template-columns: repeat(8, minmax(112px, 1fr));
  gap: 8px;
  overflow-x: auto;
  flex-shrink: 0;
  padding-bottom: 2px;
}
.spec-tab {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 7px 10px;
  border-radius: 10px;
  border: 1px solid rgba(0, 0, 0, 0.07);
  background: rgba(255, 255, 255, 0.7);
  cursor: pointer;
  text-align: left;
  transition: all 160ms ease;
}
.spec-tab:hover {
  background: rgba(255, 255, 255, 0.96);
  border-color: rgba(33, 115, 216, 0.28);
}
.spec-tab.active {
  background: linear-gradient(135deg, rgba(33, 115, 216, 0.14), rgba(232, 241, 252, 0.92));
  border-color: var(--blue);
  box-shadow: 0 2px 10px rgba(33, 115, 216, 0.14);
}
.spec-tab-icon {
  font-size: 18px;
  flex-shrink: 0;
}
.spec-tab-info {
  min-width: 0;
  flex: 1;
}
.spec-tab-name {
  font-size: 12px;
  font-weight: 600;
  color: var(--text);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.spec-tab-meta {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 10px;
  color: var(--text-sec);
  margin-top: 2px;
  white-space: nowrap;
}
.spec-tab-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  flex-shrink: 0;
}
.spec-tab-risk {
  margin-left: auto;
  font-weight: 600;
}

/* ===== 3. 主体区：3D 视口 + 右侧数据 ===== */
.twin-body {
  flex: 1;
  min-height: 0;
  display: grid;
  grid-template-columns: minmax(0, 1fr) 390px;
  gap: 12px;
}

.stage-col {
  position: relative;
  min-width: 0;
  min-height: 0;
  display: flex;
  flex-direction: column;
}
.stage-floating-head {
  position: absolute;
  top: 10px;
  left: 12px;
  right: 12px;
  z-index: 3;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  pointer-events: none;
  flex-wrap: wrap;
}
.stage-model-meta {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 5px 10px;
  border-radius: 8px;
  background: rgba(255, 255, 255, 0.84);
  backdrop-filter: blur(12px);
  border: 1px solid rgba(0, 0, 0, 0.06);
  pointer-events: auto;
}
.stage-model-title {
  font-size: 12px;
  font-weight: 600;
  color: var(--text);
}
.stage-model-chip {
  font-size: 10px;
  font-weight: 600;
  color: var(--blue);
  background: var(--blue-light);
  padding: 1px 6px;
  border-radius: 4px;
}
.stage-hotspot-chips {
  display: flex;
  align-items: center;
  gap: 5px;
  flex-wrap: wrap;
  pointer-events: auto;
}
.hs-chip {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 3px 8px;
  border-radius: 999px;
  border: 1px solid rgba(0, 0, 0, 0.08);
  background: rgba(255, 255, 255, 0.84);
  backdrop-filter: blur(10px);
  font-size: 11px;
  font-weight: 500;
  color: var(--text-sec);
  cursor: pointer;
  transition: all 150ms ease;
}
.hs-chip:hover,
.hs-chip.active {
  border-color: var(--blue);
  background: var(--blue-light);
  color: var(--blue);
  font-weight: 600;
}
.hs-chip-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
}
.hs-chip.normal .hs-chip-dot { background: #107C10; }
.hs-chip.warn .hs-chip-dot { background: #FF9500; }
.hs-chip.alarm .hs-chip-dot { background: #D93025; }

.stage-canvas-wrap {
  flex: 1;
  min-height: 0;
}

/* 右侧监测数据栏 */
.data-col {
  min-height: 0;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding-right: 2px;
}
.data-card {
  background: rgba(255, 255, 255, 0.82);
  border: 1px solid var(--border);
  border-radius: 12px;
  padding: 10px 12px;
}
.dc-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 8px;
}
.dc-title {
  font-size: 12px;
  font-weight: 700;
  color: var(--text);
  display: flex;
  align-items: center;
  gap: 6px;
}
.dc-title::before {
  content: '';
  width: 3px;
  height: 12px;
  border-radius: 2px;
  background: var(--blue);
}
.dc-sub {
  font-size: 10px;
  color: var(--text-ter);
}
.dc-head-right {
  display: flex;
  align-items: center;
  gap: 6px;
}
.mini-status-tag {
  font-size: 10px;
  font-weight: 600;
  padding: 1px 6px;
  border-radius: 4px;
}
.text-btn {
  border: none;
  background: transparent;
  color: var(--blue);
  font-size: 11px;
  cursor: pointer;
}

/* 选中热点卡片 */
.hotspot-focus-card {
  border-color: rgba(33, 115, 216, 0.35);
  background: rgba(232, 241, 252, 0.55);
}
.hf-device-name {
  font-size: 11px;
  color: var(--text-sec);
  margin-bottom: 8px;
}
.hf-params {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 6px;
  margin-bottom: 8px;
}
.hf-param-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 4px;
  background: rgba(255, 255, 255, 0.85);
  border-radius: 6px;
  padding: 5px 8px;
}
.hf-param-label {
  font-size: 10px;
  color: var(--text-sec);
}
.hf-param-val {
  font-size: 12px;
  font-weight: 700;
}
.hf-param-val i {
  font-style: normal;
  font-size: 9px;
  opacity: 0.75;
  margin-left: 1px;
}
.hf-sub-title {
  font-size: 10px;
  font-weight: 600;
  color: var(--text-sec);
  margin-bottom: 4px;
}
.hf-hazard-list {
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.hf-hazard-row {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 5px 7px;
  border-radius: 6px;
  background: rgba(255, 255, 255, 0.85);
}
.hf-empty {
  font-size: 11px;
  color: var(--text-ter);
}

/* 异常横幅 */
.suspect-banner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 9px 11px;
  border-radius: 10px;
  background: var(--red-bg);
  border: 1px solid rgba(217, 48, 37, 0.24);
}
.suspect-banner.warn {
  background: var(--orange-bg);
  border-color: rgba(255, 149, 0, 0.3);
}
.sb-text {
  min-width: 0;
}
.sb-title {
  font-size: 12px;
  font-weight: 700;
  color: var(--red);
}
.suspect-banner.warn .sb-title {
  color: #8A4B00;
}
.sb-desc {
  font-size: 10px;
  color: var(--text-sec);
  margin-top: 2px;
  line-height: 1.35;
}
.sb-btn {
  flex-shrink: 0;
  border: none;
  background: var(--blue);
  color: #fff;
  font-size: 11px;
  font-weight: 600;
  padding: 6px 10px;
  border-radius: 7px;
  cursor: pointer;
}
.sb-btn:hover {
  filter: brightness(1.06);
}

/* KPI 2x2 */
.kpi-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
}
.kpi-box {
  background: rgba(255, 255, 255, 0.82);
  border: 1px solid var(--border);
  border-radius: 10px;
  padding: 8px 10px;
}
.kpi-head-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.kpi-label {
  font-size: 11px;
  color: var(--text-sec);
}
.kpi-status-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
}
.kpi-val {
  font-size: 20px;
  font-weight: 700;
  line-height: 1.2;
  margin-top: 2px;
}
.kpi-unit {
  font-size: 11px;
  font-weight: 500;
  margin-left: 2px;
  opacity: 0.78;
}
.kpi-desc {
  font-size: 10px;
  color: var(--text-ter);
  margin-top: 2px;
}

/* 趋势曲线 */
.curve-item {
  margin-bottom: 8px;
}
.curve-item:last-child {
  margin-bottom: 0;
}
.curve-meta {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  margin-bottom: 2px;
}
.curve-name {
  font-size: 11px;
  font-weight: 500;
  color: var(--text-sec);
}
.curve-now {
  font-size: 12px;
  font-weight: 700;
}
.curve-canvas {
  width: 100%;
  height: 82px;
}

/* 分组参数 */
.param-group {
  margin-bottom: 8px;
}
.param-group:last-child {
  margin-bottom: 0;
}
.pg-name {
  font-size: 11px;
  font-weight: 600;
  color: var(--blue);
  margin-bottom: 5px;
}
.pg-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 5px;
}
.pg-item {
  display: flex;
  align-items: center;
  gap: 5px;
  padding: 5px 7px;
  border-radius: 6px;
  background: rgba(242, 246, 252, 0.75);
  border: 1px solid transparent;
}
.pg-item.highlighted {
  border-color: rgba(33, 115, 216, 0.45);
  background: rgba(232, 241, 252, 0.85);
}
.pg-dot {
  width: 5px;
  height: 5px;
  border-radius: 50%;
  flex-shrink: 0;
}
.pg-label {
  flex: 1;
  min-width: 0;
  font-size: 10px;
  color: var(--text-sec);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.pg-val {
  font-size: 11px;
  font-weight: 700;
  white-space: nowrap;
}
.pg-val i {
  font-style: normal;
  font-size: 9px;
  opacity: 0.7;
  margin-left: 1px;
}

/* 告警与隐患 */
.alarm-list {
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.alarm-row {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 8px;
  border-radius: 8px;
  background: rgba(245, 248, 252, 0.85);
}
.al-lvl {
  width: 18px;
  height: 18px;
  border-radius: 5px;
  color: #fff;
  font-size: 10px;
  font-weight: 700;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}
.al-lvl.high { background: var(--red); }
.al-lvl.mid { background: var(--orange); }
.al-lvl.low { background: var(--blue); }
.al-body {
  flex: 1;
  min-width: 0;
}
.al-title {
  font-size: 11px;
  font-weight: 600;
  color: var(--text);
}
.al-detail {
  font-size: 10px;
  color: var(--text-ter);
  margin-top: 1px;
}
.al-time {
  font-size: 10px;
  color: var(--text-ter);
  flex-shrink: 0;
}

.hazard-list {
  margin-top: 8px;
  padding-top: 8px;
  border-top: 1px dashed rgba(0, 0, 0, 0.08);
  display: flex;
  flex-direction: column;
  gap: 5px;
}
.hazard-row {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 11px;
}
.hz-id {
  font-size: 10px;
  font-weight: 700;
  color: var(--blue);
  flex-shrink: 0;
}
.hz-title {
  flex: 1;
  min-width: 0;
  color: var(--text);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.hz-status {
  font-size: 10px;
  font-weight: 600;
  flex-shrink: 0;
}
.hz-pill {
  font-size: 10px;
  font-weight: 600;
  padding: 1px 6px;
  border-radius: 4px;
  flex-shrink: 0;
}

/* ===== 4. 底部紧凑栏 ===== */
.twin-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding-top: 7px;
  border-top: 1px solid var(--border);
  font-size: 11px;
  flex-shrink: 0;
}
.footer-stats {
  display: flex;
  align-items: center;
  gap: 10px;
  color: var(--text-sec);
  flex-shrink: 0;
}
.fs-item strong {
  color: var(--text);
  font-weight: 700;
}
.fs-item.ok strong { color: var(--green); }
.fs-item.warn strong { color: #B26200; }
.fs-item.alarm strong { color: var(--red); }
.fs-sep {
  width: 1px;
  height: 12px;
  background: rgba(0, 0, 0, 0.1);
}
.footer-ticker {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}
.ticker-badge {
  font-size: 10px;
  font-weight: 600;
  color: var(--blue);
  background: var(--blue-light);
  padding: 1px 6px;
  border-radius: 4px;
  flex-shrink: 0;
}
.ticker-text {
  color: var(--text-sec);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

/* 1366x768 紧凑响应式适配 */
@media (max-width: 1440px) {
  .twin-modal-backdrop {
    padding: 8px 10px;
  }
  .twin-modal-shell {
    padding: 10px 12px 8px;
    gap: 8px;
  }
  .twin-body {
    grid-template-columns: minmax(0, 1fr) 352px;
    gap: 10px;
  }
  .spec-tab {
    padding: 6px 8px;
  }
  .kpi-val {
    font-size: 18px;
  }
}
</style>

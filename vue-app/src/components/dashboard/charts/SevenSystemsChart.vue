<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'

const props = defineProps({
  systems: { type: Array, required: true },
  mode: { type: String, default: 'orders' }, // 'orders' | 'devices'
  totalDevices: { type: Number, default: 1 }
})

const emit = defineEmits(['select'])

const SHORT_SYS_NAME = {
  electrical: '电力系统',
  heat_source: '热源系统',
  gas_supply: '燃气系统',
  hvac: '制冷及空调',
  water_supply_drainage: '给排水系统',
  elevator: '电梯系统',
  medical_specialties: '★医疗专项'
}

const uid = Math.random().toString(36).slice(2, 8)
const plotRef = ref(null)
const plotW = ref(0)
const plotH = ref(0)
const hoveredIdx = ref(-1)
let observer = null

function updatePlotSize() {
  if (!plotRef.value) return
  plotW.value = plotRef.value.clientWidth
  plotH.value = plotRef.value.clientHeight
}

onMounted(() => {
  updatePlotSize()
  if (plotRef.value) {
    observer = new ResizeObserver(updatePlotSize)
    observer.observe(plotRef.value)
  }
})

onBeforeUnmount(() => {
  if (observer) {
    observer.disconnect()
    observer = null
  }
})

const leftMaxY = computed(() => {
  if (props.mode === 'devices') {
    const maxDev = Math.max(...props.systems.map((s) => s.devices), 40)
    const step = Math.max(10, Math.ceil((maxDev * 1.2) / 4 / 10) * 10)
    return step * 4
  }
  const maxOrders = Math.max(...props.systems.map((s) => s.total), 10)
  const step = Math.max(5, Math.ceil((maxOrders * 1.55) / 4 / 5) * 5)
  return step * 4
})

const leftTicks = computed(() => {
  const step = leftMaxY.value / 4
  return [4, 3, 2, 1, 0].map((i) => Math.round(step * i))
})

const RATE_AXIS_MAX = 110
const rightTicks = [100, 75, 50, 25, 0]

const colMeta = computed(() => {
  const n = props.systems.length || 1
  return props.systems.map((sys, idx) => {
    const shortName = SHORT_SYS_NAME[sys.code] || sys.name
    const totalPct = Math.min(100, (sys.total / leftMaxY.value) * 100)
    const closedShare = sys.total > 0 ? (sys.closed / sys.total) * 100 : 0
    const pendingShare = sys.total > 0 ? (sys.inProgress / sys.total) * 100 : 0
    const devicePct = Math.min(100, (sys.devices / leftMaxY.value) * 100)
    const deviceShare = props.totalDevices > 0 ? ((sys.devices / props.totalDevices) * 100).toFixed(1) : '0.0'

    const x = plotW.value > 0 ? ((idx + 0.5) / n) * plotW.value : 0
    const y = plotH.value > 0 ? (1 - sys.closeRate / RATE_AXIS_MAX) * plotH.value : 0

    return {
      ...sys,
      idx,
      shortName,
      totalPct,
      closedShare,
      pendingShare,
      devicePct,
      deviceShare,
      x,
      y
    }
  })
})

function buildSmoothPath(points) {
  if (!points.length) return ''
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`
  let d = `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i - 1] || points[i]
    const p1 = points[i]
    const p2 = points[i + 1]
    const p3 = points[i + 2] || p2
    const cp1x = p1.x + (p2.x - p0.x) / 6
    const cp1y = p1.y + (p2.y - p0.y) / 6
    const cp2x = p2.x - (p3.x - p1.x) / 6
    const cp2y = p2.y - (p3.y - p1.y) / 6
    d += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`
  }
  return d
}

const linePath = computed(() => {
  if (props.mode !== 'orders' || plotW.value <= 0 || plotH.value <= 0) return ''
  return buildSmoothPath(colMeta.value)
})

const hoveredSys = computed(() =>
  hoveredIdx.value >= 0 ? colMeta.value[hoveredIdx.value] || null : null
)
</script>

<template>
  <div class="ssc-root" @mouseleave="hoveredIdx = -1">
    <!-- 顶部单位与纯 HTML 图例 -->
    <div class="ssc-header">
      <span class="ssc-unit">{{ mode === 'orders' ? '单' : '台套' }}</span>
      <div v-if="mode === 'orders'" class="ssc-legend">
        <span class="ssc-leg-item">
          <i class="ssc-swatch blue"></i>
          已闭环工单
        </span>
        <span class="ssc-leg-item">
          <i class="ssc-swatch amber"></i>
          处理中工单
        </span>
        <span class="ssc-leg-item">
          <i class="ssc-line-dot"></i>
          闭环率
        </span>
      </div>
      <div v-else class="ssc-hint">点击柱体查看对应系统台账 / 3D 孪生</div>
      <span v-if="mode === 'orders'" class="ssc-unit right">%</span>
    </div>

    <!-- 主体坐标与绘图区 -->
    <div class="ssc-main">
      <div class="ssc-yaxis-left">
        <span v-for="t in leftTicks" :key="t">{{ t }}</span>
      </div>

      <div ref="plotRef" class="ssc-plot">
        <!-- 4 等分水平虚线网格 -->
        <div class="ssc-grid">
          <span
            v-for="n in 5"
            :key="n"
            class="ssc-grid-line"
            :class="{ base: n === 5 }"
            :style="{ top: ((n - 1) * 25) + '%' }"
          ></span>
        </div>

        <!-- 7 列原生 HTML 交互柱体 -->
        <div class="ssc-cols">
          <button
            v-for="(item, idx) in colMeta"
            :key="item.code"
            type="button"
            class="ssc-col-btn"
            :class="{ core: item.isCore, hovered: hoveredIdx === idx }"
            @mouseenter="hoveredIdx = idx"
            @click="emit('select', item)"
          >
            <div v-if="mode === 'orders'" class="ssc-bar-stack" :style="{ height: item.totalPct + '%' }">
              <div
                v-if="item.inProgress > 0"
                class="ssc-seg pending"
                :style="{ height: item.pendingShare + '%' }"
              ></div>
              <div
                v-if="item.closed > 0"
                class="ssc-seg closed"
                :class="{ topRound: item.inProgress === 0 }"
                :style="{ height: item.closedShare + '%' }"
              ></div>
            </div>

            <div
              v-else
              class="ssc-bar-device"
              :style="{
                height: item.devicePct + '%',
                background: `linear-gradient(180deg, ${item.color} 0%, ${item.color}99 100%)`
              }"
            >
              <span class="ssc-dev-val">{{ item.devices }}</span>
            </div>
          </button>
        </div>

        <!-- 1:1 SVG 矢量折线层（仅维保工单态势模式，无滤镜） -->
        <svg
          v-if="mode === 'orders' && plotW > 0 && plotH > 0"
          class="ssc-line-svg"
          :viewBox="`0 0 ${plotW} ${plotH}`"
          aria-hidden="true"
        >
          <defs>
            <linearGradient :id="`rate-line-${uid}`" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stop-color="#16A34A" />
              <stop offset="100%" stop-color="#15803D" />
            </linearGradient>
          </defs>
          <path
            :d="linePath"
            fill="none"
            :stroke="`url(#rate-line-${uid})`"
            stroke-width="2.5"
            stroke-linecap="round"
          />
          <circle
            v-for="pt in colMeta"
            :key="pt.code"
            :cx="pt.x"
            :cy="pt.y"
            :r="hoveredIdx === pt.idx ? 5.5 : 4.2"
            fill="#16A34A"
            stroke="#FFFFFF"
            stroke-width="2"
          />
        </svg>

        <!-- 原生 HTML 闭环率标签 -->
        <template v-if="mode === 'orders' && plotW > 0 && plotH > 0">
          <span
            v-for="pt in colMeta"
            :key="'lbl-' + pt.code"
            class="ssc-rate-pill"
            :class="{ active: hoveredIdx === pt.idx }"
            :style="{ left: pt.x + 'px', top: (pt.y - 9) + 'px' }"
          >
            {{ pt.closeRate }}%
          </span>
        </template>

        <!-- 原生 HTML 玻璃风 Tooltip -->
        <div
          v-if="hoveredSys"
          class="ssc-tooltip"
          :class="hoveredSys.idx >= 4 ? 'align-right' : 'align-left'"
          :style="{
            left: hoveredSys.idx >= 4 ? 'auto' : `calc(${((hoveredSys.idx + 0.5) / 7) * 100}% + 12px)`,
            right: hoveredSys.idx >= 4 ? `calc(${((7 - hoveredSys.idx - 0.5) / 7) * 100}% + 12px)` : 'auto'
          }"
        >
          <div class="st-title">
            <b>{{ hoveredSys.name }}</b>
            <span>（{{ hoveredSys.vendor }}）</span>
          </div>
          <template v-if="mode === 'orders'">
            <div class="st-row">在管设备：<b>{{ hoveredSys.devices }}</b> 台套</div>
            <div class="st-row">
              已闭环工单：<b class="blue">{{ hoveredSys.closed }}</b> 单 · 处理中：<b class="amber">{{ hoveredSys.inProgress }}</b> 单
            </div>
            <div class="st-row">闭环率：<b class="green">{{ hoveredSys.closeRate }}%</b></div>
          </template>
          <template v-else>
            <div class="st-row">在管设备：<b class="blue">{{ hoveredSys.devices }}</b> 台套（占比 {{ hoveredSys.deviceShare }}%）</div>
            <div class="st-row">已闭环：<b>{{ hoveredSys.closed }}</b> 单 · 处理中：<b>{{ hoveredSys.inProgress }}</b> 单</div>
          </template>
        </div>
      </div>

      <div v-if="mode === 'orders'" class="ssc-yaxis-right">
        <span
          v-for="rt in rightTicks"
          :key="rt"
          :style="{ top: (((RATE_AXIS_MAX - rt) / RATE_AXIS_MAX) * 100) + '%' }"
        >
          {{ rt }}%
        </span>
      </div>
    </div>

    <!-- 底部 X 轴（与 7 列柱体精确对齐） -->
    <div class="ssc-xaxis">
      <div class="ssc-x-spacer-l"></div>
      <div class="ssc-x-labels">
        <button
          v-for="(item, idx) in colMeta"
          :key="'x-' + item.code"
          type="button"
          class="ssc-x-btn"
          :class="{ core: item.isCore, active: hoveredIdx === idx }"
          @mouseenter="hoveredIdx = idx"
          @click="emit('select', item)"
        >
          {{ item.shortName }}
        </button>
      </div>
      <div v-if="mode === 'orders'" class="ssc-x-spacer-r"></div>
    </div>
  </div>
</template>

<style scoped>
.ssc-root {
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  min-height: 0;
  user-select: none;
}

.ssc-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  height: 26px;
  margin-bottom: 6px;
  flex-shrink: 0;
}
.ssc-unit {
  width: 30px;
  font-size: 12px;
  font-weight: 600;
  color: #64748B;
  text-align: right;
  padding-right: 4px;
  flex-shrink: 0;
}
.ssc-unit.right {
  width: 38px;
  text-align: left;
  padding-right: 0;
  padding-left: 6px;
  color: #15803D;
}
.ssc-legend {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 20px;
  flex: 1;
}
.ssc-leg-item {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
  font-weight: 600;
  color: #334155;
  white-space: nowrap;
}
.ssc-swatch {
  width: 13px;
  height: 9px;
  border-radius: 3px;
  display: inline-block;
}
.ssc-swatch.blue { background: linear-gradient(180deg, #2563EB, #60A5FA); }
.ssc-swatch.amber { background: linear-gradient(180deg, #F59E0B, #FBBF24); }
.ssc-line-dot {
  position: relative;
  width: 18px;
  height: 2px;
  background: #16A34A;
  display: inline-block;
}
.ssc-line-dot::after {
  content: '';
  position: absolute;
  left: 50%;
  top: 50%;
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: #16A34A;
  border: 1.5px solid #fff;
  transform: translate(-50%, -50%);
}
.ssc-hint {
  flex: 1;
  text-align: right;
  font-size: 12px;
  color: #64748B;
}

.ssc-main {
  flex: 1;
  min-height: 0;
  display: flex;
  align-items: stretch;
}
.ssc-yaxis-left {
  width: 30px;
  padding-right: 6px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  align-items: flex-end;
  font-size: 12px;
  font-weight: 600;
  color: #64748B;
  font-variant-numeric: tabular-nums;
  line-height: 1;
  flex-shrink: 0;
}
.ssc-yaxis-right {
  position: relative;
  width: 38px;
  padding-left: 6px;
  flex-shrink: 0;
}
.ssc-yaxis-right span {
  position: absolute;
  left: 6px;
  transform: translateY(-50%);
  font-size: 12px;
  font-weight: 600;
  color: #15803D;
  font-variant-numeric: tabular-nums;
  line-height: 1;
}

.ssc-plot {
  position: relative;
  flex: 1;
  min-width: 0;
  min-height: 0;
}
.ssc-grid {
  position: absolute;
  inset: 0;
  pointer-events: none;
}
.ssc-grid-line {
  position: absolute;
  left: 0;
  right: 0;
  border-top: 1px dashed rgba(15, 23, 42, 0.08);
}
.ssc-grid-line.base {
  border-top: 1px solid rgba(15, 23, 42, 0.14);
}

.ssc-cols {
  position: relative;
  z-index: 2;
  width: 100%;
  height: 100%;
  display: grid;
  grid-template-columns: repeat(7, minmax(0, 1fr));
}
.ssc-col-btn {
  border: none;
  background: transparent;
  padding: 0 6px;
  height: 100%;
  display: flex;
  align-items: flex-end;
  justify-content: center;
  cursor: pointer;
  border-radius: 8px 8px 0 0;
  transition: background-color 150ms ease;
}
.ssc-col-btn.core {
  background: rgba(37, 99, 235, 0.055);
}
.ssc-col-btn.hovered {
  background: rgba(37, 99, 235, 0.09);
}

.ssc-bar-stack {
  width: 34px;
  max-width: 68%;
  min-height: 4px;
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  transition: transform 160ms ease, filter 160ms ease;
}
.ssc-col-btn.hovered .ssc-bar-stack,
.ssc-col-btn.hovered .ssc-bar-device {
  transform: translateY(-1px);
  filter: brightness(1.04);
}
.ssc-seg.pending {
  width: 100%;
  min-height: 3px;
  background: linear-gradient(180deg, #F59E0B 0%, #FBBF24 100%);
  border-radius: 6px 6px 0 0;
}
.ssc-seg.closed {
  width: 100%;
  background: linear-gradient(180deg, #2563EB 0%, #60A5FA 100%);
}
.ssc-seg.closed.topRound {
  border-radius: 6px 6px 0 0;
}

.ssc-bar-device {
  position: relative;
  width: 36px;
  max-width: 72%;
  min-height: 4px;
  border-radius: 6px 6px 0 0;
  transition: transform 160ms ease;
}
.ssc-dev-val {
  position: absolute;
  left: 50%;
  bottom: calc(100% + 4px);
  transform: translateX(-50%);
  font-size: 13px;
  font-weight: 800;
  color: #0F172A;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.ssc-line-svg {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  z-index: 3;
  pointer-events: none;
  overflow: visible;
}

.ssc-rate-pill {
  position: absolute;
  transform: translate(-50%, -100%);
  z-index: 4;
  pointer-events: none;
  padding: 1px 6px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.94);
  border: 1px solid rgba(22, 163, 74, 0.18);
  font-size: 12px;
  font-weight: 700;
  line-height: 1.3;
  color: #15803D;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
  transition: transform 140ms ease, border-color 140ms ease;
}
.ssc-rate-pill.active {
  transform: translate(-50%, -108%) scale(1.06);
  border-color: #16A34A;
}

.ssc-tooltip {
  position: absolute;
  top: 24px;
  z-index: 20;
  pointer-events: none;
  padding: 9px 12px;
  border-radius: 10px;
  background: rgba(255, 255, 255, 0.98);
  border: 1px solid rgba(33, 115, 216, 0.2);
  box-shadow: 0 10px 26px rgba(15, 38, 72, 0.14);
  font-size: 12px;
  line-height: 1.65;
  color: #334155;
  white-space: nowrap;
}
.st-title {
  color: #0F172A;
  margin-bottom: 2px;
}
.st-title span {
  font-size: 11px;
  color: #64748B;
}
.st-row b {
  font-weight: 700;
  color: #0F172A;
  font-variant-numeric: tabular-nums;
}
.st-row b.blue { color: #2563EB; }
.st-row b.amber { color: #D97706; }
.st-row b.green { color: #15803D; }

.ssc-xaxis {
  display: flex;
  align-items: center;
  margin-top: 7px;
  flex-shrink: 0;
}
.ssc-x-spacer-l { width: 30px; flex-shrink: 0; }
.ssc-x-spacer-r { width: 38px; flex-shrink: 0; }
.ssc-x-labels {
  flex: 1;
  display: grid;
  grid-template-columns: repeat(7, minmax(0, 1fr));
}
.ssc-x-btn {
  border: none;
  background: transparent;
  padding: 2px 2px;
  font-size: 13px;
  font-weight: 600;
  color: #334155;
  cursor: pointer;
  white-space: nowrap;
  text-align: center;
}
.ssc-x-btn.core {
  color: #2173D8;
  font-weight: 700;
}
.ssc-x-btn.active {
  color: #1D4ED8;
}

@media (max-width: 1440px) {
  .ssc-header { height: 22px; margin-bottom: 4px; }
  .ssc-leg-item { font-size: 12px; gap: 5px; }
  .ssc-legend { gap: 14px; }
  .ssc-bar-stack, .ssc-bar-device { width: 28px; }
  .ssc-rate-pill { font-size: 11px; padding: 1px 5px; }
  .ssc-x-btn { font-size: 12px; }
  .ssc-yaxis-left, .ssc-yaxis-right span { font-size: 11px; }
}
</style>

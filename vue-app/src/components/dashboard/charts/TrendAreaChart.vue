<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'

const props = defineProps({
  labels: { type: Array, required: true },
  created: { type: Array, required: true },
  closed: { type: Array, required: true }
})

const uid = Math.random().toString(36).slice(2, 8)
const plotRef = ref(null)
const plotW = ref(0)
const plotH = ref(0)
const hoveredIdx = ref(-1)
let observer = null

function updateSize() {
  if (!plotRef.value) return
  plotW.value = plotRef.value.clientWidth
  plotH.value = plotRef.value.clientHeight
}

onMounted(() => {
  updateSize()
  if (plotRef.value) {
    observer = new ResizeObserver(updateSize)
    observer.observe(plotRef.value)
  }
})

onBeforeUnmount(() => {
  if (observer) {
    observer.disconnect()
    observer = null
  }
})

const maxY = computed(() => {
  const rawMax = Math.max(...props.created, ...props.closed, 3)
  const unit = rawMax > 18 ? 5 : rawMax > 10 ? 5 : 2
  const step = Math.max(unit, Math.ceil((rawMax * 1.15) / 3 / unit) * unit)
  return step * 3
})

const yTicks = computed(() => {
  const step = maxY.value / 3
  return [3, 2, 1, 0].map((i) => Math.round(step * i))
})

const pointsData = computed(() => {
  const n = props.labels.length || 1
  return props.labels.map((label, idx) => {
    const cVal = props.created[idx] ?? 0
    const dVal = props.closed[idx] ?? 0
    const x = plotW.value > 0 ? ((idx + 0.5) / n) * plotW.value : 0
    const yc = plotH.value > 0 ? (1 - cVal / maxY.value) * plotH.value : 0
    const yd = plotH.value > 0 ? (1 - dVal / maxY.value) * plotH.value : 0
    return { idx, label, created: cVal, closed: dVal, x, yc, yd }
  })
})

function buildSmoothCurve(pts, yKey) {
  if (!pts.length) return ''
  if (pts.length === 1) return `M ${pts[0].x} ${pts[0][yKey]}`
  let d = `M ${pts[0].x.toFixed(1)} ${pts[0][yKey].toFixed(1)}`
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] || pts[i]
    const p1 = pts[i]
    const p2 = pts[i + 1]
    const p3 = pts[i + 2] || p2
    const cp1x = p1.x + (p2.x - p0.x) / 6
    const cp1y = p1[yKey] + (p2[yKey] - p0[yKey]) / 6
    const cp2x = p2.x - (p3.x - p1.x) / 6
    const cp2y = p2[yKey] - (p3[yKey] - p1[yKey]) / 6
    d += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2[yKey].toFixed(1)}`
  }
  return d
}

const createdPath = computed(() =>
  plotW.value > 0 && plotH.value > 0 ? buildSmoothCurve(pointsData.value, 'yc') : ''
)
const closedPath = computed(() =>
  plotW.value > 0 && plotH.value > 0 ? buildSmoothCurve(pointsData.value, 'yd') : ''
)

const createdAreaPath = computed(() => {
  if (!createdPath.value || !pointsData.value.length) return ''
  const first = pointsData.value[0]
  const last = pointsData.value[pointsData.value.length - 1]
  return `${createdPath.value} L ${last.x.toFixed(1)} ${plotH.value} L ${first.x.toFixed(1)} ${plotH.value} Z`
})

const closedAreaPath = computed(() => {
  if (!closedPath.value || !pointsData.value.length) return ''
  const first = pointsData.value[0]
  const last = pointsData.value[pointsData.value.length - 1]
  return `${closedPath.value} L ${last.x.toFixed(1)} ${plotH.value} L ${first.x.toFixed(1)} ${plotH.value} Z`
})

const hoveredPoint = computed(() =>
  hoveredIdx.value >= 0 ? pointsData.value[hoveredIdx.value] || null : null
)
</script>

<template>
  <div class="tac-root" @mouseleave="hoveredIdx = -1">
    <!-- 顶部原生 HTML 图例 -->
    <div class="tac-legend">
      <span class="tac-leg-item">
        <i class="tac-dot blue"></i>
        新增问题单
      </span>
      <span class="tac-leg-item">
        <i class="tac-dot green"></i>
        已闭环验收
      </span>
    </div>

    <!-- 主体绘图区 -->
    <div class="tac-main">
      <div class="tac-yaxis">
        <span v-for="t in yTicks" :key="t">{{ t }}</span>
      </div>

      <div ref="plotRef" class="tac-plot">
        <div class="tac-grid">
          <span
            v-for="n in 4"
            :key="n"
            class="tac-grid-line"
            :class="{ base: n === 4 }"
            :style="{ top: ((n - 1) * 33.3333) + '%' }"
          ></span>
        </div>

        <svg
          v-if="plotW > 0 && plotH > 0"
          class="tac-svg"
          :viewBox="`0 0 ${plotW} ${plotH}`"
          aria-label="新增与闭环趋势图"
        >
          <defs>
            <linearGradient :id="`area-blue-${uid}`" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stop-color="rgba(37, 99, 235, 0.14)" />
              <stop offset="100%" stop-color="rgba(37, 99, 235, 0.01)" />
            </linearGradient>
            <linearGradient :id="`area-green-${uid}`" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stop-color="rgba(22, 163, 74, 0.11)" />
              <stop offset="100%" stop-color="rgba(22, 163, 74, 0.01)" />
            </linearGradient>
          </defs>

          <!-- 悬停垂直参考线 -->
          <line
            v-if="hoveredPoint"
            :x1="hoveredPoint.x"
            y1="0"
            :x2="hoveredPoint.x"
            :y2="plotH"
            stroke="rgba(37, 99, 235, 0.28)"
            stroke-width="1"
            stroke-dasharray="3 3"
          />

          <path :d="createdAreaPath" :fill="`url(#area-blue-${uid})`" />
          <path :d="closedAreaPath" :fill="`url(#area-green-${uid})`" />

          <path :d="createdPath" fill="none" stroke="#2563EB" stroke-width="2.4" stroke-linecap="round" />
          <path :d="closedPath" fill="none" stroke="#16A34A" stroke-width="2.4" stroke-linecap="round" />

          <circle
            v-for="pt in pointsData"
            :key="'c-' + pt.idx"
            :cx="pt.x"
            :cy="pt.yc"
            :r="hoveredIdx === pt.idx ? 5.2 : 3.6"
            fill="#2563EB"
            stroke="#FFFFFF"
            stroke-width="1.8"
          />
          <circle
            v-for="pt in pointsData"
            :key="'d-' + pt.idx"
            :cx="pt.x"
            :cy="pt.yd"
            :r="hoveredIdx === pt.idx ? 5.2 : 3.6"
            fill="#16A34A"
            stroke="#FFFFFF"
            stroke-width="1.8"
          />
        </svg>

        <!-- 按日期均分的隐形悬停列 -->
        <div
          class="tac-hit-cols"
          :style="{ gridTemplateColumns: `repeat(${labels.length}, minmax(0, 1fr))` }"
        >
          <div
            v-for="(pt, idx) in pointsData"
            :key="'hit-' + pt.idx"
            class="tac-hit-col"
            @mouseenter="hoveredIdx = idx"
          ></div>
        </div>

        <!-- 原生 HTML Tooltip -->
        <div
          v-if="hoveredPoint"
          class="tac-tooltip"
          :style="{
            left: hoveredPoint.idx >= Math.floor(labels.length / 2) ? '8px' : 'auto',
            right: hoveredPoint.idx >= Math.floor(labels.length / 2) ? 'auto' : '8px'
          }"
        >
          <div class="tt-date">{{ hoveredPoint.label }}</div>
          <div class="tt-row">
            <i class="tac-dot blue"></i>
            新增问题单：<b>{{ hoveredPoint.created }}</b>
          </div>
          <div class="tt-row">
            <i class="tac-dot green"></i>
            已闭环验收：<b>{{ hoveredPoint.closed }}</b>
          </div>
        </div>
      </div>
    </div>

    <!-- 底部 X 轴日期 -->
    <div class="tac-xaxis">
      <div class="tac-x-spacer"></div>
      <div
        class="tac-x-labels"
        :style="{ gridTemplateColumns: `repeat(${labels.length}, minmax(0, 1fr))` }"
      >
        <span
          v-for="(lbl, idx) in labels"
          :key="lbl"
          :class="{ active: hoveredIdx === idx }"
        >
          {{ lbl }}
        </span>
      </div>
    </div>
  </div>
</template>

<style scoped>
.tac-root {
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  min-height: 0;
  user-select: none;
}

.tac-legend {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 14px;
  height: 22px;
  margin-bottom: 6px;
  flex-shrink: 0;
}
.tac-leg-item {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  font-weight: 600;
  color: #475569;
}
.tac-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  display: inline-block;
  flex-shrink: 0;
}
.tac-dot.blue { background: #2563EB; }
.tac-dot.green { background: #16A34A; }

.tac-main {
  flex: 1;
  min-height: 0;
  display: flex;
  align-items: stretch;
}
.tac-yaxis {
  width: 28px;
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

.tac-plot {
  position: relative;
  flex: 1;
  min-width: 0;
  min-height: 0;
}
.tac-grid {
  position: absolute;
  inset: 0;
  pointer-events: none;
}
.tac-grid-line {
  position: absolute;
  left: 0;
  right: 0;
  border-top: 1px dashed rgba(15, 23, 42, 0.08);
}
.tac-grid-line.base {
  border-top: 1px solid rgba(15, 23, 42, 0.14);
}
.tac-svg {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  display: block;
  overflow: visible;
  pointer-events: none;
}

.tac-hit-cols {
  position: relative;
  z-index: 3;
  width: 100%;
  height: 100%;
  display: grid;
}
.tac-hit-col {
  height: 100%;
  cursor: crosshair;
}

.tac-tooltip {
  position: absolute;
  top: 6px;
  z-index: 15;
  pointer-events: none;
  padding: 7px 10px;
  border-radius: 9px;
  background: rgba(255, 255, 255, 0.98);
  border: 1px solid rgba(33, 115, 216, 0.18);
  box-shadow: 0 8px 20px rgba(15, 38, 72, 0.12);
  font-size: 12px;
  line-height: 1.55;
  color: #334155;
  white-space: nowrap;
}
.tt-date {
  font-weight: 700;
  color: #0F172A;
  margin-bottom: 2px;
}
.tt-row {
  display: flex;
  align-items: center;
  gap: 6px;
}
.tt-row b {
  color: #0F172A;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}

.tac-xaxis {
  display: flex;
  align-items: center;
  margin-top: 6px;
  flex-shrink: 0;
}
.tac-x-spacer {
  width: 28px;
  flex-shrink: 0;
}
.tac-x-labels {
  flex: 1;
  display: grid;
  text-align: center;
  font-size: 12px;
  font-weight: 500;
  color: #64748B;
  font-variant-numeric: tabular-nums;
}
.tac-x-labels span.active {
  color: #2563EB;
  font-weight: 700;
}

@media (max-width: 1440px) {
  .tac-legend { height: 18px; margin-bottom: 4px; }
  .tac-leg-item, .tac-yaxis, .tac-x-labels { font-size: 11px; }
}
</style>

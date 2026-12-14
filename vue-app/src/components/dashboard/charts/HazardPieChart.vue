<script setup>
import { computed, ref } from 'vue'

const props = defineProps({
  resolved: { type: Number, required: true },
  pending: { type: Number, required: true },
  total: { type: Number, required: true },
  closeRate: { type: Number, required: true }
})

const uid = Math.random().toString(36).slice(2, 8)
const hoveredKey = ref(null)

const CX = 100
const CY = 100
const R = 92

function buildSlicePath(startDeg, endDeg) {
  const rad1 = (startDeg * Math.PI) / 180
  const rad2 = (endDeg * Math.PI) / 180
  const x1 = CX + R * Math.cos(rad1)
  const y1 = CY + R * Math.sin(rad1)
  const x2 = CX + R * Math.cos(rad2)
  const y2 = CY + R * Math.sin(rad2)
  const largeArc = endDeg - startDeg > 180 ? 1 : 0
  return `M ${CX} ${CY} L ${x1.toFixed(2)} ${y1.toFixed(2)} A ${R} ${R} 0 ${largeArc} 1 ${x2.toFixed(2)} ${y2.toFixed(2)} Z`
}

const slices = computed(() => {
  const sum = props.total > 0 ? props.total : props.resolved + props.pending
  if (sum <= 0) return []

  const pendingRatio = props.pending / sum
  const resolvedRatio = props.resolved / sum
  const pendingAngle = pendingRatio * 360
  const resolvedAngle = resolvedRatio * 360

  // 让占比小的待处理扇区位于 12:15 ~ 1:30 方向，整体重心稳定在左下方主扇区
  const pendingStart = -82
  const pendingEnd = pendingStart + pendingAngle
  const resolvedStart = pendingEnd
  const resolvedEnd = pendingStart + 360

  const result = []
  if (props.resolved > 0) {
    const midRad = (((resolvedStart + resolvedEnd) / 2) * Math.PI) / 180
    result.push({
      key: 'resolved',
      label: '已处理隐患',
      value: props.resolved,
      pct: +(resolvedRatio * 100).toFixed(1),
      color: '#2563EB',
      fill: `url(#pie-blue-${uid})`,
      fullCircle: resolvedAngle >= 359.9,
      d: resolvedAngle >= 359.9 ? '' : buildSlicePath(resolvedStart, resolvedEnd),
      tx: +(Math.cos(midRad) * 4).toFixed(2),
      ty: +(Math.sin(midRad) * 4).toFixed(2)
    })
  }
  if (props.pending > 0) {
    const midRad = (((pendingStart + pendingEnd) / 2) * Math.PI) / 180
    result.push({
      key: 'pending',
      label: '待处理隐患',
      value: props.pending,
      pct: +(pendingRatio * 100).toFixed(1),
      color: '#F59E0B',
      fill: `url(#pie-amber-${uid})`,
      fullCircle: pendingAngle >= 359.9,
      d: pendingAngle >= 359.9 ? '' : buildSlicePath(pendingStart, pendingEnd),
      tx: +(Math.cos(midRad) * 5).toFixed(2),
      ty: +(Math.sin(midRad) * 5).toFixed(2)
    })
  }
  return result
})

const activeSlice = computed(
  () => slices.value.find((s) => s.key === hoveredKey.value) || null
)
</script>

<template>
  <div class="hpc-wrap" @mouseleave="hoveredKey = null">
    <div class="hpc-disc">
      <svg class="hpc-svg" viewBox="0 0 200 200" aria-label="隐患闭环率饼状图">
        <defs>
          <linearGradient :id="`pie-blue-${uid}`" x1="15%" y1="10%" x2="85%" y2="90%">
            <stop offset="0%" stop-color="#60A5FA" />
            <stop offset="48%" stop-color="#2563EB" />
            <stop offset="100%" stop-color="#1D4ED8" />
          </linearGradient>
          <linearGradient :id="`pie-amber-${uid}`" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#FCD34D" />
            <stop offset="100%" stop-color="#F59E0B" />
          </linearGradient>
        </defs>

        <g
          v-for="s in slices"
          :key="s.key"
          class="hpc-slice"
          :style="{
            transform: hoveredKey === s.key ? `translate(${s.tx}px, ${s.ty}px)` : 'translate(0px, 0px)'
          }"
          @mouseenter="hoveredKey = s.key"
        >
          <circle
            v-if="s.fullCircle"
            :cx="CX"
            :cy="CY"
            :r="R"
            :fill="s.fill"
          />
          <path
            v-else
            :d="s.d"
            :fill="s.fill"
            stroke="#F7FAFE"
            stroke-width="3.2"
            stroke-linejoin="round"
          />
        </g>
      </svg>

      <!-- 原生 HTML 内置百分比标签：避开右上角暖橙楔形，居中置于蓝扇区视觉重心 -->
      <div class="hpc-inner-label" :class="{ muted: resolved === 0 }">
        <strong class="hpc-pct">{{ closeRate }}%</strong>
        <span class="hpc-sub">已闭环</span>
      </div>
    </div>

    <div v-if="activeSlice" class="hpc-tooltip">
      <span class="hpc-tip-dot" :style="{ background: activeSlice.color }"></span>
      <span class="hpc-tip-text">
        {{ activeSlice.label }}：<b>{{ activeSlice.value }}</b> 项 ({{ activeSlice.pct }}%)
      </span>
    </div>
  </div>
</template>

<style scoped>
.hpc-wrap {
  position: relative;
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
}
.hpc-disc {
  position: relative;
  width: 170px;
  height: 170px;
  border-radius: 50%;
  box-shadow: 0 10px 24px rgba(29, 78, 216, 0.14);
  flex-shrink: 0;
}
.hpc-svg {
  width: 100%;
  height: 100%;
  display: block;
  overflow: visible;
}
.hpc-slice {
  cursor: pointer;
  transition: transform 180ms cubic-bezier(0.22, 1, 0.36, 1);
}
.hpc-inner-label {
  position: absolute;
  left: 46%;
  top: 64%;
  transform: translate(-50%, -50%);
  pointer-events: none;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
  text-align: center;
}
.hpc-pct {
  font-size: 22px;
  font-weight: 800;
  line-height: 1.05;
  color: #FFFFFF;
  letter-spacing: -0.4px;
  font-variant-numeric: tabular-nums;
}
.hpc-sub {
  font-size: 12px;
  font-weight: 600;
  color: rgba(255, 255, 255, 0.9);
}
.hpc-inner-label.muted .hpc-pct,
.hpc-inner-label.muted .hpc-sub {
  color: #0F172A;
}

.hpc-tooltip {
  position: absolute;
  top: 0;
  left: 50%;
  transform: translateX(-50%);
  z-index: 12;
  pointer-events: none;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 5px 10px;
  border-radius: 8px;
  background: rgba(255, 255, 255, 0.97);
  border: 1px solid rgba(33, 115, 216, 0.18);
  box-shadow: 0 6px 18px rgba(15, 38, 72, 0.12);
  font-size: 12px;
  color: #0F172A;
  white-space: nowrap;
}
.hpc-tip-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  flex-shrink: 0;
}
.hpc-tip-text b {
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}

@media (max-width: 1440px) {
  .hpc-disc {
    width: 120px;
    height: 120px;
  }
  .hpc-pct {
    font-size: 17px;
  }
  .hpc-sub {
    font-size: 11px;
  }
}
</style>

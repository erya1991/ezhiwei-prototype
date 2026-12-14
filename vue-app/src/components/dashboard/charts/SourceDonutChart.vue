<script setup>
import { computed, ref } from 'vue'

const props = defineProps({
  total: { type: Number, required: true },
  selfCheck: { type: Number, required: true },
  hospitalReport: { type: Number, required: true },
  selfRate: { type: Number, required: true },
  hospitalRate: { type: Number, required: true }
})

const uid = Math.random().toString(36).slice(2, 8)
const hoveredKey = ref(null)

const R = 58
const C = 2 * Math.PI * R

const segments = computed(() => {
  const sum = props.total > 0 ? props.total : props.selfCheck + props.hospitalReport
  if (sum <= 0) return []

  const hasBoth = props.selfCheck > 0 && props.hospitalReport > 0
  const gapLen = hasBoth ? 22 : 0
  const usable = C - (hasBoth ? gapLen * 2 : 0)

  const selfLen = (props.selfCheck / sum) * usable
  const hospLen = (props.hospitalReport / sum) * usable

  const items = []
  if (props.selfCheck > 0) {
    items.push({
      key: 'self',
      label: '总包自查(AI/巡检)',
      value: props.selfCheck,
      rate: props.selfRate,
      color: '#2563EB',
      stroke: `url(#donut-blue-${uid})`,
      dashArray: `${selfLen.toFixed(2)} ${C.toFixed(2)}`,
      dashOffset: 0
    })
  }
  if (props.hospitalReport > 0) {
    items.push({
      key: 'hospital',
      label: '院方科室提报',
      value: props.hospitalReport,
      rate: props.hospitalRate,
      color: '#0D9488',
      stroke: `url(#donut-teal-${uid})`,
      dashArray: `${hospLen.toFixed(2)} ${C.toFixed(2)}`,
      dashOffset: -(selfLen + gapLen)
    })
  }
  return items
})

const activeSegment = computed(
  () => segments.value.find((item) => item.key === hoveredKey.value) || null
)
</script>

<template>
  <div class="sdc-wrap" @mouseleave="hoveredKey = null">
    <div class="sdc-ring-box">
      <svg class="sdc-svg" viewBox="0 0 160 160" aria-label="问题来源构成环形图">
        <defs>
          <linearGradient :id="`donut-blue-${uid}`" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#3B82F6" />
            <stop offset="100%" stop-color="#1D63C8" />
          </linearGradient>
          <linearGradient :id="`donut-teal-${uid}`" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#2DD4BF" />
            <stop offset="100%" stop-color="#0D9488" />
          </linearGradient>
        </defs>

        <!-- 背景浅轨道 -->
        <circle
          cx="80"
          cy="80"
          :r="R"
          fill="none"
          stroke="#EEF3FA"
          stroke-width="18"
        />

        <!-- 矢量环形弧段 -->
        <g transform="rotate(-90 80 80)">
          <circle
            v-for="seg in segments"
            :key="seg.key"
            cx="80"
            cy="80"
            :r="R"
            fill="none"
            :stroke="seg.stroke"
            :stroke-width="hoveredKey === seg.key ? 21 : 18"
            stroke-linecap="round"
            :stroke-dasharray="seg.dashArray"
            :stroke-dashoffset="seg.dashOffset"
            class="sdc-arc"
            @mouseenter="hoveredKey = seg.key"
          />
        </g>
      </svg>

      <!-- 原生 HTML 中心数据展示（视网膜级清晰度） -->
      <div class="sdc-center">
        <strong class="sdc-total">{{ total }}</strong>
        <span class="sdc-sub">维保总单</span>
      </div>
    </div>

    <div v-if="activeSegment" class="sdc-tooltip">
      <span class="sdc-tip-dot" :style="{ background: activeSegment.color }"></span>
      <span class="sdc-tip-text">
        {{ activeSegment.label }}：<b>{{ activeSegment.value }}</b> 单 ({{ activeSegment.rate }}%)
      </span>
    </div>
  </div>
</template>

<style scoped>
.sdc-wrap {
  position: relative;
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
}
.sdc-ring-box {
  position: relative;
  width: 148px;
  height: 148px;
  display: flex;
  align-items: center;
  justify-content: center;
}
.sdc-svg {
  width: 100%;
  height: 100%;
  display: block;
}
.sdc-arc {
  cursor: pointer;
  transition: stroke-width 160ms ease, opacity 160ms ease;
}
.sdc-center {
  position: absolute;
  inset: 0;
  pointer-events: none;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 2px;
}
.sdc-total {
  font-size: 28px;
  font-weight: 800;
  line-height: 1.05;
  color: #0F172A;
  font-variant-numeric: tabular-nums;
}
.sdc-sub {
  font-size: 12px;
  font-weight: 600;
  color: #64748B;
}
.sdc-tooltip {
  position: absolute;
  bottom: 4px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 10;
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
.sdc-tip-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  flex-shrink: 0;
}
.sdc-tip-text b {
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}

@media (max-width: 1440px) {
  .sdc-ring-box {
    width: 114px;
    height: 114px;
  }
  .sdc-total {
    font-size: 22px;
  }
  .sdc-sub {
    font-size: 11px;
  }
}
</style>

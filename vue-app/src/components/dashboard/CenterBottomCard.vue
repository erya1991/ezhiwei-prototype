<script setup>
import { computed } from 'vue'
import { stats, hazards, STATUS, LEVEL } from '../../data/safety'

const stages = computed(() => [
  { status: 'pending', label: '待派单', count: stats.value.byStatus.pending },
  { status: 'rectifying', label: '整改中', count: stats.value.byStatus.rectifying },
  { status: 'reviewing', label: '待复核', count: stats.value.byStatus.reviewing },
  { status: 'closed', label: '已销项', count: stats.value.byStatus.closed }
])
const closedRate = computed(() => stats.value.closedRate)

const riskBadges = computed(() => [
  { key: 'high', label: '高风险', count: stats.value.byLevel.high, color: LEVEL.high.color, bg: LEVEL.high.bg, pulse: true },
  { key: 'mid', label: '中风险', count: stats.value.byLevel.mid, color: LEVEL.mid.color, bg: LEVEL.mid.bg },
  { key: 'low', label: '低风险', count: stats.value.byLevel.low, color: LEVEL.low.color, bg: LEVEL.low.bg }
])

// 滚动动态：最新隐患（时间取 HH:mm）
const tickerItems = computed(() =>
  [...hazards].sort((a, b) => (b.foundAt > a.foundAt ? 1 : -1)).map(h => ({
    id: h.id,
    time: h.foundAt.slice(11, 16),
    title: h.title,
    level: h.riskLevel,
    levelLabel: LEVEL[h.riskLevel].label,
    levelColor: LEVEL[h.riskLevel].color
  }))
)
</script>

<template>
  <div class="center-bottom-card">
    <!-- 行1：标题 + 风险构成 -->
    <div class="loop-head">
      <span class="loop-title"><span class="live-dot"></span>隐患闭环 · 实时流转</span>
      <div class="risk-badges">
        <span v-for="r in riskBadges" :key="r.key" class="risk-badge" :class="{ pulse: r.pulse }" :style="{ color: r.color, background: r.bg }">
          {{ r.label }} {{ r.count }}
        </span>
      </div>
    </div>

    <!-- 行2：闭环流转（扁平） -->
    <div class="loop-flow">
      <template v-for="(s, i) in stages" :key="s.status">
        <div class="loop-stage">
          <span class="stage-dot" :style="{ background: STATUS[s.status].color }"></span>
          <span class="stage-num" :style="{ color: STATUS[s.status].color }">{{ s.count }}</span>
          <span class="stage-label">{{ s.label }}</span>
        </div>
        <div v-if="i < stages.length - 1" class="loop-arrow">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="9 18 15 12 9 6"/></svg>
        </div>
      </template>
      <div class="loop-rate-box">
        <span class="loop-rate-label">闭环率</span>
        <span class="loop-rate-num">{{ closedRate }}%</span>
      </div>
    </div>

    <!-- 行3：进度条 -->
    <div class="loop-progress">
      <div class="loop-progress-fill" :style="{ width: closedRate + '%' }"></div>
    </div>

    <!-- 行4：滚动动态 -->
    <div class="ticker">
      <span class="ticker-label">最新动态</span>
      <div class="ticker-window">
        <div class="ticker-track">
          <template v-for="n in 2" :key="n">
            <span v-for="t in tickerItems" :key="n + '-' + t.id" class="ticker-item">
              <span class="ticker-time">{{ t.time }}</span>
              <span class="ticker-title">{{ t.title }}</span>
              <span class="ticker-badge" :style="{ color: t.levelColor }">{{ t.levelLabel }}</span>
            </span>
          </template>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.center-bottom-card {
  position: fixed;
  bottom: 16px;
  left: calc(var(--sidebar-w) + 20px + 280px + 16px + 20px);
  right: calc(20px + 320px + 16px + 20px);
  z-index: 50;
  background: var(--card-bg);
  backdrop-filter: blur(22px) saturate(1.5);
  -webkit-backdrop-filter: blur(22px) saturate(1.5);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  box-shadow: var(--shadow-sm);
  padding: 9px 18px 11px;
}

/* 行1 */
.loop-head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 9px; }
.loop-title { font-size: 12px; font-weight: 600; color: var(--text); display: flex; align-items: center; gap: 8px; }
.live-dot { width: 6px; height: 6px; border-radius: 50%; background: var(--green); animation: livepulse 1.4s ease-in-out infinite; }
.risk-badges { display: flex; gap: 6px; }
.risk-badge {
  font-size: 10px; font-weight: 600; padding: 2px 8px; border-radius: 4px;
  white-space: nowrap;
}
.risk-badge.pulse { animation: badgepulse 2s ease-in-out infinite; }

/* 行2 */
.loop-flow { display: flex; align-items: center; }
.loop-stage {
  flex: 1; display: flex; align-items: center; justify-content: center; gap: 6px;
  background: rgba(255,255,255,0.4); border-radius: 8px;
  padding: 5px 4px; border: 1px solid rgba(0,0,0,0.05);
}
.stage-dot { width: 7px; height: 7px; border-radius: 50%; animation: stageripple 2s ease-in-out infinite; }
.stage-num { font-size: 16px; font-weight: 700; line-height: 1; }
.stage-label { font-size: 10px; color: var(--text-sec); font-weight: 500; }
.loop-arrow { flex-shrink: 0; width: 20px; color: var(--text-ter); display: flex; align-items: center; justify-content: center; }
.loop-arrow svg { width: 16px; height: 16px; animation: flowarrow 1.6s ease-in-out infinite; }
.loop-rate-box { flex-shrink: 0; margin-left: 8px; display: flex; flex-direction: column; align-items: center; padding: 0 10px; }
.loop-rate-label { font-size: 9px; color: var(--text-ter); }
.loop-rate-num { font-size: 18px; font-weight: 700; color: var(--green); line-height: 1.1; }

/* 行3 */
.loop-progress {
  margin-top: 9px; height: 4px; border-radius: 2px;
  background: rgba(0,0,0,0.06); overflow: hidden; position: relative;
}
.loop-progress-fill {
  height: 100%; border-radius: 2px;
  background: linear-gradient(90deg, #34C759, #107C10);
  position: relative; transition: width 600ms cubic-bezier(0.4,0,0.2,1);
}
.loop-progress-fill::after {
  content: ''; position: absolute; top: 0; left: -60%; width: 60%; height: 100%;
  background: linear-gradient(90deg, transparent, rgba(255,255,255,0.55), transparent);
  animation: shimmer 1.8s linear infinite;
}

/* 行4：滚动动态 */
.ticker { display: flex; align-items: center; gap: 10px; margin-top: 9px; }
.ticker-label {
  flex-shrink: 0; font-size: 10px; font-weight: 600; color: var(--text-ter);
  padding-right: 10px; border-right: 1px solid var(--border);
}
.ticker-window { flex: 1; overflow: hidden; white-space: nowrap; }
.ticker-track { display: inline-flex; gap: 24px; animation: tickerscroll 26s linear infinite; }
.ticker-track:hover { animation-play-state: paused; }
.ticker-item { display: inline-flex; align-items: center; gap: 7px; font-size: 11px; white-space: nowrap; }
.ticker-time { color: var(--text-ter); font-weight: 500; }
.ticker-title { color: var(--text); }
.ticker-badge { font-weight: 600; }

@keyframes livepulse {
  0%, 100% { opacity: 1; box-shadow: 0 0 0 0 rgba(16,124,16,0.4); }
  50% { opacity: 0.5; box-shadow: 0 0 0 5px rgba(16,124,16,0); }
}
@keyframes badgepulse {
  0%, 100% { transform: scale(1); }
  50% { transform: scale(1.08); }
}
@keyframes stageripple {
  0%, 100% { box-shadow: 0 0 0 0 rgba(0,0,0,0.15); }
  50% { box-shadow: 0 0 0 4px rgba(0,0,0,0); }
}
@keyframes flowarrow {
  0%, 100% { transform: translateX(0); opacity: 0.45; }
  50% { transform: translateX(3px); opacity: 1; }
}
@keyframes shimmer {
  0% { left: -60%; }
  100% { left: 130%; }
}
@keyframes tickerscroll {
  0% { transform: translateX(0); }
  100% { transform: translateX(-50%); }
}
</style>

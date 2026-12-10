<script setup>
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'
import * as echarts from 'echarts'
import { useEcharts } from '../composables/useEcharts'
import { showToast } from '../composables/useToast'
import { SPECIALTIES, stats, specialtyById, addHazard, hazards, STATUS } from '../data/safety'
import { pureWater, paramStatus } from '../data/monitoring'
import ModelViewer from '../components/ModelViewer.vue'

// —— 当前专项（本次只做实纯水） ——
const activeId = ref('pure-water')
const activeSpec = computed(() => specialtyById(activeId.value))

// —— 左侧 8 专项 ——
const specList = computed(() => SPECIALTIES.map(s => ({
  ...s,
  hasAlarm: s.monitors.some(m => !m.ok),
  count: stats.value.bySpecialty[s.id] || 0,
  active: s.id === activeId.value
})))
function selectSpec(s) {
  if (s.id === 'pure-water') { activeId.value = s.id }
  else showToast('该专项 3D 模型尚未接入，敬请期待', true)
}

// —— 状态色 ——
const STATUS_COLOR = { alarm: '#D93025', warn: '#FF9500', normal: '#107C10' }
const STATUS_TEXT = { alarm: '告警', warn: '预警', normal: '正常' }
function kpiStatus(k) { return k.key === 'state' ? 'normal' : paramStatus(k) }
const overallAlarm = computed(() => pureWater.kpis.some(k => kpiStatus(k) === 'alarm'))

// —— 监测点弹窗（实时值 + 关联隐患） ——
const selectedMarkerKey = ref(null)
const markerInfo = computed(() => {
  const m = pureWater.hotspots.find(h => h.key === selectedMarkerKey.value)
  if (!m) return null
  const flat = pureWater.groups.flatMap(g => g.params)
  const params = m.params.map(l => flat.find(p => p.label === l)).filter(Boolean)
  const linkedHazards = m.hazards.map(id => hazards.find(h => h.id === id)).filter(Boolean)
  let liveStatus = 'normal'
  if (params.some(p => paramStatus(p) === 'alarm')) liveStatus = 'alarm'
  else if (params.some(p => paramStatus(p) === 'warn')) liveStatus = 'warn'
  return { ...m, params, linkedHazards, liveStatus }
})
function onMarker(h) { selectedMarkerKey.value = h.key }

// —— 实时曲线 ——
const curveRefs = pureWater.curves.map(() => ref(null))
function buildCurveOption(i) {
  const c = pureWater.curves[i]
  const labels = c.points.map((_, idx) => idx)
  const opt = {
    tooltip: { trigger: 'axis', backgroundColor: 'rgba(255,255,255,0.94)', borderColor: 'rgba(0,0,0,0.08)', textStyle: { color: '#1D1D1D', fontSize: 10 } },
    grid: { left: 6, right: 8, top: 6, bottom: 4 },
    xAxis: { type: 'category', data: labels, show: false, boundaryGap: false },
    yAxis: { type: 'value', scale: true, splitLine: { lineStyle: { color: 'rgba(0,0,0,0.04)' } }, axisLabel: { show: false } },
    series: [{
      type: 'line', data: c.points, smooth: true, symbol: 'none',
      lineStyle: { color: c.color, width: 1.5 },
      areaStyle: { color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [{ offset: 0, color: c.color + '33' }, { offset: 1, color: c.color + '00' }]) }
    }]
  }
  if (c.limit != null) {
    opt.series[0].markLine = {
      silent: true, symbol: 'none',
      lineStyle: { color: '#D93025', type: 'dashed', width: 1 },
      label: { show: false },
      data: [{ yAxis: c.limit }]
    }
  }
  return opt
}
const curveCharts = pureWater.curves.map((_, i) => useEcharts(curveRefs[i], () => buildCurveOption(i)))

// —— 实时模拟 ——
function walk(v, ratio) { return +(v + (Math.random() - 0.5) * v * ratio * 2).toFixed(2) }
function tick() {
  pureWater.kpis.forEach(k => { if (k.key !== 'state') k.value = walk(k.value, 0.04) })
  pureWater.groups.forEach(g => g.params.forEach(p => { p.value = walk(p.value, 0.03) }))
  pureWater.curves.forEach((c, i) => {
    const last = c.points[c.points.length - 1]
    c.points.push(walk(last, 0.04))
    if (c.points.length > 40) c.points.shift()
    curveCharts[i].setOption(buildCurveOption(i))
  })
}
let timer = null
onMounted(() => { timer = setInterval(tick, 2000) })
onBeforeUnmount(() => clearInterval(timer))

// —— 生成隐患 ——
function generateHazard() {
  addHazard({
    title: 'RO 纯水机组产水电导率超标',
    specialty: 'pure-water',
    location: '医技楼 2F 纯水机房',
    riskLevel: 'high',
    source: 'device',
    sourceDetail: '在线电导率仪实时监测，当前 2.8μS/cm 超 YY0572 限值 1μS/cm',
    status: 'pending',
    desc: '产水电导率持续超标，疑似 RO 膜污染或 O 型圈泄漏，需排查清洗。'
  })
  showToast('已生成疑似隐患，进入隐患台账')
}
</script>

<template>
  <div class="twin-page">
    <!-- 底层：3D 模型铺满整页 -->
    <div class="bg-model">
      <ModelViewer :src="activeSpec.model" :hotspots="pureWater.hotspots" :auto-rotate="false" :offset-x="-0.2" @marker-click="onMarker" />
    </div>

    <!-- 上层：浮动面板 -->
    <div class="twin-overlay">
      <aside class="spec-panel">
        <div class="panel-title">八大医疗专项</div>
        <div class="spec-cards">
          <div v-for="s in specList" :key="s.id" class="spec-card" :class="{ active: s.active }" @click="selectSpec(s)">
            <span class="spec-dot" :class="s.hasAlarm ? 'alarm' : 'ok'"></span>
            <span class="spec-emoji">{{ s.icon }}</span>
            <div class="spec-info">
              <div class="spec-name">{{ s.short }}</div>
              <div class="spec-desc">{{ s.desc }}</div>
            </div>
            <span class="spec-badge" :class="s.hasAlarm ? 'alarm' : 'ok'">{{ s.hasAlarm ? '预警' : '正常' }}</span>
          </div>
        </div>
      </aside>

      <div class="center-col">
        <div class="model-head">
          <div class="model-title">
            <span class="model-name">医疗纯水系统 · 撬装机组</span>
            <span class="model-sub">实时数字孪生 · 拖拽旋转 / 滚轮缩放</span>
          </div>
          <span class="model-state" :class="overallAlarm ? 'alarm' : 'ok'">
            <span class="state-dot"></span>{{ overallAlarm ? '运行异常' : '运行正常' }}
          </span>
        </div>
      </div>

      <aside class="data-panel">
        <div v-if="overallAlarm" class="suspect-banner">
          <div class="suspect-left">
            <span class="suspect-icon">⚠</span>
            <div>
              <div class="suspect-title">疑似隐患：产水电导率超标</div>
              <div class="suspect-desc">当前 {{ pureWater.kpis[0].value }}μS/cm，超限值 1μS/cm</div>
            </div>
          </div>
          <button class="gen-btn" @click="generateHazard">生成隐患</button>
        </div>

        <div class="kpi-grid">
          <div v-for="k in pureWater.kpis" :key="k.key" class="kpi-card">
            <div class="kpi-label">{{ k.label }}</div>
            <div class="kpi-value" :style="{ color: STATUS_COLOR[kpiStatus(k)] }">
              <template v-if="k.key === 'state'">运行中</template>
              <template v-else>{{ k.value }}<span class="kpi-unit">{{ k.unit }}</span></template>
            </div>
            <div class="kpi-desc">{{ k.desc }}</div>
          </div>
        </div>

        <div class="data-section">
          <div class="section-title">实时趋势</div>
          <div v-for="(c, i) in pureWater.curves" :key="c.key" class="curve-box">
            <div class="curve-head">
              <span class="curve-name">{{ c.name }}</span>
              <span class="curve-val" :style="{ color: c.color }">
                {{ c.points[c.points.length - 1] }}{{ c.unit }}
                <span v-if="c.limit != null" class="curve-limit">限 {{ c.limit }}</span>
              </span>
            </div>
            <div class="curve-chart" :ref="curveRefs[i]"></div>
          </div>
        </div>

        <div class="data-section">
          <div class="section-title">分组监测参数</div>
          <div v-for="g in pureWater.groups" :key="g.name" class="param-group">
            <div class="group-name">{{ g.name }}</div>
            <div class="param-grid">
              <div v-for="p in g.params" :key="p.label" class="param-item">
                <span class="param-dot" :style="{ background: STATUS_COLOR[paramStatus(p)] }"></span>
                <span class="param-label">{{ p.label }}</span>
                <span class="param-value" :style="{ color: STATUS_COLOR[paramStatus(p)] }">{{ p.value }}<i>{{ p.unit }}</i></span>
              </div>
            </div>
          </div>
        </div>

        <div class="data-section">
          <div class="section-title">告警列表</div>
          <div class="alarm-list">
            <div v-for="a in pureWater.alarms" :key="a.title" class="alarm-item">
              <span class="alarm-level" :class="a.level">{{ a.level === 'high' ? '高' : a.level === 'mid' ? '中' : '低' }}</span>
              <div class="alarm-info">
                <div class="alarm-title">{{ a.title }}</div>
                <div class="alarm-detail">{{ a.detail }}</div>
              </div>
              <span class="alarm-time">{{ a.time }}</span>
            </div>
          </div>
        </div>
      </aside>
    </div>

    <!-- 监测点弹窗：实时值 + 关联隐患 -->
    <div v-if="markerInfo" class="marker-pop">
      <div class="mp-head">
        <span class="mp-title">{{ markerInfo.label }}</span>
        <span class="mp-status" :class="markerInfo.liveStatus">{{ STATUS_TEXT[markerInfo.liveStatus] }}</span>
      </div>
      <div class="mp-params">
        <div v-for="p in markerInfo.params" :key="p.label" class="mp-param">
          <span class="mp-param-label">{{ p.label }}</span>
          <span class="mp-param-value" :style="{ color: STATUS_COLOR[paramStatus(p)] }">{{ p.value }}<i>{{ p.unit }}</i></span>
        </div>
      </div>
      <div class="mp-hazards">
        <div class="mp-hazards-title">关联隐患</div>
        <div v-if="markerInfo.linkedHazards.length" class="mp-hazard-list">
          <div v-for="h in markerInfo.linkedHazards" :key="h.id" class="mp-hazard">
            <span class="mp-hazard-id">{{ h.id }}</span>
            <span class="mp-hazard-title">{{ h.title }}</span>
            <span class="mp-hazard-status" :style="{ color: STATUS[h.status].color }">{{ STATUS[h.status].label }}</span>
          </div>
        </div>
        <div v-else class="mp-nohazard">暂无关联隐患</div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.twin-page {
  position: fixed; top: var(--topbar-h); left: var(--sidebar-w); right: 0; bottom: 0;
  overflow: hidden;
  background: linear-gradient(180deg, #f5f8fc 0%, #e9eef5 100%);
}

/* 底层模型 */
.bg-model { position: absolute; inset: 0; z-index: 0; }

/* 上层面板 */
.twin-overlay {
  position: absolute; inset: 0; z-index: 1; pointer-events: none;
  display: grid; grid-template-columns: 248px 1fr 408px; gap: 16px;
  padding: 16px 20px;
}
.spec-panel, .data-panel { pointer-events: auto; }

/* ===== 左：专项 ===== */
.spec-panel { display: flex; flex-direction: column; gap: 10px; overflow-y: auto; }
.panel-title { font-size: 13px; font-weight: 600; color: var(--text); padding-left: 4px; text-shadow: 0 1px 2px rgba(255,255,255,0.6); }
.spec-cards { display: flex; flex-direction: column; gap: 8px; }
.spec-card {
  display: flex; align-items: center; gap: 10px; padding: 10px 12px;
  background: var(--card-bg); backdrop-filter: blur(22px) saturate(1.5);
  border: 1px solid var(--border); border-radius: var(--radius-sm);
  cursor: pointer; transition: all var(--transition); position: relative;
}
.spec-card:hover { background: var(--card-hover); }
.spec-card.active { border-color: var(--border-focus); background: rgba(33,115,216,0.14); }
.spec-card.active::before { content: ''; position: absolute; left: -1px; top: 50%; transform: translateY(-50%); width: 3px; height: 22px; background: var(--blue); border-radius: 2px; }
.spec-dot { width: 8px; height: 8px; border-radius: 50%; flex-shrink: 0; }
.spec-dot.alarm { background: var(--red); animation: dotpulse 1.4s ease-in-out infinite; }
.spec-dot.ok { background: var(--green); }
.spec-emoji { font-size: 20px; flex-shrink: 0; }
.spec-info { flex: 1; min-width: 0; }
.spec-name { font-size: 12px; font-weight: 600; color: var(--text); }
.spec-desc { font-size: 10px; color: var(--text-ter); margin-top: 2px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.spec-badge { font-size: 10px; font-weight: 600; padding: 2px 6px; border-radius: 4px; flex-shrink: 0; }
.spec-badge.alarm { color: var(--red); background: var(--red-bg); }
.spec-badge.ok { color: var(--green); background: var(--green-bg); }

/* ===== 中：标题浮层 ===== */
.center-col { display: flex; flex-direction: column; }
.model-head {
  display: flex; align-items: center; justify-content: space-between; gap: 12px;
  background: var(--card-bg); backdrop-filter: blur(22px) saturate(1.5);
  border: 1px solid var(--border); border-radius: var(--radius-sm); padding: 10px 14px;
}
.model-name { font-size: 14px; font-weight: 700; color: var(--text); }
.model-sub { font-size: 10px; color: var(--text-ter); margin-left: 10px; }
.model-state { display: flex; align-items: center; gap: 6px; font-size: 12px; font-weight: 600; }
.model-state .state-dot { width: 7px; height: 7px; border-radius: 50%; }
.model-state.alarm { color: var(--red); }
.model-state.alarm .state-dot { background: var(--red); animation: dotpulse 1s ease-in-out infinite; }
.model-state.ok { color: var(--green); }
.model-state.ok .state-dot { background: var(--green); }

/* ===== 右：数据 ===== */
.data-panel { display: flex; flex-direction: column; gap: 12px; overflow-y: auto; padding-right: 2px; }
.suspect-banner {
  display: flex; align-items: center; justify-content: space-between; gap: 10px;
  background: var(--red-bg); border: 1px solid rgba(217,48,37,0.25); border-radius: var(--radius-sm);
  padding: 10px 14px; animation: bannerglow 2s ease-in-out infinite;
}
.suspect-left { display: flex; align-items: center; gap: 10px; min-width: 0; }
.suspect-icon { font-size: 20px; flex-shrink: 0; }
.suspect-title { font-size: 12px; font-weight: 700; color: var(--red); }
.suspect-desc { font-size: 10px; color: var(--text-sec); margin-top: 2px; }
.gen-btn {
  flex-shrink: 0; border: none; cursor: pointer; font-size: 12px; font-weight: 600;
  color: #fff; background: var(--red); border-radius: 8px; padding: 8px 14px;
  transition: transform var(--transition), filter var(--transition);
}
.gen-btn:hover { filter: brightness(1.08); transform: translateY(-1px); }

.kpi-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
.kpi-card {
  background: var(--card-bg); backdrop-filter: blur(22px) saturate(1.5);
  border: 1px solid var(--border); border-radius: var(--radius-sm); padding: 10px 12px;
}
.kpi-label { font-size: 10px; color: var(--text-ter); }
.kpi-value { font-size: 22px; font-weight: 700; line-height: 1.15; margin-top: 3px; letter-spacing: -0.5px; }
.kpi-unit { font-size: 11px; font-weight: 500; opacity: 0.7; margin-left: 1px; }
.kpi-desc { font-size: 9px; color: var(--text-ter); margin-top: 2px; }

.data-section {
  background: var(--card-bg); backdrop-filter: blur(22px) saturate(1.5);
  border: 1px solid var(--border); border-radius: var(--radius); padding: 12px 14px;
}
.section-title { font-size: 12px; font-weight: 700; color: var(--text); margin-bottom: 10px; display: flex; align-items: center; gap: 8px; }
.section-title::before { content: ''; width: 2.5px; height: 13px; background: var(--blue); border-radius: 2px; }

.curve-box { margin-bottom: 10px; }
.curve-box:last-child { margin-bottom: 0; }
.curve-head { display: flex; align-items: baseline; justify-content: space-between; margin-bottom: 4px; }
.curve-name { font-size: 11px; color: var(--text-sec); font-weight: 500; }
.curve-val { font-size: 13px; font-weight: 700; }
.curve-limit { font-size: 10px; color: var(--text-ter); font-weight: 400; margin-left: 4px; }
.curve-chart { width: 100%; height: 70px; }

.param-group { margin-bottom: 12px; }
.param-group:last-child { margin-bottom: 0; }
.group-name { font-size: 11px; font-weight: 700; color: var(--blue); margin-bottom: 6px; }
.param-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; }
.param-item {
  display: flex; align-items: center; gap: 6px;
  background: rgba(255,255,255,0.35); border-radius: 6px; padding: 6px 8px;
}
.param-dot { width: 5px; height: 5px; border-radius: 50%; flex-shrink: 0; }
.param-label { flex: 1; font-size: 10px; color: var(--text-sec); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.param-value { font-size: 12px; font-weight: 700; white-space: nowrap; }
.param-value i { font-style: normal; font-size: 9px; opacity: 0.6; margin-left: 1px; }

.alarm-list { display: flex; flex-direction: column; gap: 8px; }
.alarm-item { display: flex; align-items: center; gap: 10px; padding: 8px 10px; background: rgba(255,255,255,0.35); border-radius: 8px; }
.alarm-level { flex-shrink: 0; width: 20px; height: 20px; border-radius: 6px; display: flex; align-items: center; justify-content: center; font-size: 11px; font-weight: 700; color: #fff; }
.alarm-level.high { background: var(--red); }
.alarm-level.mid { background: var(--orange); }
.alarm-level.low { background: var(--blue); }
.alarm-info { flex: 1; min-width: 0; }
.alarm-title { font-size: 11px; font-weight: 600; color: var(--text); }
.alarm-detail { font-size: 9px; color: var(--text-ter); margin-top: 1px; }
.alarm-time { font-size: 10px; color: var(--text-ter); flex-shrink: 0; }

/* ===== 监测点弹窗 ===== */
.marker-pop {
  position: absolute; z-index: 2; left: 50%; transform: translateX(-50%); bottom: 18px;
  width: 340px; background: rgba(255,255,255,0.9); backdrop-filter: blur(18px);
  border: 1px solid var(--border); border-radius: var(--radius); box-shadow: var(--shadow-lg);
  padding: 12px 14px;
}
.mp-head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 10px; }
.mp-title { font-size: 13px; font-weight: 700; color: var(--text); }
.mp-status { font-size: 10px; font-weight: 600; padding: 2px 8px; border-radius: 4px; }
.mp-status.alarm { color: var(--red); background: var(--red-bg); }
.mp-status.warn { color: var(--orange); background: var(--orange-bg); }
.mp-status.normal { color: var(--green); background: var(--green-bg); }
.mp-params { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; margin-bottom: 10px; }
.mp-param { display: flex; align-items: center; justify-content: space-between; gap: 6px; background: rgba(0,0,0,0.03); border-radius: 6px; padding: 6px 8px; }
.mp-param-label { font-size: 10px; color: var(--text-sec); }
.mp-param-value { font-size: 12px; font-weight: 700; }
.mp-param-value i { font-style: normal; font-size: 9px; opacity: 0.6; margin-left: 1px; }
.mp-hazards-title { font-size: 10px; color: var(--text-ter); margin-bottom: 6px; }
.mp-hazard-list { display: flex; flex-direction: column; gap: 6px; }
.mp-hazard { display: flex; align-items: center; gap: 8px; padding: 6px 8px; background: var(--red-bg); border-radius: 6px; }
.mp-hazard-id { font-size: 10px; font-weight: 700; color: var(--red); flex-shrink: 0; }
.mp-hazard-title { flex: 1; font-size: 11px; color: var(--text); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.mp-hazard-status { font-size: 10px; font-weight: 600; flex-shrink: 0; }
.mp-nohazard { font-size: 11px; color: var(--text-ter); }

@keyframes dotpulse { 0%,100% { opacity:1; } 50% { opacity:0.4; } }
@keyframes bannerglow { 0%,100% { box-shadow: 0 0 0 0 rgba(217,48,37,0.15); } 50% { box-shadow: 0 0 0 6px rgba(217,48,37,0); } }
</style>

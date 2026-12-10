// ==================== 数字孪生 · 实时监测数据（医用纯水系统） ====================
// 参数/阈值/单位尽量贴近医疗纯水真实运维（YY 0572、GB 5749 等口径）
import { reactive } from 'vue'

// 按 value 相对 min/max 判定状态：越限=alarm，进入 20% 预警带=warn，其余 normal
export function paramStatus(p) {
  if (p.unit === '' || p.min === undefined || p.max === undefined) return 'normal'
  const span = p.max - p.min
  if (span <= 0) return 'normal'
  if (p.value < p.min || p.value > p.max) return 'alarm'
  const band = span * 0.2
  if (p.value < p.min + band || p.value > p.max - band) return 'warn'
  return 'normal'
}

// 生成一条历史曲线点（用于初始展示，后续由前端实时追加）
function genCurve(base, amp, n, drift = 0) {
  const arr = []
  for (let i = 0; i < n; i++) {
    const t = i / n
    arr.push(+(base + Math.sin(i / 3) * amp + (Math.random() - 0.5) * amp * 0.6 + drift * t).toFixed(2))
  }
  return arr
}

export const pureWater = reactive({
  running: true,

  // —— 顶部关键指标 ——
  kpis: [
    { key: 'cond', label: '产水电导率', value: 2.8, unit: 'μS/cm', min: 0, max: 1, desc: 'YY0572 限值 ≤1' },
    { key: 'res', label: '产水电阻率', value: 15.6, unit: 'MΩ·cm', min: 10, max: 18.2, desc: 'EDI 出水 ≥10' },
    { key: 'flow', label: '产水流量', value: 8.6, unit: 'm³/h', min: 0, max: 12, desc: '设计流量 12' },
    { key: 'recovery', label: '系统回收率', value: 72, unit: '%', min: 65, max: 75, desc: 'RO 回收率' },
    { key: 'level', label: '纯水箱液位', value: 78, unit: '%', min: 20, max: 100, desc: '储存分配' },
    { key: 'state', label: '系统运行状态', value: 1, unit: '', min: 0, max: 1, desc: '运行中' }
  ],

  // —— 分组监测参数 ——
  groups: [
    {
      name: '原水与预处理',
      params: [
        { label: '原水压力', value: 0.32, unit: 'MPa', min: 0.2, max: 0.4 },
        { label: '原水电导率', value: 286, unit: 'μS/cm', min: 100, max: 500, desc: '市政原水' },
        { label: '余氯', value: 0.03, unit: 'mg/L', min: 0, max: 0.1 },
        { label: 'SDI₁₅ 污染指数', value: 3.2, unit: '', min: 0, max: 5 },
        { label: '原水温度', value: 18.5, unit: '℃', min: 5, max: 35 },
        { label: '多介质过滤器压差', value: 0.04, unit: 'MPa', min: 0, max: 0.08 }
      ]
    },
    {
      name: 'RO 反渗透',
      params: [
        { label: 'RO 进水压力', value: 1.15, unit: 'MPa', min: 1.0, max: 1.4 },
        { label: 'RO 段间压差', value: 0.18, unit: 'MPa', min: 0, max: 0.15, desc: '清洗阈值' },
        { label: 'RO 产水流量', value: 8.6, unit: 'm³/h', min: 0, max: 12 },
        { label: '浓水流量', value: 3.3, unit: 'm³/h', min: 0, max: 5 },
        { label: '回收率', value: 72, unit: '%', min: 65, max: 75 },
        { label: '脱盐率', value: 98.6, unit: '%', min: 95, max: 100 }
      ]
    },
    {
      name: 'EDI 电去离子',
      params: [
        { label: 'EDI 产水电阻率', value: 15.6, unit: 'MΩ·cm', min: 10, max: 18.2 },
        { label: 'EDI 工作电流', value: 2.8, unit: 'A', min: 2.0, max: 3.5 },
        { label: 'EDI 工作电压', value: 48, unit: 'V', min: 30, max: 60 },
        { label: 'EDI 浓水流量', value: 0.9, unit: 'm³/h', min: 0.5, max: 1.2 }
      ]
    },
    {
      name: '储存与分配',
      params: [
        { label: '纯水箱液位', value: 78, unit: '%', min: 20, max: 100 },
        { label: '回水电导率', value: 0.9, unit: 'μS/cm', min: 0, max: 1 },
        { label: '分配泵出口压力', value: 0.45, unit: 'MPa', min: 0.3, max: 0.55 },
        { label: '紫外灯强度', value: 92, unit: '%', min: 70, max: 100 },
        { label: '终端水温', value: 20.2, unit: '℃', min: 15, max: 30 }
      ]
    }
  ],

  // —— 实时曲线 ——
  curves: [
    { key: 'cond', name: '产水电导率', unit: 'μS/cm', color: '#D93025', limit: 1,
      points: genCurve(2.6, 0.25, 30, 0.6) },
    { key: 'flow', name: '产水流量', unit: 'm³/h', color: '#2173D8', limit: null,
      points: genCurve(8.6, 0.4, 30, 0) },
    { key: 'press', name: 'RO 段间压差', unit: 'MPa', color: '#FF9500', limit: 0.15,
      points: genCurve(0.16, 0.015, 30, 0.1) }
  ],

  // —— 告警列表 ——
  alarms: [
    { time: '13:20', level: 'high', title: '产水电导率超标', detail: '当前 2.8μS/cm，超 YY0572 限值 1μS/cm', linked: 'HZ-2026-003' },
    { time: '13:05', level: 'mid', title: 'RO 段间压差偏高', detail: '当前 0.18MPa，接近清洗阈值 0.15MPa' },
    { time: '12:40', level: 'low', title: '多介质过滤器压差上升', detail: '当前 0.04MPa，建议关注清洗周期' }
  ],

  // —— 3D 模型监测点（frac 为包围盒相对位置）——
  // params：关联的实时参数（按 label 从 groups 中取实时值）；hazards：关联隐患 ID
  hotspots: [
    { key: 'pre', label: '预处理段', status: 'normal', frac: [0.2, 0.55, 0.5],
      params: ['原水压力', '余氯', 'SDI₁₅ 污染指数', '多介质过滤器压差'], hazards: [] },
    { key: 'ro', label: 'RO 膜组', status: 'alarm', frac: [0.5, 0.68, 0.5],
      params: ['RO 段间压差', 'RO 产水流量', '回收率', '脱盐率'], hazards: ['HZ-2026-003'] },
    { key: 'edi', label: 'EDI 模块', status: 'normal', frac: [0.82, 0.55, 0.5],
      params: ['EDI 产水电阻率', 'EDI 工作电流', 'EDI 工作电压'], hazards: [] },
    { key: 'tank', label: '分配水箱', status: 'normal', frac: [0.5, 0.12, 0.5],
      params: ['纯水箱液位', '回水电导率', '分配泵出口压力', '紫外灯强度'], hazards: [] }
  ],

  // —— 关联隐患（设备数据源） ——
  linked: [
    { id: 'HZ-2026-003', title: 'RO 纯水机组产水电导率上升', status: 'reviewing' }
  ]
})

// ==================== E智维 · 维保期总包统筹大屏驾驶舱数据源 ====================
// 1. 业务前提：医院项目维保期，施工总包统筹分包，问题由院方提报或总包自查，按七大系统归口分包处置
// 2. 七大系统严格对齐后台专业字典（电力/热源/燃气/制冷及空调/给排水/电梯/医疗专项）
// 3. 数值严格自洽：全屏指标无重复；中央总览 = 七大系统之和 = 分包排行之和 = 问题来源之和

export const TIME_RANGES = [
  { key: 'month', label: '本月' },
  { key: '30d', label: '近30天' },
  { key: 'all', label: '维保期累计' }
]

// 风险点家底（全院专业通用，与时间区间解耦）
export const RISK_BASE = {
  total: 36,
  high: 8,
  mid: 16,
  low: 12
}

// 七大系统基础配置（严格匹配专业名称与编码）
export const SEVEN_SYSTEM_META = [
  {
    code: 'electrical',
    name: '电力系统',
    icon: '⚡',
    color: '#2173D8',
    vendor: '盛源电力工程分包',
    devices: 168
  },
  {
    code: 'heat_source',
    name: '热源系统',
    icon: '🔥',
    color: '#FF7A00',
    vendor: '恒温热力设备分包',
    devices: 46
  },
  {
    code: 'gas_supply',
    name: '燃气系统',
    icon: '⛽',
    color: '#00A6C8',
    vendor: '安燃燃气工程分包',
    devices: 38
  },
  {
    code: 'hvac',
    name: '制冷及空调系统',
    icon: '❄️',
    color: '#00B8A9',
    vendor: '洁净暖通机电分包',
    devices: 214
  },
  {
    code: 'water_supply_drainage',
    name: '给排水系统',
    icon: '🚰',
    color: '#3B82F6',
    vendor: '净源给排水水务分包',
    devices: 186
  },
  {
    code: 'elevator',
    name: '电梯系统',
    icon: '🛗',
    color: '#7A5AF8',
    vendor: '迅达电梯维保分包',
    devices: 36
  },
  {
    code: 'medical_specialties',
    name: '医疗专项',
    icon: '🏥',
    color: '#D93025',
    vendor: '医疗专项分包群(4家)',
    devices: 252, // 精确等于 8 大医疗子专项之和 (24+18+32+14+42+20+86+16)
    isCore: true
  }
]

const STATUS_LABEL_MAP = {
  normal: '正常',
  warn: '预警',
  alarm: '告警'
}

function buildRangePayload({
  updatedAt,
  sysDynamic,
  sourceSplit,
  hazardStats,
  orderStates,
  avgHandleHours,
  timelyRate,
  vendors,
  supervision,
  trend
}) {
  const systems = SEVEN_SYSTEM_META.map((meta) => {
    const dyn = sysDynamic[meta.code]
    const total = dyn.inProgress + dyn.closed
    return {
      ...meta,
      ...dyn,
      total,
      statusLabel: STATUS_LABEL_MAP[dyn.status] || '运行正常',
      closeRate: total ? +((dyn.closed / total) * 100).toFixed(1) : 100
    }
  })

  const totalDevices = systems.reduce((s, x) => s + x.devices, 0)
  const inProgressOrders = systems.reduce((s, x) => s + x.inProgress, 0)
  const closedOrders = systems.reduce((s, x) => s + x.closed, 0)
  const totalOrders = inProgressOrders + closedOrders
  const closeRate = totalOrders ? +((closedOrders / totalOrders) * 100).toFixed(1) : 100

  return {
    updatedAt,
    overview: {
      totalDevices,
      inProgressOrders,
      closedOrders,
      totalOrders,
      closeRate,
      avgHandleHours,
      timelyRate,
      orderStates
    },
    systems,
    sources: sourceSplit,
    hazard: hazardStats,
    vendors: vendors.map((v) => ({
      ...v,
      total: v.inProgress + v.closed,
      closeRate: v.inProgress + v.closed ? +((v.closed / (v.inProgress + v.closed)) * 100).toFixed(1) : 100
    })),
    supervision,
    trend
  }
}

export const DASHBOARD_BY_RANGE = {
  month: buildRangePayload({
    updatedAt: '2026-12-14 14:30',
    sysDynamic: {
      electrical: { inProgress: 1, closed: 8, pendingHazards: 0, status: 'normal' },
      heat_source: { inProgress: 1, closed: 5, pendingHazards: 0, status: 'normal' },
      gas_supply: { inProgress: 0, closed: 4, pendingHazards: 0, status: 'normal' },
      hvac: { inProgress: 2, closed: 11, pendingHazards: 1, status: 'warn' },
      water_supply_drainage: { inProgress: 1, closed: 9, pendingHazards: 0, status: 'normal' },
      elevator: { inProgress: 0, closed: 5, pendingHazards: 0, status: 'normal' },
      medical_specialties: { inProgress: 6, closed: 25, pendingHazards: 3, status: 'alarm' }
    },
    // 问题来源总和 = 50 + 28 = 78（与总工单 11 + 67 = 78 一致）
    sourceSplit: {
      total: 78,
      selfCheck: 50,
      hospitalReport: 28,
      selfRate: 64.1,
      hospitalRate: 35.9
    },
    // 待处理隐患 = 4（与七大系统 pendingHazards 之和 1 + 3 = 4 一致）
    hazardStats: {
      pending: 4,
      resolved: 32,
      total: 36,
      closeRate: 88.9
    },
    // 在办工单细分 = 3 + 5 + 3 = 11
    orderStates: { pending: 3, processing: 5, inspecting: 3 },
    avgHandleHours: 2.4,
    timelyRate: 96.2,
    // 五大履约分包之和：在办 6+2+1+1+1=11，闭环 25+11+9+8+14=67
    vendors: [
      { name: '医疗专项维保组', scope: '医疗专项', inProgress: 6, closed: 25, avgHours: 2.5 },
      { name: '洁净暖通机电分包', scope: '制冷及空调', inProgress: 2, closed: 11, avgHours: 2.6 },
      { name: '净源给排水水务', scope: '给排水系统', inProgress: 1, closed: 9, avgHours: 2.2 },
      { name: '盛源电力工程', scope: '电力系统', inProgress: 1, closed: 8, avgHours: 2.0 },
      { name: '热源/燃气/电梯专业组', scope: '热源·燃气·电梯', inProgress: 1, closed: 14, avgHours: 1.9 }
    ],
    supervision: {
      overdue: 0,
      highRiskActive: 1,
      highRiskTargetId: 'pure-water',
      highRiskLabel: '医疗纯水电导率',
      awaitingAccept: 3
    },
    trend: {
      labels: ['11-18', '11-22', '11-26', '11-30', '12-04', '12-08', '12-14'],
      created: [9, 11, 12, 10, 13, 12, 11],
      closed: [8, 10, 11, 9, 11, 10, 8]
    }
  }),

  '30d': buildRangePayload({
    updatedAt: '2026-12-14 14:30',
    sysDynamic: {
      electrical: { inProgress: 1, closed: 11, pendingHazards: 0, status: 'normal' },
      heat_source: { inProgress: 1, closed: 7, pendingHazards: 0, status: 'normal' },
      gas_supply: { inProgress: 0, closed: 6, pendingHazards: 0, status: 'normal' },
      hvac: { inProgress: 2, closed: 16, pendingHazards: 1, status: 'warn' },
      water_supply_drainage: { inProgress: 1, closed: 12, pendingHazards: 0, status: 'normal' },
      elevator: { inProgress: 0, closed: 7, pendingHazards: 0, status: 'normal' },
      medical_specialties: { inProgress: 6, closed: 34, pendingHazards: 3, status: 'alarm' }
    },
    // 问题来源总和 = 68 + 36 = 104（与总工单 11 + 93 = 104 一致）
    sourceSplit: {
      total: 104,
      selfCheck: 68,
      hospitalReport: 36,
      selfRate: 65.4,
      hospitalRate: 34.6
    },
    hazardStats: {
      pending: 4,
      resolved: 44,
      total: 48,
      closeRate: 91.7
    },
    orderStates: { pending: 3, processing: 5, inspecting: 3 },
    avgHandleHours: 2.3,
    timelyRate: 96.8,
    vendors: [
      { name: '医疗专项维保组', scope: '医疗专项', inProgress: 6, closed: 34, avgHours: 2.4 },
      { name: '洁净暖通机电分包', scope: '制冷及空调', inProgress: 2, closed: 16, avgHours: 2.5 },
      { name: '净源给排水水务', scope: '给排水系统', inProgress: 1, closed: 12, avgHours: 2.1 },
      { name: '盛源电力工程', scope: '电力系统', inProgress: 1, closed: 11, avgHours: 2.0 },
      { name: '热源/燃气/电梯专业组', scope: '热源·燃气·电梯', inProgress: 1, closed: 20, avgHours: 1.9 }
    ],
    supervision: {
      overdue: 0,
      highRiskActive: 1,
      highRiskTargetId: 'pure-water',
      highRiskLabel: '医疗纯水电导率',
      awaitingAccept: 3
    },
    trend: {
      labels: ['11-15', '11-20', '11-25', '11-30', '12-05', '12-10', '12-14'],
      created: [14, 16, 15, 13, 16, 15, 15],
      closed: [13, 15, 14, 12, 14, 13, 12]
    }
  }),

  all: buildRangePayload({
    updatedAt: '2026-12-14 14:30',
    sysDynamic: {
      electrical: { inProgress: 1, closed: 28, pendingHazards: 0, status: 'normal' },
      heat_source: { inProgress: 1, closed: 18, pendingHazards: 0, status: 'normal' },
      gas_supply: { inProgress: 0, closed: 14, pendingHazards: 0, status: 'normal' },
      hvac: { inProgress: 2, closed: 38, pendingHazards: 1, status: 'warn' },
      water_supply_drainage: { inProgress: 1, closed: 31, pendingHazards: 0, status: 'normal' },
      elevator: { inProgress: 0, closed: 17, pendingHazards: 0, status: 'normal' },
      medical_specialties: { inProgress: 6, closed: 79, pendingHazards: 3, status: 'alarm' }
    },
    // 问题来源总和 = 152 + 84 = 236（与总工单 11 + 225 = 236 一致）
    sourceSplit: {
      total: 236,
      selfCheck: 152,
      hospitalReport: 84,
      selfRate: 64.4,
      hospitalRate: 35.6
    },
    hazardStats: {
      pending: 4,
      resolved: 92,
      total: 96,
      closeRate: 95.8
    },
    orderStates: { pending: 3, processing: 5, inspecting: 3 },
    avgHandleHours: 2.2,
    timelyRate: 97.4,
    vendors: [
      { name: '医疗专项维保组', scope: '医疗专项', inProgress: 6, closed: 79, avgHours: 2.3 },
      { name: '洁净暖通机电分包', scope: '制冷及空调', inProgress: 2, closed: 38, avgHours: 2.4 },
      { name: '净源给排水水务', scope: '给排水系统', inProgress: 1, closed: 31, avgHours: 2.1 },
      { name: '盛源电力工程', scope: '电力系统', inProgress: 1, closed: 28, avgHours: 1.9 },
      { name: '热源/燃气/电梯专业组', scope: '热源·燃气·电梯', inProgress: 1, closed: 49, avgHours: 1.8 }
    ],
    supervision: {
      overdue: 0,
      highRiskActive: 1,
      highRiskTargetId: 'pure-water',
      highRiskLabel: '医疗纯水电导率',
      awaitingAccept: 3
    },
    trend: {
      labels: ['07月', '08月', '09月', '10月', '11月', '12月'],
      created: [32, 38, 41, 43, 45, 37],
      closed: [32, 38, 41, 42, 43, 29]
    }
  })
}

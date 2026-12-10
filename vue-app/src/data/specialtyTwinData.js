// ==================== E智维 · 八大医疗专项数字孪生监测数据（演示数据） ====================
// 1. 沿用现有八大专项 ID、名称与业务口径，确保驾驶舱风险分布与数字孪生内部数据一致
// 2. 所有监测值与趋势曲线均为确定性演示数据，不使用随机生成，避免刷新跳变
// 3. 仅用于前端数字孪生演示，不代表真实 IoT 设备接入或后端实时流

export const STATUS_META = {
  alarm: { label: '告警', color: '#D93025', bg: '#FDE8E7' },
  warn: { label: '预警', color: '#FF9500', bg: '#FFF4E5', textColor: '#8A4B00' },
  normal: { label: '正常', color: '#107C10', bg: '#E8F4E8' }
}

export const HAZARD_STATUS_META = {
  pending: { label: '待派单', color: '#FF9500', bg: '#FFF4E5' },
  rectifying: { label: '整改中', color: '#2173D8', bg: '#E8F1FC' },
  reviewing: { label: '待复核', color: '#7A5AF8', bg: '#F2EEFF' },
  closed: { label: '已销项', color: '#107C10', bg: '#E8F4E8' }
}

/**
 * 按参数值与上下限判定状态：
 * - 若显式指定 status，则直接返回
 * - 超出 [min, max] 判定为 alarm
 * - 进入边界 15% 预警带（可配置 warnLow / warnHigh）判定为 warn
 */
export function getParamStatus(p) {
  if (!p) return 'normal'
  if (p.status) return p.status
  if (typeof p.value !== 'number' || p.min === undefined || p.max === undefined) return 'normal'
  if (p.value < p.min || p.value > p.max) return 'alarm'
  if (p.warnLow !== undefined && p.value <= p.warnLow) return 'warn'
  if (p.warnHigh !== undefined && p.value >= p.warnHigh) return 'warn'
  return 'normal'
}

export const CURVE_TIMES = [
  '08:00', '08:30', '09:00', '09:30', '10:00', '10:30',
  '11:00', '11:30', '12:00', '12:30', '13:00', '13:30'
]

export const SPECIALTY_LIST = [
  // ==================== 1. 医用气体系统 ====================
  {
    id: 'medical-gas',
    name: '医用气体系统',
    short: '医用气体',
    icon: '🫧',
    color: '#2173D8',
    modelType: 'glb',
    modelSrc: '/models/medical-gas.glb',
    modelFitScale: 1.5,
    modelTitle: '液氧站与医用气体汇流排撬装系统',
    location: '住院楼 A 栋 B1 液氧站 / 中心供气机房',
    desc: '液氧储罐 · 汽化器 · 气体汇流排 · 负压吸引与压缩空气机组',
    riskCount: 4,
    status: 'warn',
    monitorTime: '2026-12-10 13:30:00',
    deviceSummary: { total: 24, online: 24, normal: 22, warn: 2, alarm: 0 },
    suspectBanner: {
      title: '负压吸引真空度临近预警阈值（-61.5 kPa）',
      desc: '当前负压吸引总管真空度接近上限 -60 kPa，建议关注机组运行负载并安排巡检排查'
    },
    kpis: [
      { key: 'o2-press', label: '氧气总管压力', value: 0.72, unit: 'MPa', min: 0.6, max: 0.8, desc: 'GB 50751 标准 0.6~0.8' },
      { key: 'vac', label: '负压吸引真空度', value: -61.5, unit: 'kPa', min: -80, max: -60, warnHigh: -62, desc: '限值 -80 ~ -60 kPa' },
      { key: 'air-press', label: '压缩空气压力', value: 0.68, unit: 'MPa', min: 0.6, max: 0.8, desc: '医用空气稳压输出' },
      { key: 'lox-level', label: '液氧储罐液位', value: 64, unit: '%', min: 20, max: 100, warnLow: 30, desc: '10m³ 低温绝热储罐' }
    ],
    groups: [
      {
        name: '液氧储存与汽化',
        params: [
          { label: '液氧储罐液位', value: 64, unit: '%', min: 20, max: 100, warnLow: 30 },
          { label: '储罐内压', value: 0.78, unit: 'MPa', min: 0.5, max: 0.85, warnHigh: 0.8 },
          { label: '汽化器出口压力', value: 0.76, unit: 'MPa', min: 0.6, max: 0.8, warnHigh: 0.75 },
          { label: '汽化器出口温度', value: 14.2, unit: '℃', min: 5, max: 40 }
        ]
      },
      {
        name: '汇流排与调压分配',
        params: [
          { label: '氧气总管压力', value: 0.72, unit: 'MPa', min: 0.6, max: 0.8 },
          { label: '二级减压压力', value: 0.44, unit: 'MPa', min: 0.35, max: 0.5 },
          { label: '备用汇流排压力', value: 12.6, unit: 'MPa', min: 4.0, max: 15.0 },
          { label: '氧气纯度', value: 99.6, unit: '%', min: 99.5, max: 100 }
        ]
      },
      {
        name: '负压与压缩空气机组',
        params: [
          { label: '负压吸引真空度', value: -61.5, unit: 'kPa', min: -80, max: -60, warnHigh: -62 },
          { label: '压缩空气压力', value: 0.68, unit: 'MPa', min: 0.6, max: 0.8 },
          { label: '空气露点温度', value: -43, unit: '℃', min: -70, max: -40 },
          { label: '负压机组电流', value: 18.4, unit: 'A', min: 5, max: 25 }
        ]
      }
    ],
    curves: [
      {
        key: 'vac',
        name: '负压吸引真空度趋势',
        unit: 'kPa',
        color: '#FF9500',
        limit: -60,
        limitLabel: '上限 -60 kPa',
        points: [-68, -67.5, -67, -66.2, -65.5, -65, -64.2, -63.6, -63, -62.4, -61.9, -61.5]
      },
      {
        key: 'o2',
        name: '氧气总管压力趋势',
        unit: 'MPa',
        color: '#2173D8',
        limit: 0.8,
        limitLabel: '上限 0.8 MPa',
        points: [0.71, 0.72, 0.73, 0.72, 0.71, 0.72, 0.74, 0.73, 0.72, 0.72, 0.71, 0.72]
      }
    ],
    alarms: [
      { time: '13:18', level: 'high', title: '负压吸引系统真空度不足', detail: '当前 -55 kPa，低于运行下限 -60 kPa', linked: 'HZ-2026-002' },
      { time: '12:42', level: 'mid', title: '液氧汽化器出口压力波动', detail: '出口压力 0.76 MPa，接近调压预警阈值', linked: 'HZ-2026-004' },
      { time: '10:12', level: 'high', title: '住院楼 B 栋 3F 氧气阀门渗漏隐患', detail: 'AI 巡检上报法兰锈蚀待处置', linked: 'HZ-2026-007' }
    ],
    hazards: [
      { id: 'HZ-2026-002', title: '负压吸引系统真空度不足', location: '急诊楼 1F 负压机组', status: 'pending', level: 'mid' },
      { id: 'HZ-2026-004', title: '液氧汽化器出口压力波动', location: '住院楼 A 栋 B1 液氧站', status: 'rectifying', level: 'high' },
      { id: 'HZ-2026-007', title: '氧气管道阀门锈蚀渗漏', location: '住院楼 B 栋 3F 管道井', status: 'pending', level: 'high' },
      { id: 'HZ-2026-012', title: '液氧站安全距离警示标识缺失', location: '液氧站外围', status: 'reviewing', level: 'mid' }
    ],
    hotspots: [
      {
        key: 'lox-tank',
        label: '液氧储罐',
        status: 'normal',
        frac: [0.709, 0.839, 0.975],
        deviceName: '1# 低温液氧储罐（10m³）',
        params: ['液氧储罐液位', '储罐内压'],
        hazards: ['HZ-2026-012']
      },
      {
        key: 'vaporizer',
        label: '空温汽化器',
        status: 'warn',
        frac: [0.737, 0.608, 0.597],
        deviceName: '翅片式空温汽化器组',
        params: ['汽化器出口压力', '汽化器出口温度'],
        hazards: ['HZ-2026-004']
      },
      {
        key: 'manifold',
        label: '气体汇流排',
        status: 'normal',
        frac: [0.795, 0.397, 0.209],
        deviceName: '全自动切换医用氧气汇流排',
        params: ['氧气总管压力', '二级减压压力', '氧气纯度'],
        hazards: ['HZ-2026-007']
      },
      {
        key: 'vacuum-skid',
        label: '负压吸引机组',
        status: 'warn',
        frac: [0.889, 0.145, 0.126],
        deviceName: '双泵负压吸引与空压撬块',
        params: ['负压吸引真空度', '压缩空气压力', '负压机组电流'],
        hazards: ['HZ-2026-002']
      }
    ]
  },

  // ==================== 2. 医疗纯水系统 ====================
  {
    id: 'pure-water',
    name: '医疗纯水系统',
    short: '医疗纯水',
    icon: '💧',
    color: '#00A6C8',
    modelType: 'glb',
    modelSrc: '/models/water-system-skid.glb',
    modelFitScale: 1.15,
    modelTitle: '中央医用 RO + EDI 纯水撬装机组',
    location: '医技楼 2F 中央纯水机房',
    desc: '原水预处理 · 双级 RO 反渗透 · EDI 电去离子 · 储存分配',
    riskCount: 2,
    status: 'alarm',
    monitorTime: '2026-12-10 13:30:00',
    deviceSummary: { total: 18, online: 18, normal: 15, warn: 1, alarm: 2 },
    suspectBanner: {
      title: 'RO 产水电导率超标（2.8 μS/cm）',
      desc: '当前产水电导率超出 YY 0572 限值 1.0 μS/cm，且 RO 段间压差偏高，建议排查膜污染与密封件'
    },
    kpis: [
      { key: 'cond', label: '产水电导率', value: 2.8, unit: 'μS/cm', min: 0, max: 1.0, desc: 'YY 0572 限值 ≤1.0' },
      { key: 'toc', label: 'TOC 总有机碳', value: 0.32, unit: 'mg/L', min: 0, max: 0.5, desc: '标准 ≤0.5 mg/L' },
      { key: 'ph', label: '产水 pH 值', value: 7.1, unit: '', min: 6.5, max: 7.5, desc: '中性安全范围 6.5~7.5' },
      { key: 'flow', label: '产水流量', value: 8.6, unit: 'm³/h', min: 0, max: 12, desc: '设计产水量 12 m³/h' }
    ],
    groups: [
      {
        name: '原水与预处理',
        params: [
          { label: '原水压力', value: 0.32, unit: 'MPa', min: 0.2, max: 0.4 },
          { label: '余氯含量', value: 0.03, unit: 'mg/L', min: 0, max: 0.1 },
          { label: 'SDI₁₅ 污染指数', value: 3.2, unit: '', min: 0, max: 5 },
          { label: '多介质过滤器压差', value: 0.04, unit: 'MPa', min: 0, max: 0.08 }
        ]
      },
      {
        name: 'RO 反渗透单元',
        params: [
          { label: '产水电导率', value: 2.8, unit: 'μS/cm', min: 0, max: 1.0 },
          { label: 'RO 段间压差', value: 0.18, unit: 'MPa', min: 0, max: 0.15 },
          { label: '产水流量', value: 8.6, unit: 'm³/h', min: 0, max: 12 },
          { label: '系统回收率', value: 72, unit: '%', min: 65, max: 75 }
        ]
      },
      {
        name: 'EDI 与分配循环',
        params: [
          { label: 'EDI 产水电阻率', value: 15.6, unit: 'MΩ·cm', min: 10, max: 18.2 },
          { label: 'TOC 总有机碳', value: 0.32, unit: 'mg/L', min: 0, max: 0.5 },
          { label: '纯水箱液位', value: 78, unit: '%', min: 20, max: 100 },
          { label: '紫外消毒灯强度', value: 92, unit: '%', min: 70, max: 100 }
        ]
      }
    ],
    curves: [
      {
        key: 'cond',
        name: '产水电导率趋势',
        unit: 'μS/cm',
        color: '#D93025',
        limit: 1.0,
        limitLabel: '限值 1.0 μS/cm',
        points: [0.82, 0.88, 0.96, 1.12, 1.35, 1.58, 1.82, 2.05, 2.28, 2.46, 2.65, 2.8]
      },
      {
        key: 'flow',
        name: 'RO 产水流量趋势',
        unit: 'm³/h',
        color: '#00A6C8',
        limit: null,
        points: [8.4, 8.7, 8.9, 8.8, 8.6, 8.5, 8.8, 9.0, 8.7, 8.5, 8.6, 8.6]
      },
      {
        key: 'dp',
        name: 'RO 段间压差趋势',
        unit: 'MPa',
        color: '#FF9500',
        limit: 0.15,
        limitLabel: '清洗阈值 0.15 MPa',
        points: [0.11, 0.12, 0.12, 0.13, 0.14, 0.14, 0.15, 0.16, 0.16, 0.17, 0.17, 0.18]
      }
    ],
    alarms: [
      { time: '13:20', level: 'high', title: '产水电导率超标', detail: '当前 2.8 μS/cm，超 YY 0572 限值 1.0 μS/cm', linked: 'HZ-2026-003' },
      { time: '13:05', level: 'mid', title: 'RO 段间压差偏高', detail: '当前 0.18 MPa，超过化学清洗阈值 0.15 MPa' },
      { time: '12:40', level: 'low', title: '多介质过滤器压差上升', detail: '当前 0.04 MPa，建议关注反洗周期' }
    ],
    hazards: [
      { id: 'HZ-2026-003', title: 'RO 纯水机组产水电导率上升', location: '医技楼 2F 纯水机房', status: 'reviewing', level: 'high' },
      { id: 'HZ-2026-014', title: '直饮水系统死腔管道未冲洗', location: '后勤楼 2F 直饮水间', status: 'closed', level: 'low' }
    ],
    hotspots: [
      {
        key: 'pre',
        label: '预处理段',
        status: 'normal',
        frac: [0.193, 0.519, 0.561],
        deviceName: '多介质 / 活性炭预处理罐',
        params: ['原水压力', '余氯含量', 'SDI₁₅ 污染指数', '多介质过滤器压差'],
        hazards: []
      },
      {
        key: 'ro',
        label: 'RO 膜组',
        status: 'alarm',
        frac: [0.505, 0.683, 0.561],
        deviceName: '双级 RO 反渗透膜壳阵列',
        params: ['产水电导率', 'RO 段间压差', '产水流量', '系统回收率'],
        hazards: ['HZ-2026-003']
      },
      {
        key: 'edi',
        label: 'EDI 模块',
        status: 'normal',
        frac: [0.807, 0.54, 0.39],
        deviceName: 'EDI 深度脱盐电去离子单元',
        params: ['EDI 产水电阻率', 'TOC 总有机碳'],
        hazards: []
      },
      {
        key: 'tank',
        label: '分配水箱',
        status: 'normal',
        frac: [0.497, 0.186, 0.512],
        deviceName: '卫生级不锈钢纯水箱与分配泵',
        params: ['纯水箱液位', '紫外消毒灯强度'],
        hazards: ['HZ-2026-014']
      }
    ]
  },

  // ==================== 3. 净化工程 ====================
  {
    id: 'purification',
    name: '净化工程',
    short: '净化工程',
    icon: '❄️',
    color: '#00B8A9',
    modelType: 'glb',
    modelSrc: '/models/purification.glb',
    modelFitScale: 1.4,
    modelTitle: '手术部洁净空调机组（AHU）与送回风系统',
    location: '手术部 5F 净化空调机房',
    desc: '洁净空调机组 · 变频风机 · 初中高效过滤器 · 送回风管网',
    riskCount: 3,
    status: 'normal',
    monitorTime: '2026-12-10 13:30:00',
    deviceSummary: { total: 32, online: 32, normal: 32, warn: 0, alarm: 0 },
    suspectBanner: null,
    kpis: [
      { key: 'temp', label: '洁净室温度', value: 23.6, unit: '℃', min: 22, max: 25, desc: '手术室标准 22~25 ℃' },
      { key: 'hum', label: '相对湿度', value: 50, unit: '%RH', min: 40, max: 60, desc: '标准 40~60 %RH' },
      { key: 'dp', label: '洁净区压差', value: 12.5, unit: 'Pa', min: 5, max: 50, desc: 'GB 50333 要求 ≥5 Pa' },
      { key: 'dust', label: '尘埃粒子(≥0.5μm)', value: 1120, unit: 'pc/m³', min: 0, max: 3520, desc: '百级/千级动态监测' }
    ],
    groups: [
      {
        name: '洁净环境参数',
        params: [
          { label: '洁净室温度', value: 23.6, unit: '℃', min: 22, max: 25 },
          { label: '相对湿度', value: 50, unit: '%RH', min: 40, max: 60 },
          { label: '洁净区压差', value: 12.5, unit: 'Pa', min: 5, max: 50 },
          { label: '尘埃粒子(≥0.5μm)', value: 1120, unit: 'pc/m³', min: 0, max: 3520 }
        ]
      },
      {
        name: '空调机组与过滤段',
        params: [
          { label: '初效过滤器阻力', value: 68, unit: 'Pa', min: 20, max: 120 },
          { label: '高效过滤器阻力', value: 162, unit: 'Pa', min: 80, max: 280 },
          { label: '送风机运行频率', value: 44.0, unit: 'Hz', min: 25, max: 50 },
          { label: '新风换气次数', value: 22, unit: '次/h', min: 18, max: 30 }
        ]
      }
    ],
    curves: [
      {
        key: 'dp',
        name: '3# 手术间正压压差趋势',
        unit: 'Pa',
        color: '#00B8A9',
        limit: 5,
        limitLabel: '下限 5 Pa',
        points: [12.1, 12.4, 12.2, 12.6, 12.8, 12.5, 12.3, 12.7, 12.6, 12.4, 12.5, 12.5]
      },
      {
        key: 'dust',
        name: '尘埃粒子浓度趋势',
        unit: 'pc/m³',
        color: '#2173D8',
        limit: 3520,
        limitLabel: '限值 3520 pc/m³',
        points: [980, 1010, 1040, 1080, 1100, 1090, 1120, 1140, 1110, 1130, 1115, 1120]
      }
    ],
    alarms: [
      { time: '13:15', level: 'high', title: '手术室 3# 间送风压差持续偏低', detail: '当前 3.8 Pa，低于 5 Pa 持续 42 分钟', linked: 'HZ-2026-001' },
      { time: '11:50', level: 'mid', title: 'ICU 初效过滤器阻力临近上限', detail: '当前 118 Pa，建议尽快安排更换', linked: 'HZ-2026-013' },
      { time: '09:05', level: 'mid', title: '手术部污物通道回风口遮挡', detail: '巡检识别杂物堵塞影响回风', linked: 'HZ-2026-008' }
    ],
    hazards: [
      { id: 'HZ-2026-001', title: '手术室 3# 间送风压差持续偏低', location: '手术部 5F 3# 手术间', status: 'rectifying', level: 'high' },
      { id: 'HZ-2026-008', title: '手术部通道堆放杂物堵塞回风口', location: '手术部 5F 污物通道', status: 'rectifying', level: 'mid' },
      { id: 'HZ-2026-013', title: 'ICU 初效过滤器超期未更换', location: '住院楼 A 栋 8F ICU', status: 'rectifying', level: 'mid' }
    ],
    hotspots: [
      {
        key: 'filter-bank',
        label: '初中效过滤段',
        status: 'normal',
        frac: [0.032, 0.527, 0.484],
        deviceName: 'G4 初效 + F8 中效过滤箱',
        params: ['初效过滤器阻力', '高效过滤器阻力'],
        hazards: ['HZ-2026-013']
      },
      {
        key: 'ahu-fan',
        label: '变频送风机',
        status: 'normal',
        frac: [0.198, 0.976, 0.432],
        deviceName: 'EC 离心洁净送风机组',
        params: ['送风机运行频率', '新风换气次数'],
        hazards: []
      },
      {
        key: 'supply-duct',
        label: '高效送风静压箱',
        status: 'normal',
        frac: [0.791, 0.758, 0.429],
        deviceName: '3# 手术间层流送风口',
        params: ['洁净区压差', '尘埃粒子(≥0.5μm)'],
        hazards: ['HZ-2026-001']
      },
      {
        key: 'return-duct',
        label: '回风监测段',
        status: 'normal',
        frac: [0.922, 0.51, 0.315],
        deviceName: '下侧回风温湿度测点',
        params: ['洁净室温度', '相对湿度'],
        hazards: ['HZ-2026-008']
      }
    ]
  },

  // ==================== 4. 射线防护工程 ====================
  {
    id: 'radiation',
    name: '射线防护工程',
    short: '射线防护',
    icon: '☢️',
    color: '#7A5AF8',
    modelType: 'glb',
    modelSrc: '/models/radiation.glb',
    modelTitle: '放疗 / CT 屏蔽机房与门机联锁系统',
    location: '医技楼 B1 放疗科 & 1F 放射科 CT 室',
    desc: '放射影像 / 放疗设备 · 铅屏蔽防护室 · 电动屏蔽门 · 控制室',
    riskCount: 2,
    status: 'normal',
    monitorTime: '2026-12-10 13:30:00',
    deviceSummary: { total: 14, online: 14, normal: 14, warn: 0, alarm: 0 },
    suspectBanner: null,
    kpis: [
      { key: 'dose', label: '控制区辐射剂量率', value: 0.12, unit: 'μSv/h', min: 0, max: 0.5, desc: 'GBZ 130 限值 ≤0.5' },
      { key: 'interlock', label: '门机安全联锁', value: 100, unit: '%', min: 99, max: 100, desc: '闭门联锁正常闭合' },
      { key: 'shield', label: '屏蔽完整性评估', value: 99.2, unit: '%', min: 90, max: 100, desc: '铅屏蔽检测合格' },
      { key: 'door-seal', label: '屏蔽门闭合密合度', value: 98.5, unit: '%', min: 95, max: 100, desc: '4mmPb 铅当量移门' }
    ],
    groups: [
      {
        name: '环境辐射剂量监测',
        params: [
          { label: '控制区辐射剂量率', value: 0.12, unit: 'μSv/h', min: 0, max: 0.5 },
          { label: '铅玻璃观察窗外剂量', value: 0.09, unit: 'μSv/h', min: 0, max: 0.5 },
          { label: '防护门缝泄漏剂量', value: 0.14, unit: 'μSv/h', min: 0, max: 0.5 },
          { label: '机房排风换气次数', value: 4.5, unit: '次/h', min: 3, max: 8 }
        ]
      },
      {
        name: '防护设施与联锁状态',
        params: [
          { label: '门机安全联锁', value: 100, unit: '%', min: 99, max: 100 },
          { label: '屏蔽完整性评估', value: 99.2, unit: '%', min: 90, max: 100 },
          { label: '屏蔽门闭合密合度', value: 98.5, unit: '%', min: 95, max: 100 },
          { label: '工作警示灯电流', value: 0.45, unit: 'A', min: 0.2, max: 0.8 }
        ]
      }
    ],
    curves: [
      {
        key: 'dose',
        name: '控制区周围剂量当量率',
        unit: 'μSv/h',
        color: '#7A5AF8',
        limit: 0.5,
        limitLabel: '限值 0.5 μSv/h',
        points: [0.09, 0.10, 0.11, 0.14, 0.12, 0.10, 0.11, 0.15, 0.13, 0.11, 0.12, 0.12]
      },
      {
        key: 'door',
        name: '屏蔽门缝泄漏剂量率',
        unit: 'μSv/h',
        color: '#2173D8',
        limit: 0.5,
        limitLabel: '限值 0.5 μSv/h',
        points: [0.14, 0.15, 0.16, 0.17, 0.16, 0.15, 0.17, 0.19, 0.18, 0.17, 0.18, 0.18]
      }
    ],
    alarms: [
      { time: '12:55', level: 'mid', title: '防护门闭锁警示灯电流偏低', detail: 'CT 室防护门状态指示灯异常待复核', linked: 'HZ-2026-009' },
      { time: '10:30', level: 'high', title: '加速器机房屏蔽墙验收记录缺失', detail: '医工委体检要求补测屏蔽完整性', linked: 'HZ-2026-015' }
    ],
    hazards: [
      { id: 'HZ-2026-015', title: '放疗科屏蔽墙局部验收记录缺失', location: '放疗科加速器机房', status: 'pending', level: 'high' },
      { id: 'HZ-2026-009', title: '放射科防护门闭锁指示灯异常', location: '放射科 CT 室', status: 'reviewing', level: 'mid' }
    ],
    hotspots: [
      {
        key: 'gantry',
        label: 'CT / 放疗机架',
        status: 'normal',
        frac: [0.316, 0.396, 0.122],
        deviceName: '医用高精度螺旋 CT / 放疗主机',
        params: ['控制区辐射剂量率', '机房排风换气次数'],
        hazards: []
      },
      {
        key: 'shield-door',
        label: '电动铅屏蔽门',
        status: 'normal',
        frac: [0.124, 0.553, 0.691],
        deviceName: '4mmPb 自动平移防护门与联锁',
        params: ['门机安全联锁', '防护门缝泄漏剂量', '工作警示灯电流'],
        hazards: ['HZ-2026-009']
      },
      {
        key: 'shield-wall',
        label: '铅屏蔽防护墙',
        status: 'normal',
        frac: [0.552, 0.649, 0.123],
        deviceName: '重晶石混凝土辐射屏蔽墙',
        params: ['屏蔽完整性评估', '屏蔽门闭合密合度'],
        hazards: ['HZ-2026-015']
      },
      {
        key: 'console',
        label: '屏蔽控制操作台',
        status: 'normal',
        frac: [0.926, 0.104, 0.175],
        deviceName: '铅玻璃观察窗与扫描控制站',
        params: ['铅玻璃观察窗外剂量', '控制区辐射剂量率'],
        hazards: []
      }
    ]
  },

  // ==================== 5. 物流传输系统 ====================
  {
    id: 'logistics',
    name: '物流传输系统',
    short: '物流传输',
    icon: '📦',
    color: '#FF9500',
    modelType: 'glb',
    modelSrc: '/models/logistics.glb',
    modelFitScale: 1.6,
    modelTitle: '医院气动物流管道与轨道小车传输系统',
    location: '门诊楼 3F 气动物流中心 / 住院部物流通道',
    desc: '气动传输管道 · 换向器 · 收发站点 · 传输瓶与轨道小车',
    riskCount: 1,
    status: 'normal',
    monitorTime: '2026-12-10 13:30:00',
    deviceSummary: { total: 42, online: 42, normal: 42, warn: 0, alarm: 0 },
    suspectBanner: null,
    kpis: [
      { key: 'succ', label: '日传输成功率', value: 99.4, unit: '%', min: 95, max: 100, desc: '今日累计传输 642 次' },
      { key: 'online', label: '站点在线率', value: 100, unit: '%', min: 95, max: 100, desc: '42 / 42 站点在线' },
      { key: 'speed', label: '气动管道风速', value: 6.4, unit: 'm/s', min: 4.5, max: 8.0, desc: '标本稳态传输速率' },
      { key: 'st3', label: '3# 站点故障码', value: 0, unit: '项', min: 0, max: 0, desc: '收发舱门运行正常' }
    ],
    groups: [
      {
        name: '气动物流管网',
        params: [
          { label: '日传输成功率', value: 99.4, unit: '%', min: 95, max: 100 },
          { label: '气动管道风速', value: 6.4, unit: 'm/s', min: 4.5, max: 8.0 },
          { label: '鼓风机正负压差', value: 18.5, unit: 'kPa', min: 12, max: 26 },
          { label: '3# 站点故障码', value: 0, unit: '项', min: 0, max: 0 }
        ]
      },
      {
        name: '轨道小车与换向系统',
        params: [
          { label: '站点在线率', value: 100, unit: '%', min: 95, max: 100 },
          { label: '换向器动作耗时', value: 1.4, unit: 's', min: 0.5, max: 2.5 },
          { label: '轨道小车电量均值', value: 86, unit: '%', min: 30, max: 100 },
          { label: '今日累计传输量', value: 642, unit: '次', min: 0, max: 1500 }
        ]
      }
    ],
    curves: [
      {
        key: 'succ',
        name: '每小时传输成功率趋势',
        unit: '%',
        color: '#FF9500',
        limit: 95,
        limitLabel: '考核底线 95%',
        points: [99.2, 99.4, 99.0, 98.8, 99.1, 98.9, 98.5, 98.7, 98.8, 98.4, 98.5, 98.6]
      },
      {
        key: 'vol',
        name: '时段物流吞吐量',
        unit: '次/h',
        color: '#2173D8',
        limit: null,
        points: [38, 52, 74, 86, 92, 84, 62, 58, 69, 75, 68, 64]
      }
    ],
    alarms: [
      { time: '13:12', level: 'high', title: '3# 门诊检验站点收发故障', detail: '收发舱限位开关超时，需现场复位排查' },
      { time: '11:20', level: 'low', title: '弯道传输瓶卡堵记录（已处置）', detail: '已完成管道清障并恢复通信', linked: 'HZ-2026-010' }
    ],
    hazards: [
      { id: 'HZ-2026-010', title: '气动物流 3# 站点传输瓶卡堵', location: '门诊楼 3F 气动物流站', status: 'closed', level: 'low' }
    ],
    hotspots: [
      {
        key: 'blower',
        label: '气动动力风机',
        status: 'normal',
        frac: [0.177, 0.349, 0.454],
        deviceName: '中央正负压气动鼓风机组',
        params: ['鼓风机正负压差', '气动管道风速'],
        hazards: []
      },
      {
        key: 'diverter',
        label: '多路换向器',
        status: 'normal',
        frac: [0.475, 0.732, 0.476],
        deviceName: '四路高速管道换向模块',
        params: ['换向器动作耗时', '日传输成功率'],
        hazards: []
      },
      {
        key: 'station-3',
        label: '3# 收发站点',
        status: 'normal',
        frac: [0.834, 0.399, 0.46],
        deviceName: '门诊 3F 检验科收发工作站',
        params: ['3# 站点故障码', '站点在线率'],
        hazards: ['HZ-2026-010']
      },
      {
        key: 'rail-car',
        label: '轨道物流小车',
        status: 'normal',
        frac: [0.47, 0.244, 0.72],
        deviceName: '药房-病区智能轨道小车',
        params: ['轨道小车电量均值', '今日累计传输量'],
        hazards: []
      }
    ]
  },

  // ==================== 6. 污水处理工程 ====================
  {
    id: 'sewage',
    name: '污水处理工程',
    short: '污水处理',
    icon: '♻️',
    color: '#107C10',
    modelType: 'glb',
    modelSrc: '/models/sewage.glb',
    modelFitScale: 1.08,
    modelTitle: '医院一体化污水处理站（调节-曝气-沉淀-消毒）',
    location: '院区西南角地下污水处理站',
    desc: '调节池 · 生物曝气池 · 二沉池 · 次氯酸钠加药消毒与排放监测',
    riskCount: 2,
    status: 'normal',
    monitorTime: '2026-12-10 13:30:00',
    deviceSummary: { total: 20, online: 20, normal: 20, warn: 0, alarm: 0 },
    suspectBanner: null,
    kpis: [
      { key: 'cod', label: '出水 COD', value: 168, unit: 'mg/L', min: 0, max: 250, desc: 'GB 18466 限值 ≤250' },
      { key: 'cl', label: '总余氯浓度', value: 3.2, unit: 'mg/L', min: 0.5, max: 8.0, desc: '消毒达标 0.5~8.0' },
      { key: 'ph', label: '出水 pH 值', value: 7.4, unit: '', min: 6.0, max: 9.0, desc: '排放标准 6.0~9.0' },
      { key: 'coli', label: '粪大肠菌群', value: 180, unit: 'MPN/L', min: 0, max: 500, desc: '排放标准 ≤500' }
    ],
    groups: [
      {
        name: '水质排放核心指标',
        params: [
          { label: '出水 COD', value: 168, unit: 'mg/L', min: 0, max: 250 },
          { label: '总余氯浓度', value: 3.2, unit: 'mg/L', min: 0.5, max: 8.0 },
          { label: '出水 pH 值', value: 7.4, unit: '', min: 6.0, max: 9.0 },
          { label: '粪大肠菌群', value: 180, unit: 'MPN/L', min: 0, max: 500 }
        ]
      },
      {
        name: '池体与加药泵组',
        params: [
          { label: '调节池液位', value: 62, unit: '%', min: 20, max: 85 },
          { label: '曝气池溶解氧 DO', value: 2.8, unit: 'mg/L', min: 1.5, max: 4.5 },
          { label: '次氯酸钠投加频率', value: 38, unit: 'Hz', min: 15, max: 50 },
          { label: '日处理水量', value: 412, unit: 'm³', min: 100, max: 600 }
        ]
      }
    ],
    curves: [
      {
        key: 'cod',
        name: '出水 COD 实时监测趋势',
        unit: 'mg/L',
        color: '#107C10',
        limit: 250,
        limitLabel: '排放上限 250 mg/L',
        points: [156, 160, 164, 172, 176, 174, 170, 168, 166, 169, 170, 168]
      },
      {
        key: 'cl',
        name: '消毒池总余氯趋势',
        unit: 'mg/L',
        color: '#00A6C8',
        limit: 8.0,
        limitLabel: '上限 8.0 mg/L',
        points: [2.9, 3.0, 3.1, 3.3, 3.4, 3.2, 3.1, 3.2, 3.3, 3.2, 3.1, 3.2]
      }
    ],
    alarms: [
      { time: '10:15', level: 'low', title: '调节池高峰进水液位提示', detail: '当前液位 62%，提升泵自动切换双泵运行' }
    ],
    hazards: [
      { id: 'HZ-2026-005', title: '污水次氯酸钠投加泵出力异常', location: '污水处理站加药间', status: 'closed', level: 'mid' },
      { id: 'HZ-2026-016', title: '应急池液位计校验过期', location: '污水处理站应急池', status: 'closed', level: 'low' }
    ],
    hotspots: [
      {
        key: 'eq-tank',
        label: '调节池',
        status: 'normal',
        frac: [0.188, 0.463, 0.545],
        deviceName: '格栅与均质调节池',
        params: ['调节池液位', '日处理水量'],
        hazards: ['HZ-2026-016']
      },
      {
        key: 'aeration',
        label: '曝气生物池',
        status: 'normal',
        frac: [0.426, 0.575, 0.481],
        deviceName: '微孔曝气好氧生物反应池',
        params: ['曝气池溶解氧 DO', '出水 COD'],
        hazards: []
      },
      {
        key: 'clarifier',
        label: '二沉池',
        status: 'normal',
        frac: [0.655, 0.561, 0.501],
        deviceName: '辐流式斜管沉淀池与刮泥机',
        params: ['出水 pH 值', '粪大肠菌群'],
        hazards: []
      },
      {
        key: 'dosing',
        label: '加药消毒撬块',
        status: 'normal',
        frac: [0.878, 0.435, 0.62],
        deviceName: '次氯酸钠计量加药与接触消毒单元',
        params: ['总余氯浓度', '次氯酸钠投加频率'],
        hazards: ['HZ-2026-005']
      }
    ]
  },

  // ==================== 7. 智能化 / 呼叫对讲系统 ====================
  {
    id: 'call',
    name: '智能化 / 呼叫对讲系统',
    short: '呼叫对讲',
    icon: '📞',
    color: '#E0409A',
    modelType: 'glb',
    modelSrc: '/models/call.glb',
    modelFitScale: 1.12,
    modelTitle: '智慧病区护理呼叫对讲与信息发布系统',
    location: '住院楼 A 栋 3F 智慧护理单元',
    desc: '护士站主机 · 病床呼叫终端 · 走廊双面显示屏 · POE 弱电汇聚',
    riskCount: 1,
    status: 'normal',
    monitorTime: '2026-12-10 13:30:00',
    deviceSummary: { total: 86, online: 86, normal: 86, warn: 0, alarm: 0 },
    suspectBanner: null,
    kpis: [
      { key: 'resp', label: '平均呼叫响应时间', value: 5.8, unit: 's', min: 0, max: 10, desc: '目标 ≤10 秒应答' },
      { key: 'online', label: '终端设备在线率', value: 100, unit: '%', min: 95, max: 100, desc: '86 / 86 终端在线' },
      { key: 'queue', label: '排队叫号服务', value: 100, unit: '%', min: 99, max: 100, desc: '门诊/病区同步正常' },
      { key: 'delay', label: '语音对讲延迟', value: 42, unit: 'ms', min: 0, max: 120, desc: '高清全双工 IP 对讲' }
    ],
    groups: [
      {
        name: '护理呼叫业务指标',
        params: [
          { label: '平均呼叫响应时间', value: 6.0, unit: 's', min: 0, max: 10 },
          { label: '今日呼叫总次数', value: 184, unit: '次', min: 0, max: 500 },
          { label: '未接听超时次数', value: 1, unit: '次', min: 0, max: 5 },
          { label: '语音对讲延迟', value: 42, unit: 'ms', min: 0, max: 120 }
        ]
      },
      {
        name: '弱电主机与终端状态',
        params: [
          { label: '终端设备在线率', value: 99.1, unit: '%', min: 95, max: 100 },
          { label: '排队叫号服务', value: 100, unit: '%', min: 99, max: 100 },
          { label: 'POE 交换机负载', value: 48, unit: '%', min: 0, max: 85 },
          { label: '走廊屏通信状态', value: 100, unit: '%', min: 99, max: 100 }
        ]
      }
    ],
    curves: [
      {
        key: 'resp',
        name: '病区呼叫响应耗时趋势',
        unit: 's',
        color: '#E0409A',
        limit: 10,
        limitLabel: '考核限值 10s',
        points: [5.4, 5.8, 6.2, 6.5, 6.1, 5.9, 5.6, 6.0, 6.3, 6.1, 5.9, 6.0]
      },
      {
        key: 'calls',
        name: '时段病区呼叫频次',
        unit: '次/h',
        color: '#2173D8',
        limit: null,
        points: [18, 24, 28, 22, 16, 12, 10, 14, 15, 13, 12, 14]
      }
    ],
    alarms: [
      { time: '10:40', level: 'low', title: '住院楼 A 栋 3F 08 床呼叫按钮失灵', detail: '终端按键触发无回执，已生成报修隐患', linked: 'HZ-2026-011' }
    ],
    hazards: [
      { id: 'HZ-2026-011', title: '护士站呼叫按钮失灵', location: '住院楼 A 栋 3F 护士站', status: 'pending', level: 'low' }
    ],
    hotspots: [
      {
        key: 'nurse-host',
        label: '护士站主机',
        status: 'normal',
        frac: [0.203, 0.452, 0.562],
        deviceName: '智慧病区数字医护主机台',
        params: ['平均呼叫响应时间', '今日呼叫总次数', '语音对讲延迟'],
        hazards: []
      },
      {
        key: 'corridor-led',
        label: '走廊 LED 显示屏',
        status: 'normal',
        frac: [0.545, 0.409, 0.061],
        deviceName: '走廊双面点阵呼叫信息屏',
        params: ['走廊屏通信状态', '排队叫号服务'],
        hazards: []
      },
      {
        key: 'bed-unit',
        label: '床头呼叫分机',
        status: 'normal',
        frac: [0.74, 0.359, 0.551],
        deviceName: '08 床设备带呼叫对讲终端',
        params: ['终端设备在线率', '未接听超时次数'],
        hazards: ['HZ-2026-011']
      },
      {
        key: 'poe-rack',
        label: '弱电 POE 汇聚柜',
        status: 'normal',
        frac: [0.191, 0.385, 0.252],
        deviceName: '病区弱电间 POE 交换机机柜',
        params: ['POE 交换机负载', '终端设备在线率'],
        hazards: []
      }
    ]
  },

  // ==================== 8. 高压氧舱等特殊装备 ====================
  {
    id: 'hyperbaric',
    name: '高压氧舱等特殊装备',
    short: '高压氧舱',
    icon: '🛟',
    color: '#D93025',
    modelType: 'glb',
    modelSrc: '/models/hyperbaric.glb',
    modelFitScale: 1.25,
    modelTitle: '大型医用空气加压多人高压氧舱群',
    location: '康复中心 1F 高压氧治疗区',
    desc: '高压氧舱主体 · 观察窗 · 气密舱门 · 控制台 · 供氧与消防管路',
    riskCount: 1,
    status: 'normal',
    monitorTime: '2026-12-10 13:30:00',
    deviceSummary: { total: 16, online: 16, normal: 16, warn: 0, alarm: 0 },
    suspectBanner: null,
    kpis: [
      { key: 'press', label: '主舱治疗压力', value: 0.16, unit: 'MPa', min: 0, max: 0.2, warnHigh: 0.19, desc: '治疗稳压 0.10~0.20' },
      { key: 'o2', label: '舱内氧浓度', value: 21.4, unit: '%', min: 19.5, max: 23.0, desc: '安全红线 ≤23.0%' },
      { key: 'temp', label: '舱内环境温度', value: 23.6, unit: '℃', min: 18, max: 26, desc: '舒适治疗区间 18~26' },
      { key: 'fire', label: '水喷淋消防水压', value: 0.62, unit: 'MPa', min: 0.5, max: 0.8, desc: '高压消防备压正常' }
    ],
    groups: [
      {
        name: '舱体压力与安全监控',
        params: [
          { label: '主舱治疗压力', value: 0.16, unit: 'MPa', min: 0, max: 0.2, warnHigh: 0.19 },
          { label: '过渡舱压力', value: 0.12, unit: 'MPa', min: 0, max: 0.2 },
          { label: '舱内氧浓度', value: 21.4, unit: '%', min: 19.5, max: 23.0 },
          { label: '传感器漂移偏差', value: 0.08, unit: '%', min: 0, max: 0.3 }
        ]
      },
      {
        name: '环境空调与消防供氧',
        params: [
          { label: '舱内环境温度', value: 23.6, unit: '℃', min: 18, max: 26 },
          { label: '舱内相对湿度', value: 54, unit: '%RH', min: 40, max: 70 },
          { label: '供氧总管压力', value: 0.56, unit: 'MPa', min: 0.4, max: 0.7 },
          { label: '水喷淋消防水压', value: 0.62, unit: 'MPa', min: 0.5, max: 0.8 }
        ]
      }
    ],
    curves: [
      {
        key: 'press',
        name: '主舱加压-稳压压力曲线',
        unit: 'MPa',
        color: '#2173D8',
        limit: 0.2,
        limitLabel: '安全上限 0.20 MPa',
        points: [0.02, 0.06, 0.11, 0.15, 0.18, 0.18, 0.18, 0.18, 0.18, 0.18, 0.18, 0.18]
      },
      {
        key: 'o2',
        name: '舱内氧浓度监测曲线',
        unit: '%',
        color: '#D93025',
        limit: 23.0,
        limitLabel: '消防上限 23%',
        points: [20.9, 21.0, 21.1, 21.2, 21.3, 21.4, 21.5, 21.4, 21.3, 21.5, 21.4, 21.4]
      }
    ],
    alarms: [
      { time: '12:30', level: 'mid', title: '主舱氧浓度传感器漂移预警', detail: '主副氧浓度分析仪读数偏差 0.45%，需执行标定', linked: 'HZ-2026-006' }
    ],
    hazards: [
      { id: 'HZ-2026-006', title: '高压氧舱氧浓度传感器漂移', location: '高压氧舱治疗区', status: 'pending', level: 'mid' }
    ],
    hotspots: [
      {
        key: 'main-chamber',
        label: '高压氧主舱体',
        status: 'normal',
        frac: [0.461, 0.694, 0.31],
        deviceName: '12 人医用空气加压主治疗舱',
        params: ['主舱治疗压力', '舱内氧浓度', '传感器漂移偏差'],
        hazards: ['HZ-2026-006']
      },
      {
        key: 'hatch-door',
        label: '气密舱门与过渡舱',
        status: 'normal',
        frac: [0.185, 0.478, 0.518],
        deviceName: '内开式自紧气密舱门与过渡舱',
        params: ['过渡舱压力', '舱内环境温度'],
        hazards: []
      },
      {
        key: 'ctrl-cabinet',
        label: '主控操作台',
        status: 'normal',
        frac: [0.795, 0.398, 0.713],
        deviceName: '计算机自动操舱控制柜',
        params: ['舱内相对湿度', '主舱治疗压力'],
        hazards: []
      },
      {
        key: 'o2-piping',
        label: '供氧与消防管路',
        status: 'normal',
        frac: [0.554, 0.933, 0.521],
        deviceName: '高压供氧阀组与应急水喷淋系统',
        params: ['供氧总管压力', '水喷淋消防水压'],
        hazards: []
      }
    ]
  }
]

export function getSpecialtyById(id) {
  return SPECIALTY_LIST.find(item => item.id === id) || SPECIALTY_LIST[0]
}

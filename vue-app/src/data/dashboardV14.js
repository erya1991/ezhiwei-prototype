// ==================== E智维 · 12月16日汇报版驾驶舱数据源（严格对齐 V1.4 口径） ====================
// 1. 隐患状态：仅「待处理 / 已处理」两态（V1.4 三.13）
// 2. 工单状态：仅「待处理 / 处理中 / 待验收 / 已关闭」四态，取消待派发/待接单（V1.4 四.16）
// 3. 责任分类：最新版八大专业 + 其他（总包建筑维保），共 9 类（V1.4 一.5）
// 4. 全页指标严格数值自洽：同时间维度下，KPI / 四态漏斗 / 分类图表 / 来源图表 / 主体履约之和完全相等

export const TIME_RANGES = [
  { key: 'month', label: '本月' },
  { key: '30d', label: '近30天' },
  { key: 'all', label: '全部' }
]

// 风险台账（V1.4 二.10：仅关联专业，不按项目/时间过滤，全院专业通用）
export const RISK_LEDGER_SUMMARY = {
  totalPoints: 36,
  totalHazards: 142,
  high: 8,
  mid: 16,
  low: 12,
  measureCoverage: 100, // 五类管控措施配置覆盖率
  deviceTotal: 250,
  subjectTotal: 6 // 1 院方 + 1 总包 + 4 分包
}

export const DASHBOARD_BY_RANGE = {
  month: {
    updatedAt: '2026-12-11 09:30',
    // 隐患两态（待处理 + 已处理 = total）
    hazard: {
      total: 18,
      pending: 4,
      resolved: 14,
      closeRate: 77.8,
      bySource: [
        { name: 'AI 随手拍', value: 13, color: '#2173D8' },
        { name: 'Web 人工排查', value: 5, color: '#7A5AF8' }
      ]
    },
    // 统一工单四态（pending + processing + inspecting + closed = total）
    workOrder: {
      total: 46,
      pending: 3,
      processing: 5,
      inspecting: 3,
      closed: 35,
      inProgressTotal: 11,
      closeRate: 76.1,
      avgHandleHours: 2.4, // 实际处理时长（首次接单 -> 首次提交待验收）
      avgTotalHours: 5.8,  // 工单整体耗时（创建 -> 验收关闭）
      // 按责任分类（八大专业 + 其他，和 = 46）
      byCategory: [
        { name: '医用气体', value: 8, color: '#2173D8' },
        { name: '净化工程', value: 7, color: '#00B8A9' },
        { name: '医疗纯水', value: 6, color: '#00A6C8' },
        { name: '其他(总包)', value: 7, color: '#6B7A90' },
        { name: '物流传输', value: 5, color: '#FF9500' },
        { name: '呼叫对讲', value: 4, color: '#E0409A' },
        { name: '污水处理', value: 4, color: '#107C10' },
        { name: '射线防护', value: 3, color: '#7A5AF8' },
        { name: '高压氧舱', value: 2, color: '#D93025' }
      ],
      // 按工单来源（和 = 46）
      bySource: [
        { name: 'AI隐患随手拍转单', value: 18, color: '#2173D8' },
        { name: '小程序问题上报', value: 22, color: '#00A6C8' },
        { name: 'Web台账新增', value: 6, color: '#7A5AF8' }
      ],
      trend: {
        labels: ['11-15', '11-19', '11-23', '11-27', '12-01', '12-05', '12-09', '12-11'],
        created: [5, 6, 7, 5, 6, 7, 6, 4],
        closed: [4, 5, 6, 4, 5, 6, 3, 2]
      }
    },
    // 安全责任主体履约（total 和 = 46，closed 和 = 35）
    subjects: [
      { name: '中建八局总包运维部', role: '总包', scope: '其他(建筑维保)', total: 7, closed: 6, avgHours: 2.1 },
      { name: '华康医用气体维保', role: '分包', scope: '医用气体 / 高压氧舱', total: 10, closed: 8, avgHours: 2.2 },
      { name: '洁净环境专项维保', role: '分包', scope: '净化工程 / 射线防护', total: 10, closed: 8, avgHours: 2.6 },
      { name: '净源医疗水务运维', role: '分包', scope: '医疗纯水 / 污水处理', total: 10, closed: 7, avgHours: 2.5 },
      { name: '智联弱电物流运维', role: '分包', scope: '物流传输 / 呼叫对讲', total: 9, closed: 6, avgHours: 2.4 }
    ],
    // 工单物资自动出库统计（V1.4 五.20.3 & 七.23）
    materials: {
      outboundOrders: 19,
      lowStockAlerts: 2,
      topItems: [
        { name: 'G4 初效过滤棉', spec: '595×595mm', qty: 16, unit: '片', stock: 12, warn: true },
        { name: 'RO 阻垢剂药液', spec: '25kg/桶', qty: 6, unit: '桶', stock: 18, warn: false },
        { name: '医用氧气减压阀垫片', spec: 'DN20 铜质', qty: 14, unit: '套', stock: 8, warn: true },
        { name: '次氯酸钠消毒液', spec: '20L/桶', qty: 8, unit: '桶', stock: 24, warn: false },
        { name: '床头呼叫按键模块', spec: 'IP-H08型', qty: 5, unit: '个', stock: 15, warn: false }
      ]
    }
  },

  '30d': {
    updatedAt: '2026-12-11 09:30',
    hazard: {
      total: 26,
      pending: 4,
      resolved: 22,
      closeRate: 84.6,
      bySource: [
        { name: 'AI 随手拍', value: 19, color: '#2173D8' },
        { name: 'Web 人工排查', value: 7, color: '#7A5AF8' }
      ]
    },
    workOrder: {
      total: 68,
      pending: 3,
      processing: 5,
      inspecting: 3,
      closed: 57,
      inProgressTotal: 11,
      closeRate: 83.8,
      avgHandleHours: 2.3,
      avgTotalHours: 5.4,
      byCategory: [
        { name: '医用气体', value: 12, color: '#2173D8' },
        { name: '净化工程', value: 11, color: '#00B8A9' },
        { name: '其他(总包)', value: 10, color: '#6B7A90' },
        { name: '医疗纯水', value: 9, color: '#00A6C8' },
        { name: '物流传输', value: 7, color: '#FF9500' },
        { name: '呼叫对讲', value: 6, color: '#E0409A' },
        { name: '污水处理', value: 6, color: '#107C10' },
        { name: '射线防护', value: 4, color: '#7A5AF8' },
        { name: '高压氧舱', value: 3, color: '#D93025' }
      ],
      bySource: [
        { name: 'AI隐患随手拍转单', value: 26, color: '#2173D8' },
        { name: '小程序问题上报', value: 33, color: '#00A6C8' },
        { name: 'Web台账新增', value: 9, color: '#7A5AF8' }
      ],
      trend: {
        labels: ['11-12', '11-16', '11-20', '11-24', '11-28', '12-02', '12-06', '12-11'],
        created: [8, 9, 10, 8, 9, 8, 9, 7],
        closed: [7, 8, 9, 7, 8, 7, 6, 5]
      }
    },
    subjects: [
      { name: '中建八局总包运维部', role: '总包', scope: '其他(建筑维保)', total: 10, closed: 9, avgHours: 2.0 },
      { name: '华康医用气体维保', role: '分包', scope: '医用气体 / 高压氧舱', total: 15, closed: 13, avgHours: 2.2 },
      { name: '洁净环境专项维保', role: '分包', scope: '净化工程 / 射线防护', total: 15, closed: 13, avgHours: 2.5 },
      { name: '净源医疗水务运维', role: '分包', scope: '医疗纯水 / 污水处理', total: 15, closed: 12, avgHours: 2.4 },
      { name: '智联弱电物流运维', role: '分包', scope: '物流传输 / 呼叫对讲', total: 13, closed: 10, avgHours: 2.3 }
    ],
    materials: {
      outboundOrders: 28,
      lowStockAlerts: 2,
      topItems: [
        { name: 'G4 初效过滤棉', spec: '595×595mm', qty: 24, unit: '片', stock: 12, warn: true },
        { name: '医用氧气减压阀垫片', spec: 'DN20 铜质', qty: 20, unit: '套', stock: 8, warn: true },
        { name: '次氯酸钠消毒液', spec: '20L/桶', qty: 12, unit: '桶', stock: 24, warn: false },
        { name: 'RO 阻垢剂药液', spec: '25kg/桶', qty: 9, unit: '桶', stock: 18, warn: false },
        { name: '床头呼叫按键模块', spec: 'IP-H08型', qty: 7, unit: '个', stock: 15, warn: false }
      ]
    }
  },

  all: {
    updatedAt: '2026-12-11 09:30',
    hazard: {
      total: 52,
      pending: 4,
      resolved: 48,
      closeRate: 92.3,
      bySource: [
        { name: 'AI 随手拍', value: 38, color: '#2173D8' },
        { name: 'Web 人工排查', value: 14, color: '#7A5AF8' }
      ]
    },
    workOrder: {
      total: 142,
      pending: 3,
      processing: 5,
      inspecting: 3,
      closed: 131,
      inProgressTotal: 11,
      closeRate: 92.3,
      avgHandleHours: 2.2,
      avgTotalHours: 5.1,
      byCategory: [
        { name: '医用气体', value: 25, color: '#2173D8' },
        { name: '净化工程', value: 23, color: '#00B8A9' },
        { name: '其他(总包)', value: 22, color: '#6B7A90' },
        { name: '医疗纯水', value: 19, color: '#00A6C8' },
        { name: '物流传输', value: 14, color: '#FF9500' },
        { name: '呼叫对讲', value: 13, color: '#E0409A' },
        { name: '污水处理', value: 12, color: '#107C10' },
        { name: '射线防护', value: 8, color: '#7A5AF8' },
        { name: '高压氧舱', value: 6, color: '#D93025' }
      ],
      bySource: [
        { name: 'AI隐患随手拍转单', value: 52, color: '#2173D8' },
        { name: '小程序问题上报', value: 71, color: '#00A6C8' },
        { name: 'Web台账新增', value: 19, color: '#7A5AF8' }
      ],
      trend: {
        labels: ['07月', '08月', '09月', '10月', '11月', '12月'],
        created: [18, 22, 24, 26, 28, 24],
        closed: [18, 22, 24, 25, 26, 16]
      }
    },
    subjects: [
      { name: '中建八局总包运维部', role: '总包', scope: '其他(建筑维保)', total: 22, closed: 21, avgHours: 1.9 },
      { name: '华康医用气体维保', role: '分包', scope: '医用气体 / 高压氧舱', total: 31, closed: 29, avgHours: 2.1 },
      { name: '洁净环境专项维保', role: '分包', scope: '净化工程 / 射线防护', total: 31, closed: 29, avgHours: 2.4 },
      { name: '净源医疗水务运维', role: '分包', scope: '医疗纯水 / 污水处理', total: 31, closed: 28, avgHours: 2.3 },
      { name: '智联弱电物流运维', role: '分包', scope: '物流传输 / 呼叫对讲', total: 27, closed: 24, avgHours: 2.2 }
    ],
    materials: {
      outboundOrders: 64,
      lowStockAlerts: 2,
      topItems: [
        { name: 'G4 初效过滤棉', spec: '595×595mm', qty: 56, unit: '片', stock: 12, warn: true },
        { name: '医用氧气减压阀垫片', spec: 'DN20 铜质', qty: 42, unit: '套', stock: 8, warn: true },
        { name: '次氯酸钠消毒液', spec: '20L/桶', qty: 30, unit: '桶', stock: 24, warn: false },
        { name: 'RO 阻垢剂药液', spec: '25kg/桶', qty: 22, unit: '桶', stock: 18, warn: false },
        { name: '床头呼叫按键模块', spec: 'IP-H08型', qty: 16, unit: '个', stock: 15, warn: false }
      ]
    }
  }
}

// 实时业务闭环动态（覆盖 V1.4 核心全流程：AI随手拍、自动路由、转单、物资出库、验收销号）
export const RECENT_ACTIVITIES = [
  {
    id: 'ACT-01',
    tag: 'AI随手拍',
    tagType: 'primary',
    title: 'RO纯水产水电导率偏高 → 自动匹配风险点并转工单',
    meta: '医技楼2F · 自动路由至 净源医疗水务运维',
    time: '09:18',
    target: '/work-order'
  },
  {
    id: 'ACT-02',
    tag: '主体转单',
    tagType: 'info',
    title: '负压吸引真空度预警工单已接单并转交处理人',
    meta: '华康医用气体维保 · 管理员 → 李强（处理中）',
    time: '08:52',
    target: '/work-order'
  },
  {
    id: 'ACT-03',
    tag: '物资出库',
    tagType: 'warning',
    title: '手术部初效滤网更换提交结果，自动出库 G4 滤棉×4',
    meta: '洁净环境专项维保 · 库存已同步扣减 · 待验收',
    time: '昨天 17:35',
    target: '/work-order'
  },
  {
    id: 'ACT-04',
    tag: '验收销号',
    tagType: 'success',
    title: '住院部B栋3F氧气阀门渗漏工单院方验收通过',
    meta: '工单已关闭 · 关联隐患 HZ-2026-007 同步已处理',
    time: '昨天 16:10',
    target: '/hazards'
  },
  {
    id: 'ACT-05',
    tag: '问题上报',
    tagType: 'primary',
    title: '门诊大厅走廊吊顶松动（其他分类）自动路由总包',
    meta: '中建八局总包运维部 · 已进入主体待处理列表',
    time: '昨天 14:20',
    target: '/work-order'
  },
  {
    id: 'ACT-06',
    tag: '验收销号',
    tagType: 'success',
    title: '气动物流3#站点卡堵工单完成复核关闭',
    meta: '智联弱电物流运维 · 实际处理耗时 1.6h',
    time: '昨天 11:05',
    target: '/work-order'
  }
]

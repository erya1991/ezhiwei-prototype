// ==================== E智维 · Web 个人工作台业务数据（对齐 V1.4 我的工单规范） ====================
import { reactive } from 'vue'

// 责任分类 → 责任主体 & 主体管理人员自动路由表（V1.4 一.5）
export const CATEGORY_ROUTING = [
  { category: '医用气体系统', subject: '华康医用气体维保', manager: '周磊', workers: ['李强', '赵刚'] },
  { category: '医疗纯水系统', subject: '净源医疗水务运维', manager: '陈建国', workers: ['陈建国', '孙浩', '钱明'] },
  { category: '净化工程', subject: '洁净环境专项维保', manager: '刘敏', workers: ['刘敏', '张伟'] },
  { category: '射线防护工程', subject: '洁净环境专项维保', manager: '刘敏', workers: ['周洋', '刘敏'] },
  { category: '物流传输系统', subject: '智联弱电物流运维', manager: '赵磊', workers: ['赵磊', '吴军'] },
  { category: '污水处理工程', subject: '净源医疗水务运维', manager: '陈建国', workers: ['王涛', '孙浩'] },
  { category: '智能化 / 呼叫对讲系统', subject: '智联弱电物流运维', manager: '赵磊', workers: ['吴军', '赵磊'] },
  { category: '高压氧舱等特殊装备', subject: '华康医用气体维保', manager: '周磊', workers: ['李强', '周磊'] },
  { category: '其他（建筑维保）', subject: '中建八局总包运维部', manager: '林峰', workers: ['林峰', '马超'] }
]

export const AVAILABLE_MATERIALS = [
  { code: 'MAT-001', name: 'G4 初效过滤棉', spec: '595×595mm', unit: '片', stock: 12 },
  { code: 'MAT-002', name: 'RO 阻垢剂药液', spec: '25kg/桶', unit: '桶', stock: 18 },
  { code: 'MAT-003', name: '医用氧气减压阀垫片', spec: 'DN20 铜质', unit: '套', stock: 8 },
  { code: 'MAT-004', name: '次氯酸钠消毒液', spec: '20L/桶', unit: '桶', stock: 24 },
  { code: 'MAT-005', name: '床头呼叫按键模块', spec: 'IP-H08型', unit: '个', stock: 15 },
  { code: 'MAT-006', name: 'RO 膜壳 O 型密封圈', spec: '8040 食品级', unit: '个', stock: 20 }
]

export const WO_STATUS_META = {
  pending: { label: '待处理', color: '#FF9500', bg: '#FFF4E5', textColor: '#8A4B00' },
  processing: { label: '处理中', color: '#2173D8', bg: '#E8F1FC' },
  inspecting: { label: '待验收', color: '#7A5AF8', bg: '#F2EEFF' },
  closed: { label: '已关闭', color: '#107C10', bg: '#E8F4E8' }
}

export const workbenchOrders = reactive([
  {
    id: 'WO-2026-1201',
    title: 'RO 纯水机组产水电导率偏高（2.8 μS/cm）',
    source: 'AI隐患随手拍转单',
    category: '医疗纯水系统',
    project: '南京市浦口人民医院',
    location: '医技楼 2F 中央纯水机房',
    desc: '在线电导率仪监测产水电导率升至 2.8 μS/cm，超 YY 0572 限值 1.0 μS/cm，需排查 RO 膜组及密封圈。',
    hazardId: 'HZ-2026-003',
    riskPoint: '反渗透（RO）主机系统 · 膜污染/密封失效',
    reporter: '王芳',
    reporterType: '院方',
    subject: '净源医疗水务运维',
    subjectManager: '陈建国',
    assignee: '陈建国',
    inspector: '张明',
    status: 'pending',
    createdAt: '2026-12-12 09:12',
    acceptedAt: '',
    submittedAt: '',
    closedAt: '',
    handleResult: '',
    materials: [],
    transferLogs: [],
    timeline: [
      { time: '09:12', text: '王芳（院方）通过 AI 随手拍提交隐患 HZ-2026-003，自动生成工单并路由至 净源医疗水务运维（陈建国）' }
    ]
  },
  {
    id: 'WO-2026-1202',
    title: '污水处理站次氯酸钠计量泵频率波动排查',
    source: '小程序问题上报',
    category: '污水处理工程',
    project: '南京市浦口人民医院',
    location: '院区西南角地下污水处理站加药间',
    desc: '加药计量泵出口压力轻微波动，建议检查单向阀与隔膜紧固情况。',
    hazardId: '',
    riskPoint: '',
    reporter: '张明',
    reporterType: '院方',
    subject: '净源医疗水务运维',
    subjectManager: '陈建国',
    assignee: '陈建国',
    inspector: '张明',
    status: 'pending',
    createdAt: '2026-12-12 08:45',
    acceptedAt: '',
    submittedAt: '',
    closedAt: '',
    handleResult: '',
    materials: [],
    transferLogs: [],
    timeline: [
      { time: '08:45', text: '张明（院方）提交问题上报，自动路由至 净源医疗水务运维（陈建国）待处理' }
    ]
  },
  {
    id: 'WO-2026-1203',
    title: '急诊楼 1F 负压吸引机组真空度临近预警阈值',
    source: 'AI隐患随手拍转单',
    category: '医用气体系统',
    project: '南京市浦口人民医院',
    location: '急诊楼 1F 中心负压机房',
    desc: '负压吸引总管真空度 -61.5 kPa 临近上限 -60 kPa，需排查汽水分离器与管路气密性。',
    hazardId: 'HZ-2026-002',
    riskPoint: '中心负压吸引机组 · 管路密封泄漏',
    reporter: '王芳',
    reporterType: '院方',
    subject: '华康医用气体维保',
    subjectManager: '周磊',
    assignee: '李强',
    inspector: '王芳',
    status: 'processing',
    createdAt: '2026-12-11 16:20',
    acceptedAt: '2026-12-11 16:32',
    submittedAt: '',
    closedAt: '',
    handleResult: '',
    materials: [],
    transferLogs: [
      { time: '2026-12-11 16:35', from: '周磊', to: '李强', by: '周磊', note: '请优先检查 2# 真空泵密封垫片并测试稳压' }
    ],
    timeline: [
      { time: '昨天 16:20', text: '王芳通过 AI 随手拍提交隐患，自动路由至 华康医用气体维保（周磊）' },
      { time: '昨天 16:32', text: '主体管理员周磊已接单，确认验收人：王芳' },
      { time: '昨天 16:35', text: '周磊转单给本主体工程师 李强 处理' }
    ]
  },
  {
    id: 'WO-2026-1204',
    title: '液氧汽化器出口减压阀组结霜检查与调压',
    source: '小程序问题上报',
    category: '医用气体系统',
    project: '南京市浦口人民医院',
    location: '住院楼 A 栋 B1 液氧站',
    desc: '早高峰用氧量大，汽化器出口压力波动，需核验调压阀垫片及切换阀组。',
    hazardId: 'HZ-2026-004',
    riskPoint: '液氧储存与汽化系统 · 调压阀波动',
    reporter: '张明',
    reporterType: '院方',
    subject: '华康医用气体维保',
    subjectManager: '周磊',
    assignee: '李强',
    inspector: '张明',
    status: 'processing',
    createdAt: '2026-12-11 14:10',
    acceptedAt: '2026-12-11 14:25',
    submittedAt: '',
    closedAt: '',
    handleResult: '',
    materials: [],
    transferLogs: [
      { time: '2026-12-11 14:28', from: '周磊', to: '李强', by: '周磊', note: '携带 DN20 减压阀垫片现场排查' }
    ],
    timeline: [
      { time: '昨天 14:10', text: '张明提交问题上报，自动路由至 华康医用气体维保（周磊）' },
      { time: '昨天 14:25', text: '周磊已接单并转单给 李强 处理' }
    ]
  },
  {
    id: 'WO-2026-1205',
    title: '纯水分配泵出口压力表校验与密封紧固',
    source: 'Web台账新增',
    category: '医疗纯水系统',
    project: '南京市浦口人民医院',
    location: '医技楼 2F 纯水机房',
    desc: '例行复核分配泵出口压力读数，更换老化 O 型密封圈。',
    hazardId: '',
    riskPoint: '',
    reporter: '张明',
    reporterType: '院方',
    subject: '净源医疗水务运维',
    subjectManager: '陈建国',
    assignee: '陈建国',
    inspector: '张明',
    status: 'processing',
    createdAt: '2026-12-11 11:05',
    acceptedAt: '2026-12-11 11:18',
    submittedAt: '',
    closedAt: '',
    handleResult: '',
    materials: [],
    transferLogs: [],
    timeline: [
      { time: '昨天 11:05', text: '张明在 Web 工单台账新增工单，自动路由至 净源医疗水务运维（陈建国）' },
      { time: '昨天 11:18', text: '陈建国已接单（本人处理）' }
    ]
  },
  {
    id: 'WO-2026-1206',
    title: '手术部 3# 间初效过滤棉更换与压差复测',
    source: 'AI隐患随手拍转单',
    category: '净化工程',
    project: '南京市浦口人民医院',
    location: '手术部 5F 净化空调机房',
    desc: '已更换 4 片 G4 初效过滤棉，复测 3# 手术间正压压差恢复至 12.5 Pa，提请院方验收。',
    hazardId: 'HZ-2026-001',
    riskPoint: '洁净空调过滤段 · 滤网积尘阻力超标',
    reporter: '王芳',
    reporterType: '院方',
    subject: '洁净环境专项维保',
    subjectManager: '刘敏',
    assignee: '张伟',
    inspector: '王芳',
    status: 'inspecting',
    createdAt: '2026-12-10 15:10',
    acceptedAt: '2026-12-10 15:24',
    submittedAt: '2026-12-11 17:35',
    closedAt: '',
    handleResult: '已清洗初效箱体并更换 G4 初效过滤棉 4 片，风量与压差恢复正常（12.5 Pa）。',
    materials: [{ code: 'MAT-001', name: 'G4 初效过滤棉', qty: 4, unit: '片' }],
    transferLogs: [
      { time: '2026-12-10 15:26', from: '刘敏', to: '张伟', by: '刘敏', note: '按手术间隙安排更换初效滤网' }
    ],
    timeline: [
      { time: '12-10 15:10', text: '王芳提交 AI 随手拍隐患，自动生成工单路由至 洁净环境专项维保' },
      { time: '12-10 15:26', text: '刘敏接单并转单给 张伟' },
      { time: '昨天 17:35', text: '张伟提交处理结果，自动出库「G4 初效过滤棉 ×4」，进入待验收' }
    ]
  },
  {
    id: 'WO-2026-1207',
    title: '住院楼 B 栋 3F 氧气管道阀门锈蚀更换',
    source: 'AI隐患随手拍转单',
    category: '医用气体系统',
    project: '南京市浦口人民医院',
    location: '住院楼 B 栋 3F 管道井',
    desc: '更换锈蚀球阀并完成 0.8 MPa 气密性保压测试，验收通过已闭环。',
    hazardId: 'HZ-2026-007',
    riskPoint: '医用气体管网 · 阀门法兰锈蚀渗漏',
    reporter: '王芳',
    reporterType: '院方',
    subject: '华康医用气体维保',
    subjectManager: '周磊',
    assignee: '李强',
    inspector: '张明',
    status: 'closed',
    createdAt: '2026-12-09 10:12',
    acceptedAt: '2026-12-09 10:25',
    submittedAt: '2026-12-09 12:40',
    closedAt: '2026-12-10 16:10',
    handleResult: '已更换 DN20 医用脱脂铜球阀及密封垫片，气密测试 30 分钟无压降。',
    materials: [{ code: 'MAT-003', name: '医用氧气减压阀垫片', qty: 2, unit: '套' }],
    transferLogs: [],
    timeline: [
      { time: '12-09 10:12', text: '王芳通过 AI 随手拍上报隐患 HZ-2026-007，自动生成工单' },
      { time: '12-09 12:40', text: '李强完成更换与保压测试，自动出库垫片 ×2，提交验收' },
      { time: '12-10 16:10', text: '张明（院方）验收通过，工单已关闭，隐患 HZ-2026-007 同步变为「已处理」' }
    ]
  }
])

export const WORKBENCH_NOTICES = [
  { id: 'N1', type: 'primary', title: '系统自动路由通知', desc: 'WO-2026-1201（医疗纯水）已按责任分类自动分配至 净源医疗水务运维', time: '09:12' },
  { id: 'N2', type: 'warning', title: '待验收提醒', desc: 'WO-2026-1206（手术部初效滤网更换）已提交处理结果并自动出库，请验收确认', time: '昨天 17:35' },
  { id: 'N3', type: 'success', title: '隐患同步销号', desc: 'WO-2026-1207 验收通过已关闭，关联隐患 HZ-2026-007 已自动更新为「已处理」', time: '昨天 16:10' }
]

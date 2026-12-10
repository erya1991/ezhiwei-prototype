// ==================== 缺陷期安全隐患闭环 · 单一数据源 ====================
// 全平台（驾驶舱/台账/整改闭环/数字孪生/医工委体检）共享这一份数据，
// 任何页面的数字都从这里派生，保证"经得起追问"。
import { reactive, computed } from 'vue'

// ---------- 8 大医疗专项 ----------
export const SPECIALTIES = [
  {
    id: 'medical-gas', name: '医用气体系统', short: '医用气体', icon: '🫧', color: '#2173D8',
    desc: '液氧站 · 氧气 / 负压吸引 / 压缩空气管道',
    model: '', // 3D 模型路径（用户陆续提供，空则显示占位）
    monitors: [
      { key: '氧气总管压力', unit: 'MPa', min: 0.6, max: 0.8, value: 0.72, ok: true },
      { key: '负压吸引真空度', unit: 'kPa', min: -80, max: -60, value: -55, ok: false, alarm: '真空度不足' },
      { key: '压缩空气压力', unit: 'MPa', min: 0.6, max: 0.8, value: 0.68, ok: true },
      { key: '液氧储罐液位', unit: '%', min: 20, max: 100, value: 64, ok: true }
    ]
  },
  {
    id: 'pure-water', name: '医疗纯水系统', short: '医疗纯水', icon: '💧', color: '#00A6C8',
    desc: '中央纯水 · 直饮水',
    model: '/models/water-system-skid.glb', // 已有 Meshy 模型（撬装机组）
    monitors: [
      { key: '产水电导率', unit: 'μS/cm', min: 0, max: 1, value: 2.8, ok: false, alarm: '电导率超标' },
      { key: 'TOC', unit: 'mg/L', min: 0, max: 0.5, value: 0.32, ok: true },
      { key: 'pH', unit: '', min: 6.5, max: 7.5, value: 7.1, ok: true },
      { key: '产水流量', unit: 'm³/h', min: 0, max: 12, value: 8.6, ok: true }
    ]
  },
  {
    id: 'purification', name: '净化工程', short: '净化工程', icon: '❄️', color: '#00B8A9',
    desc: '手术部 · ICU · 消毒供应中心洁净空调',
    model: '',
    monitors: [
      { key: '温度', unit: '℃', min: 22, max: 25, value: 24.2, ok: true },
      { key: '相对湿度', unit: '%RH', min: 40, max: 60, value: 58, ok: true },
      { key: '压差', unit: 'Pa', min: 5, max: 50, value: 3.8, ok: false, alarm: '压差失守' },
      { key: '尘埃粒子', unit: 'pc/m³', min: 0, max: 3520, value: 1280, ok: true }
    ]
  },
  {
    id: 'radiation', name: '射线防护工程', short: '射线防护', icon: '☢️', color: '#7A5AF8',
    desc: '放疗科 · 放射科防辐射屏蔽',
    model: '',
    monitors: [
      { key: '辐射剂量率', unit: 'μSv/h', min: 0, max: 0.5, value: 0.12, ok: true },
      { key: '门禁联锁', unit: '', min: 0, max: 1, value: 1, ok: true },
      { key: '屏蔽完整性', unit: '', min: 0, max: 1, value: 0.8, ok: false, alarm: '局部屏蔽待检' }
    ]
  },
  {
    id: 'logistics', name: '物流传输系统', short: '物流传输', icon: '📦', color: '#FF9500',
    desc: '气动物流 · 轨道小车',
    model: '',
    monitors: [
      { key: '传输成功率', unit: '%', min: 95, max: 100, value: 98.6, ok: true },
      { key: '设备在线率', unit: '%', min: 95, max: 100, value: 97.2, ok: true },
      { key: '3#站点状态', unit: '', min: 0, max: 1, value: 0, ok: false, alarm: '收发故障' }
    ]
  },
  {
    id: 'sewage', name: '污水处理工程', short: '污水处理', icon: '♻️', color: '#107C10',
    desc: '污水处理站',
    model: '',
    monitors: [
      { key: 'COD', unit: 'mg/L', min: 0, max: 250, value: 168, ok: true },
      { key: '余氯', unit: 'mg/L', min: 0.5, max: 8, value: 3.2, ok: true },
      { key: 'pH', unit: '', min: 6, max: 9, value: 7.4, ok: true },
      { key: '粪大肠菌群', unit: 'MPN/L', min: 0, max: 500, value: 180, ok: true }
    ]
  },
  {
    id: 'call', name: '智能化 / 呼叫对讲系统', short: '呼叫对讲', icon: '📞', color: '#E0409A',
    desc: '护理呼叫 · 排队叫号等弱电专项',
    model: '',
    monitors: [
      { key: '呼叫响应时间', unit: 's', min: 0, max: 10, value: 6, ok: true },
      { key: '设备在线率', unit: '%', min: 95, max: 100, value: 99.1, ok: true },
      { key: '排队叫号', unit: '', min: 0, max: 1, value: 1, ok: true }
    ]
  },
  {
    id: 'hyperbaric', name: '高压氧舱等特殊装备', short: '高压氧舱', icon: '🛟', color: '#D93025',
    desc: '舱体 · 供氧 · 消防配套',
    model: '',
    monitors: [
      { key: '舱内压力', unit: 'MPa', min: 0, max: 0.2, value: 0.18, ok: true },
      { key: '氧浓度', unit: '%', min: 19.5, max: 23, value: 21.4, ok: true },
      { key: '温湿度', unit: '', min: 0, max: 1, value: 1, ok: true }
    ]
  }
]

export const specialtyById = (id) => SPECIALTIES.find(s => s.id === id)

// ---------- 枚举与标签 ----------
export const LEVEL = {
  high: { label: '高风险', color: '#D93025', bg: '#FDE8E7' },
  mid: { label: '中风险', color: '#FF9500', bg: '#FFF4E5' },
  low: { label: '低风险', color: '#107C10', bg: '#E8F4E8' }
}
export const SOURCE = {
  device: { label: '设备监测', color: '#00A6C8' },
  ai: { label: 'AI巡检', color: '#7A5AF8' },
  expert: { label: '医工委体检', color: '#2173D8' }
}
export const STATUS = {
  pending: { label: '待派单', color: '#FF9500' },
  rectifying: { label: '整改中', color: '#2173D8' },
  reviewing: { label: '待复核', color: '#7A5AF8' },
  closed: { label: '已销项', color: '#107C10' }
}

// ---------- 隐患台账（单一数据源，全平台共享） ----------
export const hazards = reactive([
  // —— 来源：设备监测 ——
  { id: 'HZ-2026-001', title: '手术室 3#间送风压差持续偏低', specialty: 'purification', location: '手术部 5F 3#手术间', riskLevel: 'high', source: 'device', sourceDetail: '压差传感器 P-305 实时曲线，持续 <5Pa 达 42 分钟', foundAt: '2026-12-07 09:32', status: 'rectifying', assignee: '张伟', deadline: '2026-12-09', desc: 'GB 50333 要求手术室相对相邻房间压差 ≥5Pa，当前 3.8Pa，存在洁净度失守、交叉污染风险。' },
  { id: 'HZ-2026-002', title: '负压吸引系统真空度不足', specialty: 'medical-gas', location: '急诊楼 1F 负压机组', riskLevel: 'mid', source: 'device', sourceDetail: '负压真空度传感器，当前 -55kPa 低于下限 -60kPa', foundAt: '2026-12-06 14:20', status: 'pending', assignee: '', deadline: '', desc: '真空度不足将影响手术室吸引与引流，需排查机组、管路密封及汽水分离器。' },
  { id: 'HZ-2026-003', title: 'RO 纯水机组产水电导率上升', specialty: 'pure-water', location: '医技楼 2F 纯水机房', riskLevel: 'high', source: 'device', sourceDetail: '在线电导率仪，从 0.8 升至 2.8μS/cm', foundAt: '2026-12-05 18:40', status: 'reviewing', assignee: '陈建国', deadline: '2026-12-08', desc: '产水电导率 2.8μS/cm 超 YY 0572 限值 1μS/cm，疑似膜污染或 O 型圈泄漏。' },
  { id: 'HZ-2026-004', title: '液氧汽化器出口压力波动', specialty: 'medical-gas', location: '住院楼 A 栋 B1 液氧站', riskLevel: 'high', source: 'device', sourceDetail: '汽化器出口压力变送器，波动幅度超 ±0.05MPa', foundAt: '2026-12-04 08:15', status: 'rectifying', assignee: '李强', deadline: '2026-12-10', desc: '压力波动影响末端供氧稳定性，需排查汽化器结霜与调压阀组。' },
  { id: 'HZ-2026-005', title: '污水次氯酸钠投加泵出力异常', specialty: 'sewage', location: '污水处理站加药间', riskLevel: 'mid', source: 'device', sourceDetail: '计量泵频率反馈异常', foundAt: '2026-11-28 11:05', status: 'closed', assignee: '王涛', deadline: '2026-12-02', desc: '投加量不稳定将影响消毒效果，已更换计量泵隔膜。' },
  { id: 'HZ-2026-006', title: '高压氧舱氧浓度传感器漂移', specialty: 'hyperbaric', location: '高压氧舱治疗区', riskLevel: 'mid', source: 'device', sourceDetail: '舱内氧浓度在线分析仪校准漂移', foundAt: '2026-12-03 16:30', status: 'pending', assignee: '', deadline: '', desc: '氧浓度监测是高压氧舱安全关键参数，需校验或更换传感器。' },

  // —— 来源：AI 巡检（移动端随手拍）——
  { id: 'HZ-2026-007', title: '氧气管道阀门锈蚀渗漏', specialty: 'medical-gas', location: '住院楼 B 栋 3F 管道井', riskLevel: 'high', source: 'ai', sourceDetail: '巡检员随手拍 · AI 识别置信度 94%', foundAt: '2026-12-07 10:12', status: 'pending', assignee: '', deadline: '', desc: '阀门法兰处可见锈蚀与微量渗液，需立即更换阀门并做气密性试验。', photo: '/图片/中央空调机组.png' },
  { id: 'HZ-2026-008', title: '手术部通道堆放杂物堵塞回风口', specialty: 'purification', location: '手术部 5F 污物通道', riskLevel: 'mid', source: 'ai', sourceDetail: '巡检员随手拍 · AI 识别置信度 91%', foundAt: '2026-12-06 09:05', status: 'rectifying', assignee: '刘敏', deadline: '2026-12-08', desc: '回风口被杂物遮挡，影响洁净区气流组织与换气次数。' },
  { id: 'HZ-2026-009', title: '放射科防护门闭锁指示灯异常', specialty: 'radiation', location: '放射科 CT 室', riskLevel: 'mid', source: 'ai', sourceDetail: '巡检员随手拍 · AI 识别置信度 88%', foundAt: '2026-12-05 13:48', status: 'reviewing', assignee: '周洋', deadline: '2026-12-09', desc: '防护门闭锁状态灯不亮，联锁功能需检测确认。' },
  { id: 'HZ-2026-010', title: '气动物流 3#站点传输瓶卡堵', specialty: 'logistics', location: '门诊楼 3F 气动物流站', riskLevel: 'low', source: 'ai', sourceDetail: '巡检员随手拍 · AI 识别置信度 90%', foundAt: '2026-11-30 15:22', status: 'closed', assignee: '赵磊', deadline: '2026-12-03', desc: '传输瓶卡在弯道处，已取出并清理管道。' },
  { id: 'HZ-2026-011', title: '护士站呼叫按钮失灵', specialty: 'call', location: '住院楼 A 栋 3F 护士站', riskLevel: 'low', source: 'ai', sourceDetail: '巡检员随手拍 · AI 识别置信度 86%', foundAt: '2026-12-02 10:40', status: 'pending', assignee: '', deadline: '', desc: '护理呼叫按钮无响应，影响医患沟通响应时效。' },

  // —— 来源：医工委体检（专家月度检查）——
  { id: 'HZ-2026-012', title: '液氧站安全距离警示标识缺失', specialty: 'medical-gas', location: '液氧站外围', riskLevel: 'mid', source: 'expert', sourceDetail: '医工委 12 月体检报告 · 第 2.1 条', foundAt: '2026-12-06 15:00', status: 'reviewing', assignee: '李强', deadline: '2026-12-10', desc: '液氧站安全距离区域未设置明显警示标识与隔离护栏。' },
  { id: 'HZ-2026-013', title: 'ICU 初效过滤器超期未更换', specialty: 'purification', location: '住院楼 A 栋 8F ICU', riskLevel: 'mid', source: 'expert', sourceDetail: '医工委 12 月体检报告 · 第 4.3 条', foundAt: '2026-12-06 15:00', status: 'rectifying', assignee: '刘敏', deadline: '2026-12-08', desc: '初效过滤器压差已超更换阈值，影响净化效果并增加风机能耗。' },
  { id: 'HZ-2026-014', title: '直饮水系统死腔管道未冲洗', specialty: 'pure-water', location: '后勤楼 2F 直饮水间', riskLevel: 'low', source: 'expert', sourceDetail: '医工委 11 月体检报告 · 第 5.2 条', foundAt: '2026-11-15 15:00', status: 'closed', assignee: '陈建国', deadline: '2026-11-28', desc: '死腔管道长期未冲洗，存在微生物滋生风险，已按规程冲洗并取样检测。' },
  { id: 'HZ-2026-015', title: '放疗科屏蔽墙局部验收记录缺失', specialty: 'radiation', location: '放疗科加速器机房', riskLevel: 'high', source: 'expert', sourceDetail: '医工委 12 月体检报告 · 第 3.1 条', foundAt: '2026-12-06 15:00', status: 'pending', assignee: '', deadline: '', desc: '屏蔽墙施工验收记录缺失，需补做射线防护检测并出具报告。' },
  { id: 'HZ-2026-016', title: '应急池液位计校验过期', specialty: 'sewage', location: '污水处理站应急池', riskLevel: 'low', source: 'expert', sourceDetail: '医工委 11 月体检报告 · 第 6.4 条', foundAt: '2026-11-15 15:00', status: 'closed', assignee: '王涛', deadline: '2026-11-25', desc: '应急池液位计超过校验周期，已送检并重新标定。' }
])

// ---------- 闭环操作（单源状态流转） ----------
export function assignHazard(id, assignee, deadline) {
  const h = hazards.find(x => x.id === id)
  if (h) { h.assignee = assignee; h.deadline = deadline; h.status = 'rectifying' }
}
export function submitRectification(id, { measures, beforePhoto, afterPhoto } = {}) {
  const h = hazards.find(x => x.id === id)
  if (h) { h.status = 'reviewing'; h.measures = measures; h.beforePhoto = beforePhoto; h.afterPhoto = afterPhoto; h.rectifiedAt = now() }
}
export function approveHazard(id, reviewer, note) {
  const h = hazards.find(x => x.id === id)
  if (h) { h.status = 'closed'; h.reviewer = reviewer; h.reviewNote = note; h.closedAt = now() }
}
export function addHazard(h) {
  hazards.unshift({ id: 'HZ-' + Date.now(), foundAt: now(), ...h })
}

function now() {
  const d = new Date()
  const p = n => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`
}

// ---------- 派生统计（驾驶舱/台账/闭环共享） ----------
const riskWeight = { high: 30, mid: 15, low: 5 }

export const stats = computed(() => {
  const total = hazards.length
  const closed = hazards.filter(h => h.status === 'closed').length
  const byStatus = { pending: 0, rectifying: 0, reviewing: 0, closed: 0 }
  const byLevel = { high: 0, mid: 0, low: 0 }
  const bySource = { device: 0, ai: 0, expert: 0 }
  const bySpecialty = {}
  hazards.forEach(h => {
    byStatus[h.status]++
    byLevel[h.riskLevel]++
    bySource[h.source]++
    bySpecialty[h.specialty] = (bySpecialty[h.specialty] || 0) + 1
  })
  const open = hazards.filter(h => h.status !== 'closed')
  const weightedOpen = open.reduce((s, h) => s + riskWeight[h.riskLevel], 0)
  const weightedTotal = hazards.reduce((s, h) => s + riskWeight[h.riskLevel], 0)
  const riskIndex = weightedTotal ? Math.round((weightedOpen / weightedTotal) * 100) : 0
  return {
    total,
    closed,
    open: total - closed,
    closedRate: total ? Math.round((closed / total) * 100) : 0,
    riskIndex,
    byStatus,
    byLevel,
    bySource,
    bySpecialty
  }
})

// 近 30 天隐患趋势（发现 vs 销项）—— 与当前台账口径一致的演示曲线
export const trend30d = {
  labels: ['11-09', '11-12', '11-15', '11-18', '11-21', '11-24', '11-27', '11-30', '12-03', '12-06', '12-08'],
  found: [2, 1, 3, 2, 4, 2, 3, 2, 3, 2, 1],
  closed: [1, 1, 2, 2, 2, 3, 2, 3, 3, 2, 1]
}

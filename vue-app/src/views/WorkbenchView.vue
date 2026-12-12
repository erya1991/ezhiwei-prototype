<script setup>
import { ref, computed, watch } from 'vue'
import { useRouter } from 'vue-router'
import { currentRole } from '../composables/useAuth'
import { showToast } from '../composables/useToast'
import {
  CATEGORY_ROUTING,
  AVAILABLE_MATERIALS,
  WO_STATUS_META,
  workbenchOrders,
  WORKBENCH_NOTICES
} from '../data/workbenchData'

const router = useRouter()

// ==================== 角色维度筛选本人工单 ====================
const myBuckets = computed(() => {
  const role = currentRole.value
  const user = role.userName
  const isAdmin = role.key === 'hospital-admin'

  const pending = workbenchOrders.filter((o) => {
    if (o.status !== 'pending') return false
    if (role.key === 'sub-manager') return o.subject === role.subjectName
    if (isAdmin) return true
    return o.subjectManager === user
  })

  const processing = workbenchOrders.filter((o) => {
    if (o.status !== 'processing') return false
    if (role.key === 'sub-manager') return o.subject === role.subjectName
    if (role.key === 'sub-worker') return o.assignee === user
    if (isAdmin) return true
    return o.assignee === user
  })

  const inspecting = workbenchOrders.filter((o) => {
    if (o.status !== 'inspecting') return false
    if (isAdmin) return true
    return o.inspector === user
  })

  const initiated = workbenchOrders.filter((o) => {
    if (isAdmin) return o.reporterType === '院方'
    return o.reporter === user
  })

  const completed = workbenchOrders.filter((o) => {
    if (o.status !== 'closed') return false
    if (isAdmin) return true
    if (role.key === 'sub-manager') return o.subject === role.subjectName
    return o.assignee === user || o.reporter === user || o.inspector === user
  })

  return { pending, processing, inspecting, initiated, completed }
})

// 不同角色的默认首选 Tab
function defaultTabForRole(roleKey) {
  if (roleKey === 'sub-manager') return 'pending'
  if (roleKey === 'sub-worker') return 'processing'
  if (roleKey === 'staff-normal') return 'initiated'
  return 'inspecting'
}

const activeTab = ref(defaultTabForRole(currentRole.value.key))
const searchText = ref('')
const categoryFilter = ref('all')

watch(
  () => currentRole.value.key,
  (newKey) => {
    activeTab.value = defaultTabForRole(newKey)
  }
)

const tabDefs = computed(() => [
  { key: 'pending', label: '待处理', count: myBuckets.value.pending.length },
  { key: 'processing', label: '处理中', count: myBuckets.value.processing.length },
  { key: 'inspecting', label: '待我验收', count: myBuckets.value.inspecting.length },
  { key: 'initiated', label: '我发起的', count: myBuckets.value.initiated.length },
  { key: 'completed', label: '我已完成', count: myBuckets.value.completed.length }
])

const visibleOrders = computed(() => {
  const list = myBuckets.value[activeTab.value] || []
  const kw = searchText.value.trim().toLowerCase()
  return list.filter((o) => {
    if (categoryFilter.value !== 'all' && o.category !== categoryFilter.value) return false
    if (!kw) return true
    return (
      o.id.toLowerCase().includes(kw) ||
      o.title.toLowerCase().includes(kw) ||
      o.location.toLowerCase().includes(kw) ||
      o.subject.toLowerCase().includes(kw)
    )
  })
})

// 顶部个人 KPI 卡片（随角色自适应）
const personalKpis = computed(() => {
  const b = myBuckets.value
  const roleKey = currentRole.value.key
  if (roleKey === 'sub-manager') {
    return [
      { label: '待处理（自动分配）', value: b.pending.length, color: '#FF9500', tab: 'pending' },
      { label: '本主体处理中', value: b.processing.length, color: '#2173D8', tab: 'processing' },
      { label: '本月已关闭', value: b.completed.length + 6, color: '#107C10', tab: 'completed' },
      { label: '主体平均耗时', value: '2.5h', color: '#7A5AF8', tab: 'completed' }
    ]
  }
  if (roleKey === 'sub-worker') {
    return [
      { label: '我的处理中', value: b.processing.length, color: '#2173D8', tab: 'processing' },
      { label: '已提交待验收', value: 1, color: '#7A5AF8', tab: 'completed' },
      { label: '本月已完成', value: b.completed.length + 5, color: '#107C10', tab: 'completed' },
      { label: '个人平均耗时', value: '2.1h', color: '#00A6C8', tab: 'completed' }
    ]
  }
  return [
    { label: '我发起的工单', value: b.initiated.length, color: '#2173D8', tab: 'initiated' },
    { label: '待我验收', value: b.inspecting.length, color: '#7A5AF8', tab: 'inspecting' },
    { label: '关联隐患待处理', value: b.initiated.filter((o) => o.hazardId && o.status !== 'closed').length, color: '#D93025', tab: 'initiated' },
    { label: '已闭环工单', value: b.completed.length, color: '#107C10', tab: 'completed' }
  ]
})

// 本主体可转单人员
const currentSubjectRoster = computed(() => {
  const sName = currentRole.value.subjectName
  const matched = CATEGORY_ROUTING.filter((c) => c.subject === sName)
  const workers = Array.from(new Set(matched.flatMap((c) => c.workers)))
  return {
    categories: matched.map((c) => c.category),
    workers
  }
})

// ==================== 快捷入口（仅保留问题上报与 AI 隐患随手拍） ====================
const quickActions = computed(() => [
  {
    key: 'report',
    icon: '📝',
    title: '问题上报',
    desc: '直接建单 · 自动路由责任主体',
    color: '#2173D8',
    action: () => openReportModal()
  },
  {
    key: 'snapshot',
    icon: '📷',
    title: 'AI 隐患随手拍',
    desc: '拍照匹配风险点自动转工单',
    color: '#7A5AF8',
    action: () => router.push('/snapshot')
  }
])

function nowStr() {
  const d = new Date()
  const p = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`
}

// ==================== 交互弹窗：详情 / 接单 / 转单 / 处理 / 验收 / 问题上报 ====================
const detailOrder = ref(null)
const actionModal = ref(null) // { type: 'accept'|'transfer'|'handle'|'inspect', order }

const formInspector = ref('张明')
const formTransferTo = ref('')
const formTransferNote = ref('')
const formHandleResult = ref('')
const formMatCode = ref('')
const formMatQty = ref(1)
const formInspectResult = ref('pass')
const formRejectReason = ref('')

function openAction(type, order) {
  actionModal.value = { type, order }
  if (type === 'accept') {
    formInspector.value = order.inspector || '张明'
  } else if (type === 'transfer') {
    const route = CATEGORY_ROUTING.find((c) => c.category === order.category)
    const candidates = (route?.workers || []).filter((w) => w !== order.assignee)
    formTransferTo.value = candidates[0] || ''
    formTransferNote.value = ''
  } else if (type === 'handle') {
    formHandleResult.value = ''
    formMatCode.value = ''
    formMatQty.value = 1
  } else if (type === 'inspect') {
    formInspectResult.value = 'pass'
    formRejectReason.value = ''
  }
}

function transferCandidates(order) {
  if (!order) return []
  const route = CATEGORY_ROUTING.find((c) => c.category === order.category)
  return (route?.workers || []).filter((w) => w !== order.assignee)
}

function submitAction() {
  if (!actionModal.value) return
  const { type, order } = actionModal.value
  const ts = nowStr()
  const actor = currentRole.value.userName

  if (type === 'accept') {
    order.status = 'processing'
    order.acceptedAt = ts
    order.assignee = actor
    order.inspector = formInspector.value
    order.timeline.push({ time: ts.slice(11), text: `${actor} 已接单，确认验收人员：${order.inspector}，工单进入「处理中」` })
    showToast(`已接单 ${order.id}，可在「处理中」本人处理或转单`)
    activeTab.value = 'processing'
  } else if (type === 'transfer') {
    if (!formTransferTo.value) {
      showToast('请选择转单目标人员', true)
      return
    }
    const prev = order.assignee
    order.assignee = formTransferTo.value
    order.transferLogs.push({ time: ts, from: prev, to: formTransferTo.value, by: actor, note: formTransferNote.value || '主体内部分工处理' })
    order.timeline.push({ time: ts.slice(11), text: `${actor} 将工单转交本主体人员 ${formTransferTo.value}（状态保持处理中）` })
    showToast(`已将 ${order.id} 转单给 ${formTransferTo.value}`)
  } else if (type === 'handle') {
    if (!formHandleResult.value.trim()) {
      showToast('请填写处理结果说明', true)
      return
    }
    order.handleResult = formHandleResult.value.trim()
    if (!order.submittedAt) order.submittedAt = ts
    let matNote = ''
    if (formMatCode.value && formMatQty.value > 0) {
      const m = AVAILABLE_MATERIALS.find((x) => x.code === formMatCode.value)
      if (m) {
        order.materials.push({ code: m.code, name: m.name, qty: Number(formMatQty.value), unit: m.unit })
        m.stock = Math.max(0, m.stock - Number(formMatQty.value))
        matNote = `，自动出库「${m.name} ×${formMatQty.value}${m.unit}」并扣减库存`
      }
    }
    order.status = 'inspecting'
    order.timeline.push({ time: ts.slice(11), text: `${actor} 提交处理结果${matNote}，进入「待验收」` })
    showToast(`已提交 ${order.id} 处理结果${matNote ? '并自动生成出库记录' : ''}`)
  } else if (type === 'inspect') {
    if (formInspectResult.value === 'pass') {
      order.status = 'closed'
      order.closedAt = ts
      const hzTip = order.hazardId ? `，关联隐患 ${order.hazardId} 同步变为「已处理」` : ''
      order.timeline.push({ time: ts.slice(11), text: `${actor} 验收通过，工单已关闭${hzTip}` })
      showToast(`验收通过，${order.id} 已关闭${hzTip}`)
    } else {
      if (!formRejectReason.value.trim()) {
        showToast('验收退回必须填写退回原因', true)
        return
      }
      order.status = 'processing'
      order.timeline.push({ time: ts.slice(11), text: `${actor} 验收退回（原因：${formRejectReason.value.trim()}），工单回到「处理中」` })
      showToast(`已退回 ${order.id}，原处理人将继续整改`)
    }
  }
  actionModal.value = null
}

// ==================== 问题上报弹窗（直建工单 + 自动路由主体） ====================
const reportOpen = ref(false)
const reportForm = ref({
  title: '',
  category: '医用气体系统',
  location: '',
  desc: ''
})

const matchedRoutePreview = computed(() =>
  CATEGORY_ROUTING.find((c) => c.category === reportForm.value.category) || CATEGORY_ROUTING[0]
)

function openReportModal() {
  reportForm.value = { title: '', category: '医用气体系统', location: '', desc: '' }
  reportOpen.value = true
}

function submitReport() {
  const f = reportForm.value
  if (!f.title.trim() || !f.location.trim() || !f.desc.trim()) {
    showToast('请完整填写工单标题、发生位置与问题描述', true)
    return
  }
  const route = matchedRoutePreview.value
  const ts = nowStr()
  const newId = 'WO-2026-' + String(1208 + workbenchOrders.length)
  workbenchOrders.unshift({
    id: newId,
    title: f.title.trim(),
    source: '小程序问题上报',
    category: f.category,
    project: '南京市浦口人民医院',
    location: f.location.trim(),
    desc: f.desc.trim(),
    hazardId: '',
    riskPoint: '',
    reporter: currentRole.value.userName,
    reporterType: '院方',
    subject: route.subject,
    subjectManager: route.manager,
    assignee: route.manager,
    inspector: currentRole.value.key === 'hospital-admin' ? currentRole.value.userName : '张明',
    status: 'pending',
    createdAt: ts,
    acceptedAt: '',
    submittedAt: '',
    closedAt: '',
    handleResult: '',
    materials: [],
    transferLogs: [],
    timeline: [
      { time: ts.slice(11), text: `${currentRole.value.userName} 提交问题上报，按分类自动匹配至 ${route.subject}（${route.manager}）待处理` }
    ]
  })
  reportOpen.value = false
  activeTab.value = 'initiated'
  showToast(`已创建工单 ${newId}，自动分配至 ${route.subject}（${route.manager}）`)
}
</script>

<template>
  <div class="wb-page">
    <!-- 1. 顶部个人欢迎与角色概览横幅 -->
    <header class="wb-hero">
      <div class="wb-user-box">
        <div class="wb-avatar">{{ currentRole.avatar }}</div>
        <div class="wb-user-meta">
          <div class="wb-greeting-row">
            <h1 class="wb-greeting">你好，{{ currentRole.userName }}</h1>
            <span class="wb-role-pill">{{ currentRole.label }}</span>
            <span class="wb-project-pill">南京市浦口人民医院</span>
          </div>
          <p class="wb-dept">{{ currentRole.dept }} · {{ currentRole.scope }}</p>
        </div>
      </div>

      <div class="wb-kpi-strip">
        <button
          v-for="k in personalKpis"
          :key="k.label"
          type="button"
          class="wb-kpi-card"
          @click="activeTab = k.tab"
        >
          <span class="wk-val" :style="{ color: k.color }">{{ k.value }}</span>
          <span class="wk-label">{{ k.label }}</span>
        </button>
      </div>
    </header>

    <!-- 2. 主体双栏：左（我的工单任务区） + 右（快捷工作台入口与通知） -->
    <div class="wb-body">
      <!-- 左侧：我的工单（V1.4 五类任务视角） -->
      <section class="wb-main-card">
        <div class="wb-tabs-bar">
          <div class="wb-tabs" role="tablist">
            <button
              v-for="t in tabDefs"
              :key="t.key"
              type="button"
              class="wb-tab"
              :class="{ active: activeTab === t.key }"
              @click="activeTab = t.key"
            >
              <span>{{ t.label }}</span>
              <span class="wb-tab-badge" :class="{ hot: t.count > 0 && t.key !== 'completed' }">{{ t.count }}</span>
            </button>
          </div>
          <div class="wb-filters">
            <select v-model="categoryFilter" class="wb-select" aria-label="按责任分类筛选">
              <option value="all">全部责任分类</option>
              <option v-for="c in CATEGORY_ROUTING" :key="c.category" :value="c.category">{{ c.category }}</option>
            </select>
            <input
              v-model="searchText"
              type="text"
              class="wb-search"
              placeholder="搜索编号 / 标题 / 位置…"
            />
          </div>
        </div>

        <div v-if="visibleOrders.length" class="wb-order-list">
          <article v-for="o in visibleOrders" :key="o.id" class="wb-order-card">
            <div class="wo-top">
              <span class="wo-id">{{ o.id }}</span>
              <span class="wo-source" :class="o.hazardId ? 'ai' : 'normal'">{{ o.source }}</span>
              <span class="wo-cat">{{ o.category }}</span>
              <span
                class="wo-status"
                :style="{
                  color: WO_STATUS_META[o.status].textColor || WO_STATUS_META[o.status].color,
                  background: WO_STATUS_META[o.status].bg
                }"
              >
                {{ WO_STATUS_META[o.status].label }}
              </span>
              <span class="wo-time">{{ o.createdAt }}</span>
            </div>

            <div class="wo-title-row">
              <h3 class="wo-title" @click="detailOrder = o">{{ o.title }}</h3>
            </div>

            <p class="wo-desc">{{ o.desc }}</p>

            <div v-if="o.riskPoint" class="wo-risk-strip">
              <span class="wrs-tag">关联风险点</span>
              <span class="wrs-text">{{ o.riskPoint }}（隐患 {{ o.hazardId }}）</span>
            </div>

            <div class="wo-footer">
              <div class="wo-meta-chips">
                <span>位置：<b>{{ o.location }}</b></span>
                <span>责任主体：<b>{{ o.subject }}</b></span>
                <span>当前处理人：<b>{{ o.assignee }}</b></span>
                <span>验收人：<b>{{ o.inspector }}</b></span>
              </div>
              <div class="wo-actions">
                <button type="button" class="btn-ghost" @click="detailOrder = o">详情</button>
                <button
                  v-if="o.status === 'pending' && currentRole.canAccept"
                  type="button"
                  class="btn-primary"
                  @click="openAction('accept', o)"
                >
                  接单
                </button>
                <button
                  v-if="o.status === 'processing' && currentRole.canTransfer"
                  type="button"
                  class="btn-outline"
                  @click="openAction('transfer', o)"
                >
                  转单
                </button>
                <button
                  v-if="o.status === 'processing' && currentRole.canHandle"
                  type="button"
                  class="btn-primary"
                  @click="openAction('handle', o)"
                >
                  提交处理结果
                </button>
                <button
                  v-if="o.status === 'inspecting' && currentRole.canInspect"
                  type="button"
                  class="btn-success"
                  @click="openAction('inspect', o)"
                >
                  验收审核
                </button>
              </div>
            </div>
          </article>
        </div>

        <div v-else class="wb-empty">
          <div class="wb-empty-icon">✓</div>
          <div class="wb-empty-title">当前分类下暂无待处理工单</div>
          <div class="wb-empty-sub">可切换上方任务页签，或通过右侧快捷入口发起上报</div>
        </div>
      </section>

      <!-- 右侧：快捷操作 + 本主体分工 + 消息提醒 -->
      <aside class="wb-side-col">
        <!-- 快捷入口 2×2 -->
        <div class="wb-side-card">
          <div class="wsc-head">
            <span class="wsc-title">快捷工作入口</span>
            <span class="wsc-sub">常用高频操作</span>
          </div>
          <div class="quick-grid">
            <button
              v-for="q in quickActions"
              :key="q.key"
              type="button"
              class="quick-tile"
              @click="q.action"
            >
              <span class="qt-icon" :style="{ background: q.color + '18' }">{{ q.icon }}</span>
              <div class="qt-title">{{ q.title }}</div>
              <div class="qt-desc">{{ q.desc }}</div>
            </button>
          </div>
        </div>

        <!-- 责任主体配置 / 个人职责卡 -->
        <div class="wb-side-card">
          <div class="wsc-head">
            <span class="wsc-title">我的职责与主体信息</span>
            <span class="wsc-sub">{{ currentRole.shortLabel }}</span>
          </div>
          <div class="duty-box">
            <div class="duty-row">
              <span class="dr-k">所属主体</span>
              <span class="dr-v">{{ currentRole.subjectName }}</span>
            </div>
            <div class="duty-row">
              <span class="dr-k">工作范围</span>
              <span class="dr-v">{{ currentRole.scope }}</span>
            </div>
            <div v-if="currentSubjectRoster.workers.length" class="duty-row">
              <span class="dr-k">本主体工程师</span>
              <span class="dr-v">{{ currentSubjectRoster.workers.join('、') }}</span>
            </div>
          </div>
        </div>

        <!-- 近期动态提醒 -->
        <div class="wb-side-card wb-grow">
          <div class="wsc-head">
            <span class="wsc-title">任务流转提醒</span>
            <span class="wsc-sub">最新 {{ WORKBENCH_NOTICES.length }} 条</span>
          </div>
          <div class="notice-list">
            <div v-for="n in WORKBENCH_NOTICES" :key="n.id" class="notice-item">
              <span class="ni-dot" :class="n.type"></span>
              <div class="ni-body">
                <div class="ni-top">
                  <span class="ni-title">{{ n.title }}</span>
                  <span class="ni-time">{{ n.time }}</span>
                </div>
                <div class="ni-desc">{{ n.desc }}</div>
              </div>
            </div>
          </div>
        </div>
      </aside>
    </div>

    <!-- ==================== 弹窗 1：工单流转详情 ==================== -->
    <div v-if="detailOrder" class="wb-modal-mask" @click.self="detailOrder = null">
      <div class="wb-modal">
        <div class="wm-head">
          <div>
            <h3>{{ detailOrder.id }} · 工单详情</h3>
            <p class="wm-sub">{{ detailOrder.category }} · {{ detailOrder.location }}</p>
          </div>
          <button type="button" class="wm-close" @click="detailOrder = null">×</button>
        </div>
        <div class="wm-body">
          <div class="wm-info-grid">
            <div><span>来源</span><b>{{ detailOrder.source }}</b></div>
            <div><span>责任主体</span><b>{{ detailOrder.subject }}</b></div>
            <div><span>当前处理人</span><b>{{ detailOrder.assignee }}</b></div>
            <div><span>验收人员</span><b>{{ detailOrder.inspector }}</b></div>
          </div>
          <div class="wm-section">
            <div class="wm-sec-title">问题描述</div>
            <p class="wm-text">{{ detailOrder.desc }}</p>
          </div>
          <div v-if="detailOrder.handleResult" class="wm-section">
            <div class="wm-sec-title">处理结果</div>
            <p class="wm-text">{{ detailOrder.handleResult }}</p>
          </div>
          <div v-if="detailOrder.materials.length" class="wm-section">
            <div class="wm-sec-title">关联物资自动出库</div>
            <div v-for="m in detailOrder.materials" :key="m.code + m.qty" class="wm-mat-row">
              <span>{{ m.name }}（{{ m.code }}）</span>
              <b>× {{ m.qty }} {{ m.unit }}</b>
            </div>
          </div>
          <div class="wm-section">
            <div class="wm-sec-title">全流程流转记录</div>
            <ul class="wm-timeline">
              <li v-for="(ev, idx) in detailOrder.timeline" :key="idx">
                <span class="tl-time">{{ ev.time }}</span>
                <span class="tl-text">{{ ev.text }}</span>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </div>

    <!-- ==================== 弹窗 2：接单 / 转单 / 提交处理 / 验收 ==================== -->
    <div v-if="actionModal" class="wb-modal-mask" @click.self="actionModal = null">
      <div class="wb-modal small">
        <div class="wm-head">
          <h3>
            {{
              actionModal.type === 'accept' ? '确认接单'
              : actionModal.type === 'transfer' ? '主体内部转单'
              : actionModal.type === 'handle' ? '提交处理结果与用料登记'
              : '工单验收审核'
            }}
          </h3>
          <button type="button" class="wm-close" @click="actionModal = null">×</button>
        </div>
        <div class="wm-body">
          <div class="wm-order-brief">{{ actionModal.order.id }} · {{ actionModal.order.title }}</div>

          <template v-if="actionModal.type === 'accept'">
            <label class="wm-field">
              <span>验收人员（按发起方自动带出，可调整）</span>
              <select v-model="formInspector">
                <option value="张明">张明（院方后勤处）</option>
                <option value="王芳">王芳（院方手术部）</option>
                <option value="林峰">林峰（总包项目部）</option>
              </select>
            </label>
          </template>

          <template v-else-if="actionModal.type === 'transfer'">
            <label class="wm-field">
              <span>转交至本主体适配处理人员</span>
              <select v-model="formTransferTo">
                <option v-for="w in transferCandidates(actionModal.order)" :key="w" :value="w">{{ w }}</option>
              </select>
            </label>
            <label class="wm-field">
              <span>转单说明</span>
              <textarea v-model="formTransferNote" rows="3" placeholder="填写现场处理注意事项或分工安排…"></textarea>
            </label>
          </template>

          <template v-else-if="actionModal.type === 'handle'">
            <label class="wm-field">
              <span>处理结果说明（必填）</span>
              <textarea v-model="formHandleResult" rows="3" placeholder="描述现场排查、维修/整改措施与复测结果…"></textarea>
            </label>
            <div class="wm-mat-picker">
              <label class="wm-field">
                <span>使用物资（选填，提交自动出库扣减库存）</span>
                <select v-model="formMatCode">
                  <option value="">本次不使用物资</option>
                  <option v-for="m in AVAILABLE_MATERIALS" :key="m.code" :value="m.code">
                    {{ m.name }}（余 {{ m.stock }}{{ m.unit }}）
                  </option>
                </select>
              </label>
              <label v-if="formMatCode" class="wm-field qty">
                <span>数量</span>
                <input v-model.number="formMatQty" type="number" min="1" max="50" />
              </label>
            </div>
          </template>

          <template v-else-if="actionModal.type === 'inspect'">
            <div class="wm-radio-row">
              <label class="wm-radio">
                <input v-model="formInspectResult" type="radio" value="pass" /> 验收通过（关闭工单并同步隐患已处理）
              </label>
              <label class="wm-radio">
                <input v-model="formInspectResult" type="radio" value="reject" /> 验收退回（返回原处理人继续整改）
              </label>
            </div>
            <label v-if="formInspectResult === 'reject'" class="wm-field">
              <span>退回原因（必填）</span>
              <textarea v-model="formRejectReason" rows="3" placeholder="请说明未通过项及整改要求…"></textarea>
            </label>
          </template>
        </div>
        <div class="wm-foot">
          <button type="button" class="btn-ghost" @click="actionModal = null">取消</button>
          <button type="button" class="btn-primary" @click="submitAction">确认提交</button>
        </div>
      </div>
    </div>

    <!-- ==================== 弹窗 3：快速问题上报（自动匹配责任主体） ==================== -->
    <div v-if="reportOpen" class="wb-modal-mask" @click.self="reportOpen = false">
      <div class="wb-modal small">
        <div class="wm-head">
          <h3>问题上报（直建统一工单）</h3>
          <button type="button" class="wm-close" @click="reportOpen = false">×</button>
        </div>
        <div class="wm-body">
          <label class="wm-field">
            <span>工单标题（必填）</span>
            <input v-model="reportForm.title" type="text" placeholder="例：门诊楼 2F 供氧终端接头漏气" />
          </label>
          <label class="wm-field">
            <span>工单责任分类（八大专业 + 其他）</span>
            <select v-model="reportForm.category">
              <option v-for="c in CATEGORY_ROUTING" :key="c.category" :value="c.category">{{ c.category }}</option>
            </select>
          </label>
          <div class="wm-route-preview">
            自动路由责任主体：<b>{{ matchedRoutePreview.subject }}</b>（管理人员：{{ matchedRoutePreview.manager }}）
          </div>
          <label class="wm-field">
            <span>发生位置（必填）</span>
            <input v-model="reportForm.location" type="text" placeholder="例：门诊楼 2F 东侧走廊" />
          </label>
          <label class="wm-field">
            <span>问题描述（必填）</span>
            <textarea v-model="reportForm.desc" rows="3" placeholder="请简述现场异常现象…"></textarea>
          </label>
        </div>
        <div class="wm-foot">
          <button type="button" class="btn-ghost" @click="reportOpen = false">取消</button>
          <button type="button" class="btn-primary" @click="submitReport">提交并自动路由</button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.wb-page {
  position: fixed;
  top: var(--topbar-h);
  left: var(--sidebar-w);
  right: 0;
  bottom: 0;
  padding: 14px 18px;
  display: flex;
  flex-direction: column;
  gap: 12px;
  overflow: hidden;
  background: linear-gradient(180deg, rgba(244, 248, 253, 0.92) 0%, rgba(235, 242, 250, 0.94) 100%);
  backdrop-filter: blur(18px);
}

/* ===== 顶部个人欢迎横幅 ===== */
.wb-hero {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 14px 18px;
  border-radius: 16px;
  background: linear-gradient(135deg, rgba(255, 255, 255, 0.92) 0%, rgba(232, 241, 252, 0.86) 100%);
  border: 1px solid rgba(33, 115, 216, 0.16);
  box-shadow: 0 4px 16px rgba(18, 42, 76, 0.06);
  flex-shrink: 0;
}
.wb-user-box {
  display: flex;
  align-items: center;
  gap: 14px;
  min-width: 0;
}
.wb-avatar {
  width: 46px;
  height: 46px;
  border-radius: 12px;
  background: linear-gradient(135deg, #2173D8, #4D8FE0);
  color: #fff;
  font-size: 18px;
  font-weight: 700;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  box-shadow: 0 4px 12px rgba(33, 115, 216, 0.28);
}
.wb-greeting-row {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}
.wb-greeting {
  font-size: 18px;
  font-weight: 700;
  color: var(--text);
  line-height: 1.2;
}
.wb-role-pill {
  font-size: 11px;
  font-weight: 600;
  color: var(--blue);
  background: var(--blue-light);
  padding: 2px 9px;
  border-radius: 999px;
}
.wb-project-pill {
  font-size: 11px;
  font-weight: 500;
  color: var(--text-sec);
  background: rgba(255, 255, 255, 0.78);
  border: 1px solid var(--border);
  padding: 2px 8px;
  border-radius: 999px;
}
.wb-dept {
  font-size: 12px;
  color: var(--text-sec);
  margin-top: 4px;
}

.wb-kpi-strip {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-shrink: 0;
}
.wb-kpi-card {
  min-width: 116px;
  padding: 9px 14px;
  border-radius: 12px;
  border: 1px solid rgba(0, 0, 0, 0.06);
  background: rgba(255, 255, 255, 0.85);
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  cursor: pointer;
  transition: all 160ms ease;
}
.wb-kpi-card:hover {
  transform: translateY(-1px);
  border-color: rgba(33, 115, 216, 0.3);
  background: #fff;
}
.wk-val {
  font-size: 22px;
  font-weight: 700;
  line-height: 1.1;
}
.wk-label {
  font-size: 11px;
  color: var(--text-sec);
  margin-top: 3px;
  white-space: nowrap;
}

/* ===== 主体双栏 ===== */
.wb-body {
  flex: 1;
  min-height: 0;
  display: grid;
  grid-template-columns: minmax(0, 1fr) 336px;
  gap: 12px;
}

.wb-main-card {
  min-width: 0;
  min-height: 0;
  display: flex;
  flex-direction: column;
  background: rgba(255, 255, 255, 0.86);
  border: 1px solid var(--border);
  border-radius: 16px;
  padding: 14px 16px;
  box-shadow: 0 2px 12px rgba(18, 42, 76, 0.05);
}

.wb-tabs-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding-bottom: 12px;
  border-bottom: 1px solid var(--border);
  flex-shrink: 0;
  flex-wrap: wrap;
}
.wb-tabs {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}
.wb-tab {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 32px;
  padding: 0 12px;
  border-radius: 8px;
  border: 1px solid transparent;
  background: rgba(0, 0, 0, 0.03);
  font-size: 12px;
  font-weight: 600;
  color: var(--text-sec);
  cursor: pointer;
  transition: all 150ms ease;
}
.wb-tab:hover {
  background: rgba(33, 115, 216, 0.08);
  color: var(--text);
}
.wb-tab.active {
  background: var(--blue);
  color: #fff;
}
.wb-tab-badge {
  font-size: 11px;
  padding: 0 6px;
  border-radius: 999px;
  background: rgba(0, 0, 0, 0.08);
}
.wb-tab.active .wb-tab-badge {
  background: rgba(255, 255, 255, 0.25);
  color: #fff;
}
.wb-tab-badge.hot {
  background: var(--red-bg);
  color: var(--red);
}

.wb-filters {
  display: flex;
  align-items: center;
  gap: 8px;
}
.wb-select,
.wb-search {
  height: 30px;
  padding: 0 10px;
  border-radius: 7px;
  border: 1px solid var(--border);
  background: #fff;
  font-size: 12px;
  color: var(--text);
  outline: none;
}
.wb-search {
  width: 185px;
}
.wb-select:focus,
.wb-search:focus {
  border-color: var(--blue);
}

/* 工单卡片列表 */
.wb-order-list {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding-top: 12px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.wb-order-card {
  padding: 13px 15px;
  border-radius: 12px;
  border: 1px solid rgba(0, 0, 0, 0.07);
  background: rgba(250, 252, 255, 0.9);
  transition: all 160ms ease;
}
.wb-order-card:hover {
  border-color: rgba(33, 115, 216, 0.28);
  background: #fff;
  box-shadow: 0 4px 12px rgba(18, 42, 76, 0.06);
}
.wo-top {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}
.wo-id {
  font-size: 12px;
  font-weight: 700;
  color: var(--blue);
}
.wo-source {
  font-size: 10px;
  font-weight: 600;
  padding: 2px 7px;
  border-radius: 4px;
}
.wo-source.ai { background: #F2EEFF; color: #7A5AF8; }
.wo-source.normal { background: var(--blue-light); color: var(--blue); }
.wo-cat {
  font-size: 11px;
  color: var(--text-sec);
  background: rgba(0, 0, 0, 0.04);
  padding: 2px 7px;
  border-radius: 4px;
}
.wo-status {
  font-size: 11px;
  font-weight: 600;
  padding: 2px 8px;
  border-radius: 999px;
}
.wo-time {
  margin-left: auto;
  font-size: 11px;
  color: var(--text-ter);
}

.wo-title {
  font-size: 14px;
  font-weight: 700;
  color: var(--text);
  margin-top: 8px;
  cursor: pointer;
}
.wo-title:hover {
  color: var(--blue);
}
.wo-desc {
  font-size: 12px;
  color: var(--text-sec);
  margin-top: 4px;
  line-height: 1.45;
}
.wo-risk-strip {
  margin-top: 8px;
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 5px 9px;
  border-radius: 7px;
  background: rgba(255, 149, 0, 0.08);
  font-size: 11px;
}
.wrs-tag {
  font-weight: 700;
  color: #8A4B00;
}
.wrs-text {
  color: var(--text-sec);
}

.wo-footer {
  margin-top: 10px;
  padding-top: 9px;
  border-top: 1px dashed rgba(0, 0, 0, 0.07);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
}
.wo-meta-chips {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
  font-size: 11px;
  color: var(--text-ter);
}
.wo-meta-chips b {
  color: var(--text);
  font-weight: 600;
}
.wo-actions {
  display: flex;
  align-items: center;
  gap: 6px;
}

.btn-primary,
.btn-outline,
.btn-success,
.btn-ghost {
  height: 28px;
  padding: 0 11px;
  border-radius: 7px;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  transition: all 150ms ease;
}
.btn-primary { border: none; background: var(--blue); color: #fff; }
.btn-primary:hover { filter: brightness(1.06); }
.btn-success { border: none; background: var(--green); color: #fff; }
.btn-success:hover { filter: brightness(1.06); }
.btn-outline { border: 1px solid rgba(33, 115, 216, 0.35); background: var(--blue-light); color: var(--blue); }
.btn-ghost { border: 1px solid var(--border); background: #fff; color: var(--text-sec); }
.btn-ghost:hover { color: var(--text); border-color: rgba(0, 0, 0, 0.18); }

.wb-empty {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  color: var(--text-ter);
  gap: 6px;
}
.wb-empty-icon {
  width: 44px;
  height: 44px;
  border-radius: 50%;
  background: var(--green-bg);
  color: var(--green);
  font-size: 20px;
  font-weight: 700;
  display: flex;
  align-items: center;
  justify-content: center;
}
.wb-empty-title { font-size: 14px; font-weight: 600; color: var(--text-sec); }
.wb-empty-sub { font-size: 12px; }

/* ===== 右侧辅助栏 ===== */
.wb-side-col {
  min-height: 0;
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.wb-side-card {
  background: rgba(255, 255, 255, 0.86);
  border: 1px solid var(--border);
  border-radius: 16px;
  padding: 13px 14px;
  box-shadow: 0 2px 12px rgba(18, 42, 76, 0.05);
  display: flex;
  flex-direction: column;
  min-height: 0;
}
.wb-grow { flex: 1; }
.wsc-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 10px;
}
.wsc-title {
  font-size: 13px;
  font-weight: 700;
  color: var(--text);
  display: flex;
  align-items: center;
  gap: 6px;
}
.wsc-title::before {
  content: '';
  width: 3px;
  height: 13px;
  border-radius: 2px;
  background: var(--blue);
}
.wsc-sub {
  font-size: 11px;
  color: var(--text-ter);
}

.quick-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
}
.quick-tile {
  padding: 10px;
  border-radius: 11px;
  border: 1px solid rgba(0, 0, 0, 0.06);
  background: rgba(246, 249, 254, 0.82);
  text-align: left;
  cursor: pointer;
  transition: all 160ms ease;
}
.quick-tile:hover {
  background: #fff;
  border-color: rgba(33, 115, 216, 0.3);
  transform: translateY(-1px);
}
.qt-icon {
  width: 32px;
  height: 32px;
  border-radius: 8px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 16px;
  margin-bottom: 6px;
}
.qt-title { font-size: 12px; font-weight: 700; color: var(--text); }
.qt-desc { font-size: 10px; color: var(--text-ter); margin-top: 2px; line-height: 1.35; }

.duty-box {
  display: flex;
  flex-direction: column;
  gap: 7px;
  font-size: 12px;
}
.duty-row {
  display: flex;
  justify-content: space-between;
  gap: 10px;
  padding: 6px 8px;
  border-radius: 8px;
  background: rgba(246, 249, 254, 0.8);
}
.dr-k { color: var(--text-ter); flex-shrink: 0; }
.dr-v { color: var(--text); font-weight: 600; text-align: right; }

.notice-list {
  flex: 1;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.notice-item {
  display: flex;
  gap: 8px;
  padding: 8px 9px;
  border-radius: 9px;
  background: rgba(246, 249, 254, 0.82);
}
.ni-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  margin-top: 5px;
  flex-shrink: 0;
}
.ni-dot.primary { background: var(--blue); }
.ni-dot.warning { background: var(--orange); }
.ni-dot.success { background: var(--green); }
.ni-body { flex: 1; min-width: 0; }
.ni-top { display: flex; justify-content: space-between; gap: 6px; }
.ni-title { font-size: 12px; font-weight: 600; color: var(--text); }
.ni-time { font-size: 10px; color: var(--text-ter); }
.ni-desc { font-size: 11px; color: var(--text-sec); margin-top: 2px; line-height: 1.4; }

/* ===== 弹窗 ===== */
.wb-modal-mask {
  position: fixed;
  inset: 0;
  z-index: 200;
  background: rgba(15, 28, 46, 0.36);
  backdrop-filter: blur(4px);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
}
.wb-modal {
  width: 560px;
  max-width: 96vw;
  max-height: 86vh;
  background: #fff;
  border-radius: 16px;
  box-shadow: 0 18px 48px rgba(15, 28, 46, 0.22);
  display: flex;
  flex-direction: column;
  overflow: hidden;
}
.wb-modal.small { width: 460px; }
.wm-head {
  padding: 14px 18px;
  border-bottom: 1px solid var(--border);
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.wm-head h3 { font-size: 15px; font-weight: 700; color: var(--text); }
.wm-sub { font-size: 11px; color: var(--text-ter); margin-top: 2px; }
.wm-close {
  border: none;
  background: transparent;
  font-size: 20px;
  color: var(--text-sec);
  cursor: pointer;
}
.wm-body {
  padding: 16px 18px;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.wm-info-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
  padding: 10px;
  border-radius: 10px;
  background: #F5F8FC;
  font-size: 12px;
}
.wm-info-grid span { color: var(--text-ter); margin-right: 6px; }
.wm-sec-title { font-size: 12px; font-weight: 700; color: var(--text); margin-bottom: 4px; }
.wm-text { font-size: 12px; color: var(--text-sec); line-height: 1.5; }
.wm-mat-row {
  display: flex;
  justify-content: space-between;
  padding: 6px 10px;
  border-radius: 7px;
  background: var(--blue-light);
  font-size: 12px;
  color: var(--blue);
}
.wm-timeline { list-style: none; display: flex; flex-direction: column; gap: 7px; }
.wm-timeline li { display: flex; gap: 10px; font-size: 12px; color: var(--text-sec); }
.tl-time { color: var(--text-ter); width: 72px; flex-shrink: 0; }
.wm-order-brief {
  padding: 8px 10px;
  border-radius: 8px;
  background: var(--blue-light);
  color: var(--blue);
  font-size: 12px;
  font-weight: 600;
}
.wm-field { display: flex; flex-direction: column; gap: 5px; font-size: 12px; color: var(--text-sec); }
.wm-field input,
.wm-field select,
.wm-field textarea {
  padding: 8px 10px;
  border-radius: 8px;
  border: 1px solid var(--border);
  font-size: 13px;
  color: var(--text);
  outline: none;
  font-family: inherit;
}
.wm-field input:focus,
.wm-field select:focus,
.wm-field textarea:focus { border-color: var(--blue); }
.wm-mat-picker { display: flex; gap: 8px; }
.wm-mat-picker > .wm-field { flex: 1; }
.wm-mat-picker > .wm-field.qty { flex: 0 0 84px; }
.wm-radio-row { display: flex; flex-direction: column; gap: 8px; font-size: 13px; color: var(--text); }
.wm-radio { display: flex; align-items: center; gap: 6px; cursor: pointer; }
.wm-route-preview {
  padding: 8px 10px;
  border-radius: 8px;
  background: var(--green-bg);
  color: var(--green);
  font-size: 12px;
}
.wm-foot {
  padding: 12px 18px;
  border-top: 1px solid var(--border);
  display: flex;
  justify-content: flex-end;
  gap: 8px;
}

@media (max-width: 1440px) {
  .wb-page { padding: 10px 14px; }
  .wb-hero { padding: 11px 14px; }
  .wb-kpi-card { min-width: 98px; padding: 7px 10px; }
  .wk-val { font-size: 19px; }
  .wb-body { grid-template-columns: minmax(0, 1fr) 304px; }
  .wb-search { width: 148px; }
}
</style>

import { createRouter, createWebHistory } from 'vue-router'
import { isAuthenticated, currentRole, getHomeRouteForRole } from '../composables/useAuth'

const routes = [
  {
    path: '/login',
    name: 'login',
    component: () => import('../views/LoginView.vue'),
    meta: { title: '登录', public: true }
  },
  // —— 总览与个人工作台 ——
  {
    path: '/',
    name: 'dashboard',
    component: () => import('../views/DashboardView.vue'),
    meta: { title: '安全总览', requiresDashboard: true }
  },
  {
    path: '/workbench',
    name: 'workbench',
    component: () => import('../views/WorkbenchView.vue'),
    meta: { title: '个人工作台' }
  },
  // —— 三重防线 · 隐患感知 ——
  {
    path: '/twin',
    name: 'twin',
    component: () => import('../views/TwinMonitorView.vue'),
    meta: { title: '数字孪生监测' }
  },
  {
    path: '/snapshot',
    name: 'snapshot',
    component: () => import('../views/SnapshotView.vue'),
    meta: { title: 'AI 随手拍' }
  },
  {
    path: '/expert',
    name: 'expert',
    component: () => import('../views/ExpertReportView.vue'),
    meta: { title: '医工委体检' }
  },
  // —— 闭环 · 汇聚与处置 ——
  {
    path: '/hazards',
    name: 'hazards',
    component: () => import('../views/HazardLedgerView.vue'),
    meta: { title: '隐患台账' }
  },
  {
    path: '/work-order',
    name: 'work-order',
    component: () => import('../views/WorkOrderView.vue'),
    meta: { title: '整改闭环' }
  },
  // —— 支撑 ——
  {
    path: '/knowledge',
    name: 'knowledge',
    component: () => import('../views/KnowledgeBaseView.vue'),
    meta: { title: '专家知识库' }
  },
  {
    path: '/ai-agent',
    name: 'ai-agent',
    component: () => import('../views/AiChatView.vue'),
    meta: { title: 'AI 智能体' }
  },
  // —— 其他 ——
  {
    path: '/settings',
    name: 'settings',
    component: () => import('../views/SettingsView.vue'),
    meta: { title: '系统设置' }
  },
  {
    path: '/model-preview',
    name: 'model-preview',
    component: () => import('../views/ModelPreviewView.vue'),
    meta: { title: '3D模型预览', public: true }
  }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

// 登录鉴权与角色分流：管理人员默认进入驾驶舱（/），普通人员与分包人员默认进入个人工作台（/workbench）
router.beforeEach((to) => {
  if (!to.meta.public && !isAuthenticated.value) return { name: 'login' }
  if (to.name === 'login' && isAuthenticated.value) return { path: getHomeRouteForRole() }
  if (to.meta.requiresDashboard && !currentRole.value.canViewDashboard) return { name: 'workbench' }
})

export default router

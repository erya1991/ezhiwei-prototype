import { ref, computed } from 'vue'

// 登录态与当前演示角色的本地存储键
const AUTH_KEY = 'ezw_auth'
const ROLE_KEY = 'ezw_role'
const REMEMBER_KEY = 'ezw_remember'

// 演示用有效账号（保留原有 admin/admin123，同时支持按角色快速登录体验分流）
const VALID_ACCOUNT = 'admin'
const VALID_PASSWORD = 'admin123'

export const ROLE_PROFILES = {
  'hospital-admin': {
    key: 'hospital-admin',
    label: '院方管理人员',
    shortLabel: '院方管理',
    userName: '张明',
    avatar: '张',
    dept: '南京市浦口人民医院 · 后勤保障处',
    subjectName: '院方后勤管理主体',
    scope: '全院项目总览 · 驾驶舱 · 验收复核',
    homeRoute: '/',
    canViewDashboard: true,
    canReport: true,
    canAccept: false,
    canTransfer: false,
    canHandle: false,
    canInspect: true
  },
  'staff-normal': {
    key: 'staff-normal',
    label: '院方普通人员',
    shortLabel: '普通人员',
    userName: '王芳',
    avatar: '王',
    dept: '南京市浦口人民医院 · 手术部',
    subjectName: '院方临床科室',
    scope: 'AI 隐患随手拍 · 问题上报 · 我的工单',
    homeRoute: '/workbench',
    canViewDashboard: false,
    canReport: true,
    canAccept: false,
    canTransfer: false,
    canHandle: false,
    canInspect: true
  },
  'sub-manager': {
    key: 'sub-manager',
    label: '分包主体管理员',
    shortLabel: '分包管理',
    userName: '陈建国',
    avatar: '陈',
    dept: '净源医疗水务运维 · 主体管理员',
    subjectName: '净源医疗水务运维',
    scope: '医疗纯水 / 污水处理 · 接单与主体内转单',
    homeRoute: '/workbench',
    canViewDashboard: false,
    canReport: false,
    canAccept: true,
    canTransfer: true,
    canHandle: true,
    canInspect: false
  },
  'sub-worker': {
    key: 'sub-worker',
    label: '分包处理人员',
    shortLabel: '分包处理',
    userName: '李强',
    avatar: '李',
    dept: '华康医用气体维保 · 运维工程师',
    subjectName: '华康医用气体维保',
    scope: '医用气体 / 高压氧舱 · 现场处理与用料登记',
    homeRoute: '/workbench',
    canViewDashboard: false,
    canReport: false,
    canAccept: false,
    canTransfer: false,
    canHandle: true,
    canInspect: false
  }
}

export const ROLE_LIST = Object.values(ROLE_PROFILES)

const savedRole = localStorage.getItem(ROLE_KEY)
export const currentRoleKey = ref(ROLE_PROFILES[savedRole] ? savedRole : 'hospital-admin')
export const currentRole = computed(() => ROLE_PROFILES[currentRoleKey.value] || ROLE_PROFILES['hospital-admin'])
export const isAuthenticated = ref(localStorage.getItem(AUTH_KEY) === '1')

export function setRole(roleKey) {
  if (!ROLE_PROFILES[roleKey]) return
  currentRoleKey.value = roleKey
  localStorage.setItem(ROLE_KEY, roleKey)
}

export function getHomeRouteForRole(roleKey = currentRoleKey.value) {
  return (ROLE_PROFILES[roleKey] || ROLE_PROFILES['hospital-admin']).homeRoute
}

export function login(account, password, roleKey) {
  if (account === VALID_ACCOUNT && password === VALID_PASSWORD) {
    isAuthenticated.value = true
    localStorage.setItem(AUTH_KEY, '1')
    if (roleKey && ROLE_PROFILES[roleKey]) {
      setRole(roleKey)
    }
    return { ok: true, homeRoute: getHomeRouteForRole() }
  }
  return { ok: false, error: '账号或密码错误，请重新输入' }
}

export function logout() {
  isAuthenticated.value = false
  localStorage.removeItem(AUTH_KEY)
}

export function saveRemember(account, password) {
  localStorage.setItem(REMEMBER_KEY, JSON.stringify({ account, password }))
}

export function loadRemember() {
  try {
    const raw = localStorage.getItem(REMEMBER_KEY)
    return raw ? JSON.parse(raw) : null
  } catch (e) {
    return null
  }
}

export function clearRemember() {
  localStorage.removeItem(REMEMBER_KEY)
}

export function useAuth() {
  return {
    isAuthenticated,
    currentRoleKey,
    currentRole,
    ROLE_LIST,
    setRole,
    getHomeRouteForRole,
    login,
    logout,
    saveRemember,
    loadRemember,
    clearRemember
  }
}

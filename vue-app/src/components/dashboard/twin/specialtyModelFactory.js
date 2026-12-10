import * as THREE from 'three'

/**
 * 统一释放 Three.js 对象树中的 Geometry / Material / Texture，防止切换专项时 WebGL 内存泄漏
 */
export function disposeObject3D(root) {
  if (!root) return
  root.traverse((obj) => {
    if (obj.geometry) {
      obj.geometry.dispose()
    }
    if (obj.material) {
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material]
      mats.forEach((m) => {
        if (!m) return
        for (const key of Object.keys(m)) {
          const val = m[key]
          if (val && typeof val === 'object' && val.isTexture) {
            val.dispose()
          }
        }
        m.dispose()
      })
    }
  })
}

/**
 * 构建统一风格的材质调色板（蓝白医疗工业风，柔和金属与磨砂质感）
 */
function createPalette() {
  return {
    enamelWhite: new THREE.MeshStandardMaterial({ color: 0xf4f7fb, roughness: 0.35, metalness: 0.12 }),
    coolGray: new THREE.MeshStandardMaterial({ color: 0xdbe3ee, roughness: 0.45, metalness: 0.25 }),
    steel: new THREE.MeshStandardMaterial({ color: 0x9aa8b8, roughness: 0.3, metalness: 0.72 }),
    darkSteel: new THREE.MeshStandardMaterial({ color: 0x4b5b6e, roughness: 0.42, metalness: 0.6 }),
    chassis: new THREE.MeshStandardMaterial({ color: 0x2e3b4e, roughness: 0.5, metalness: 0.45 }),
    primaryBlue: new THREE.MeshStandardMaterial({ color: 0x2173d8, roughness: 0.32, metalness: 0.22 }),
    cyanBlue: new THREE.MeshStandardMaterial({ color: 0x00a6c8, roughness: 0.3, metalness: 0.2 }),
    teal: new THREE.MeshStandardMaterial({ color: 0x00b8a9, roughness: 0.35, metalness: 0.2 }),
    purple: new THREE.MeshStandardMaterial({ color: 0x7a5af8, roughness: 0.35, metalness: 0.2 }),
    orange: new THREE.MeshStandardMaterial({ color: 0xff9500, roughness: 0.35, metalness: 0.2 }),
    green: new THREE.MeshStandardMaterial({ color: 0x107c10, roughness: 0.35, metalness: 0.2 }),
    red: new THREE.MeshStandardMaterial({ color: 0xd93025, roughness: 0.32, metalness: 0.22 }),
    yellowWarn: new THREE.MeshStandardMaterial({ color: 0xe6a700, roughness: 0.4, metalness: 0.15 }),
    concrete: new THREE.MeshStandardMaterial({ color: 0xc8d2de, roughness: 0.8, metalness: 0.05 }),
    glass: new THREE.MeshPhysicalMaterial({
      color: 0xd8eeff,
      transparent: true,
      opacity: 0.36,
      roughness: 0.08,
      metalness: 0.05,
      transmission: 0.25
    }),
    leadGlass: new THREE.MeshPhysicalMaterial({
      color: 0x89c4d8,
      transparent: true,
      opacity: 0.45,
      roughness: 0.12,
      metalness: 0.1
    }),
    water: new THREE.MeshPhysicalMaterial({
      color: 0x2e9be6,
      transparent: true,
      opacity: 0.62,
      roughness: 0.15,
      metalness: 0.05
    }),
    waterClean: new THREE.MeshPhysicalMaterial({
      color: 0x4cc4d8,
      transparent: true,
      opacity: 0.58,
      roughness: 0.12,
      metalness: 0.05
    }),
    glowBlue: new THREE.MeshStandardMaterial({
      color: 0x3b8ef3,
      emissive: 0x2173d8,
      emissiveIntensity: 0.85,
      roughness: 0.2
    }),
    glowGreen: new THREE.MeshStandardMaterial({
      color: 0x2ec24c,
      emissive: 0x107c10,
      emissiveIntensity: 0.9,
      roughness: 0.2
    }),
    glowOrange: new THREE.MeshStandardMaterial({
      color: 0xffaa2b,
      emissive: 0xff9500,
      emissiveIntensity: 0.9,
      roughness: 0.2
    }),
    glowRed: new THREE.MeshStandardMaterial({
      color: 0xff4d42,
      emissive: 0xd93025,
      emissiveIntensity: 0.95,
      roughness: 0.2
    })
  }
}

function addMesh(parent, geometry, material, pos = [0, 0, 0], rot = [0, 0, 0], shadow = true) {
  const mesh = new THREE.Mesh(geometry, material)
  mesh.position.set(pos[0], pos[1], pos[2])
  mesh.rotation.set(rot[0], rot[1], rot[2])
  mesh.castShadow = shadow
  mesh.receiveShadow = shadow
  parent.add(mesh)
  return mesh
}

function addPipePath(parent, points, radius, material) {
  const vecs = points.map((p) => new THREE.Vector3(p[0], p[1], p[2]))
  const curve = new THREE.CatmullRomCurve3(vecs, false, 'catmullrom', 0.12)
  const geo = new THREE.TubeGeometry(curve, Math.max(16, points.length * 10), radius, 12, false)
  return addMesh(parent, geo, material)
}

function addBasePlate(parent, w, d, pal) {
  const plate = addMesh(parent, new THREE.BoxGeometry(w, 0.14, d), pal.coolGray, [0, 0.07, 0])
  addMesh(parent, new THREE.BoxGeometry(w + 0.08, 0.05, d + 0.08), pal.chassis, [0, 0.025, 0])
  return plate
}

// ============================================================================
// 1. 医用气体系统：液氧储罐 + 空温汽化器 + 气体汇流排 + 负压吸引撬块 + 管网
// ============================================================================
function buildMedicalGas(pal) {
  const root = new THREE.Group()
  const animators = []
  addBasePlate(root, 9.2, 4.4, pal)

  // 1) 立式低温液氧储罐（左侧）
  const tankGroup = new THREE.Group()
  tankGroup.position.set(-3.0, 0.14, -0.1)
  addMesh(tankGroup, new THREE.CylinderGeometry(0.95, 0.95, 2.7, 32), pal.enamelWhite, [0, 1.85, 0])
  addMesh(tankGroup, new THREE.SphereGeometry(0.95, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), pal.enamelWhite, [0, 3.2, 0])
  addMesh(tankGroup, new THREE.SphereGeometry(0.95, 32, 16, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), pal.coolGray, [0, 0.5, 0])
  // 蓝色医用氧色环
  addMesh(tankGroup, new THREE.CylinderGeometry(0.97, 0.97, 0.22, 32), pal.primaryBlue, [0, 2.5, 0])
  addMesh(tankGroup, new THREE.CylinderGeometry(0.97, 0.97, 0.1, 32), pal.cyanBlue, [0, 2.25, 0])
  // 支撑腿（4根）
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 + Math.PI / 4
    addMesh(tankGroup, new THREE.CylinderGeometry(0.08, 0.1, 0.75, 12), pal.darkSteel, [Math.cos(a) * 0.72, 0.38, Math.sin(a) * 0.72])
  }
  // 液位表与安全阀
  addMesh(tankGroup, new THREE.CylinderGeometry(0.05, 0.05, 1.5, 10), pal.steel, [0.98, 1.8, 0.22])
  addMesh(tankGroup, new THREE.BoxGeometry(0.24, 0.3, 0.12), pal.chassis, [1.02, 1.5, 0.35])
  addMesh(tankGroup, new THREE.BoxGeometry(0.16, 0.18, 0.04), pal.glowBlue, [1.02, 1.52, 0.42], [0, 0, 0], false)
  addMesh(tankGroup, new THREE.CylinderGeometry(0.06, 0.06, 0.35, 12), pal.steel, [0, 4.25, 0])
  root.add(tankGroup)

  // 2) 翅片式空温汽化器组（中左）
  const vapGroup = new THREE.Group()
  vapGroup.position.set(-0.55, 0.14, -0.25)
  addMesh(vapGroup, new THREE.BoxGeometry(1.7, 0.12, 1.5), pal.darkSteel, [0, 0.06, 0])
  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < 4; col++) {
      const x = -0.6 + col * 0.4
      const z = -0.35 + row * 0.7
      addMesh(vapGroup, new THREE.CylinderGeometry(0.07, 0.07, 2.8, 12), pal.steel, [x, 1.5, z])
      // 十字散热翅片
      addMesh(vapGroup, new THREE.BoxGeometry(0.26, 2.55, 0.025), pal.coolGray, [x, 1.5, z])
      addMesh(vapGroup, new THREE.BoxGeometry(0.025, 2.55, 0.26), pal.coolGray, [x, 1.5, z])
    }
  }
  addMesh(vapGroup, new THREE.BoxGeometry(1.7, 0.08, 1.5), pal.steel, [0, 2.95, 0])
  root.add(vapGroup)

  // 3) 气体汇流排与调压柜（中右）
  const maniGroup = new THREE.Group()
  maniGroup.position.set(1.6, 0.14, -0.45)
  addMesh(maniGroup, new THREE.BoxGeometry(1.8, 1.9, 0.16), pal.coolGray, [0, 0.95, -0.45])
  for (let i = 0; i < 6; i++) {
    const x = -0.72 + i * 0.29
    addMesh(maniGroup, new THREE.CylinderGeometry(0.11, 0.11, 1.35, 16), pal.primaryBlue, [x, 0.7, 0])
    addMesh(maniGroup, new THREE.SphereGeometry(0.11, 14, 10), pal.primaryBlue, [x, 1.38, 0])
    addMesh(maniGroup, new THREE.CylinderGeometry(0.03, 0.03, 0.25, 8), pal.steel, [x, 1.55, 0])
  }
  // 汇流总管与调压表箱
  addMesh(maniGroup, new THREE.CylinderGeometry(0.045, 0.045, 1.75, 12), pal.steel, [0, 1.72, -0.15], [0, 0, Math.PI / 2])
  addMesh(maniGroup, new THREE.BoxGeometry(0.55, 0.65, 0.28), pal.enamelWhite, [0, 1.32, 0.28])
  addMesh(maniGroup, new THREE.BoxGeometry(0.4, 0.22, 0.04), pal.glowBlue, [0, 1.44, 0.42], [0, 0, 0], false)
  root.add(maniGroup)

  // 4) 负压吸引与压缩空气双泵撬块（右侧）
  const vacGroup = new THREE.Group()
  vacGroup.position.set(3.25, 0.14, 0.45)
  addMesh(vacGroup, new THREE.BoxGeometry(1.85, 0.16, 1.9), pal.chassis, [0, 0.08, 0])
  // 卧式真空缓冲罐
  addMesh(vacGroup, new THREE.CylinderGeometry(0.36, 0.36, 1.35, 20), pal.yellowWarn, [-0.1, 0.62, -0.42], [0, 0, Math.PI / 2])
  // 双联真空泵与电机
  for (let i = 0; i < 2; i++) {
    const x = -0.45 + i * 0.9
    addMesh(vacGroup, new THREE.CylinderGeometry(0.2, 0.2, 0.55, 16), pal.darkSteel, [x, 0.42, 0.42], [Math.PI / 2, 0, 0])
    addMesh(vacGroup, new THREE.CylinderGeometry(0.14, 0.14, 0.26, 16), pal.steel, [x, 0.42, 0.78], [Math.PI / 2, 0, 0])
  }
  // 控制电箱 + 告警状态灯
  addMesh(vacGroup, new THREE.BoxGeometry(0.46, 1.15, 0.38), pal.enamelWhite, [0.68, 0.75, -0.35])
  const beacon = addMesh(vacGroup, new THREE.SphereGeometry(0.08, 12, 12), pal.glowRed, [0.68, 1.4, -0.35], [0, 0, 0], false)
  animators.push((t) => {
    beacon.scale.setScalar(0.9 + Math.sin(t * 5) * 0.22)
  })
  root.add(vacGroup)

  // 5) 医用气体互联管网（蓝=氧气，黄=负压）
  addPipePath(root, [[-2.05, 0.7, -0.1], [-1.5, 0.7, -0.1], [-1.3, 0.55, -0.25]], 0.06, pal.cyanBlue)
  addPipePath(root, [[0.3, 2.75, -0.25], [0.85, 2.75, -0.25], [0.85, 1.88, -0.58], [1.6, 1.88, -0.58]], 0.055, pal.primaryBlue)
  addPipePath(root, [[1.6, 1.88, -0.58], [2.45, 1.88, -0.58], [2.45, 2.4, 0.1], [3.9, 2.4, 0.1]], 0.05, pal.primaryBlue)
  addPipePath(root, [[2.8, 0.9, 0.45], [2.8, 1.95, 0.45], [3.9, 1.95, 0.45]], 0.055, pal.yellowWarn)

  return { group: root, update: (t) => animators.forEach((fn) => fn(t)) }
}

// ============================================================================
// 2. 净化工程：洁净空调机组(AHU) + 初中高效过滤段 + 风机 + 送回风管道与风口
// ============================================================================
function buildPurification(pal) {
  const root = new THREE.Group()
  const animators = []
  addBasePlate(root, 9.0, 4.4, pal)

  // AHU 主体箱体（4段模块化：新风过滤段、表冷段、风机段、均流出口段）
  const sections = [
    { x: -3.0, w: 1.5, accent: pal.teal, label: 'filter' },
    { x: -1.45, w: 1.5, accent: pal.cyanBlue, label: 'coil' },
    { x: 0.15, w: 1.6, accent: pal.primaryBlue, label: 'fan' },
    { x: 1.7, w: 1.4, accent: pal.coolGray, label: 'plenum' }
  ]
  sections.forEach((sec) => {
    addMesh(root, new THREE.BoxGeometry(sec.w, 1.95, 1.85), pal.enamelWhite, [sec.x, 1.12, 0])
    addMesh(root, new THREE.BoxGeometry(sec.w + 0.03, 0.12, 1.88), sec.accent, [sec.x, 2.08, 0])
    // 检修门框与玻璃视窗
    addMesh(root, new THREE.BoxGeometry(sec.w * 0.65, 1.25, 0.05), pal.coolGray, [sec.x, 1.12, 0.94])
    addMesh(root, new THREE.BoxGeometry(sec.w * 0.42, 0.52, 0.06), pal.glass, [sec.x, 1.32, 0.95], [0, 0, 0], false)
  })

  // 过滤段内部折叠滤网（透过玻璃可见）
  for (let i = 0; i < 6; i++) {
    addMesh(root, new THREE.BoxGeometry(0.06, 1.4, 1.4), pal.orange, [-3.35 + i * 0.14, 1.1, 0], [0, 0, 0.12])
  }

  // 风机段离心叶轮（旋转动画）
  const fanWheel = new THREE.Group()
  fanWheel.position.set(0.15, 1.18, 0.6)
  addMesh(fanWheel, new THREE.CylinderGeometry(0.42, 0.42, 0.14, 24), pal.primaryBlue, [0, 0, 0], [Math.PI / 2, 0, 0])
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3
    addMesh(fanWheel, new THREE.BoxGeometry(0.08, 0.36, 0.16), pal.enamelWhite, [Math.cos(a) * 0.2, Math.sin(a) * 0.2, 0], [0, 0, a])
  }
  root.add(fanWheel)
  animators.push((t) => {
    fanWheel.rotation.z = -t * 3.8
  })

  // 表冷冷冻水进出管
  addPipePath(root, [[-1.6, 0.5, -0.92], [-1.6, 0.5, -1.6], [-2.5, 0.5, -1.6]], 0.055, pal.primaryBlue)
  addPipePath(root, [[-1.2, 1.5, -0.92], [-1.2, 1.5, -1.6], [-2.5, 1.5, -1.6]], 0.055, pal.cyanBlue)

  // 右侧洁净送风风管 + 手术室层流静压送风天花
  addMesh(root, new THREE.BoxGeometry(1.5, 0.55, 0.72), pal.steel, [3.05, 1.75, -0.25])
  addMesh(root, new THREE.BoxGeometry(0.7, 1.35, 0.72), pal.steel, [3.45, 2.35, -0.25])
  // 层流天花送风静压箱
  addMesh(root, new THREE.BoxGeometry(2.1, 0.32, 1.8), pal.enamelWhite, [3.2, 3.05, -0.1])
  addMesh(root, new THREE.BoxGeometry(1.9, 0.06, 1.6), pal.glowBlue, [3.2, 2.88, -0.1], [0, 0, 0], false)
  // 下侧回风风管与回风百叶
  addMesh(root, new THREE.BoxGeometry(1.5, 0.42, 0.55), pal.coolGray, [3.05, 0.65, 0.58])
  addMesh(root, new THREE.BoxGeometry(0.75, 0.62, 0.14), pal.darkSteel, [3.75, 0.65, 0.85])
  // 压差表与告警灯
  addMesh(root, new THREE.BoxGeometry(0.28, 0.36, 0.14), pal.chassis, [2.35, 2.55, 0.75])
  const dpLed = addMesh(root, new THREE.SphereGeometry(0.065, 12, 12), pal.glowRed, [2.35, 2.8, 0.75], [0, 0, 0], false)
  animators.push((t) => {
    dpLed.scale.setScalar(0.88 + Math.sin(t * 5.2) * 0.25)
  })

  return { group: root, update: (t) => animators.forEach((fn) => fn(t)) }
}

// ============================================================================
// 3. 射线防护工程：CT/放疗机架 + 治疗床 + 铅屏蔽室剖面 + 电动防护门 + 控制室
// ============================================================================
function buildRadiation(pal) {
  const root = new THREE.Group()
  const animators = []
  addBasePlate(root, 8.8, 5.0, pal)

  // 防护室重晶石屏蔽后墙 & 侧墙（L型剖切便于观察内部）
  addMesh(root, new THREE.BoxGeometry(5.8, 2.9, 0.32), pal.concrete, [-0.6, 1.59, -1.85])
  addMesh(root, new THREE.BoxGeometry(5.8, 0.18, 0.34), pal.purple, [-0.6, 2.95, -1.85])
  addMesh(root, new THREE.BoxGeometry(0.32, 2.9, 3.8), pal.concrete, [-3.35, 1.59, -0.08])

  // 电动铅屏蔽推拉门（左前侧）
  addMesh(root, new THREE.BoxGeometry(1.45, 2.4, 0.18), pal.steel, [-2.3, 1.34, 1.75])
  addMesh(root, new THREE.BoxGeometry(1.48, 0.16, 0.2), pal.yellowWarn, [-2.3, 1.35, 1.75])
  addMesh(root, new THREE.BoxGeometry(2.4, 0.16, 0.22), pal.darkSteel, [-2.0, 2.62, 1.75])
  // 射线工作警示灯
  const warnBeacon = addMesh(root, new THREE.CylinderGeometry(0.11, 0.11, 0.18, 16), pal.glowOrange, [-2.3, 2.82, 1.75], [0, 0, 0], false)
  animators.push((t) => {
    warnBeacon.material.emissiveIntensity = 0.65 + Math.sin(t * 4) * 0.35
  })

  // 中央 CT / 放疗环形机架
  const gantry = new THREE.Group()
  gantry.position.set(-0.35, 1.48, -0.25)
  addMesh(gantry, new THREE.TorusGeometry(0.95, 0.34, 20, 40), pal.enamelWhite, [0, 0, 0])
  addMesh(gantry, new THREE.TorusGeometry(0.95, 0.08, 12, 40), pal.purple, [0, 0, 0.32])
  addMesh(gantry, new THREE.BoxGeometry(1.7, 0.55, 0.8), pal.coolGray, [0, -1.08, 0])
  // 内部扫描光环（缓慢脉动）
  const scanRing = addMesh(gantry, new THREE.TorusGeometry(0.64, 0.035, 12, 36), pal.glowBlue, [0, 0, 0], [0, 0, 0], false)
  animators.push((t) => {
    scanRing.rotation.z = t * 1.4
  })
  root.add(gantry)

  // 扫描/治疗床
  addMesh(root, new THREE.BoxGeometry(0.75, 0.62, 0.95), pal.coolGray, [-0.35, 0.45, 0.95])
  addMesh(root, new THREE.BoxGeometry(0.68, 0.1, 2.35), pal.enamelWhite, [-0.35, 0.85, 0.65])
  addMesh(root, new THREE.BoxGeometry(0.56, 0.06, 2.1), pal.primaryBlue, [-0.35, 0.92, 0.65])

  // 右侧屏蔽隔断 + 铅玻璃观察窗 + 控制操作室
  addMesh(root, new THREE.BoxGeometry(0.24, 2.8, 3.6), pal.concrete, [1.85, 1.54, -0.05])
  addMesh(root, new THREE.BoxGeometry(0.28, 1.05, 1.65), pal.leadGlass, [1.85, 1.72, 0.1], [0, 0, 0], false)
  // 控制操作台与双屏工作站
  addMesh(root, new THREE.BoxGeometry(1.15, 0.78, 1.8), pal.enamelWhite, [3.05, 0.53, 0.25])
  addMesh(root, new THREE.BoxGeometry(0.08, 0.48, 0.7), pal.chassis, [2.8, 1.18, -0.15])
  addMesh(root, new THREE.BoxGeometry(0.09, 0.4, 0.62), pal.glowBlue, [2.78, 1.18, -0.15], [0, 0, 0], false)
  addMesh(root, new THREE.BoxGeometry(0.08, 0.48, 0.7), pal.chassis, [2.8, 1.18, 0.65])
  addMesh(root, new THREE.BoxGeometry(0.09, 0.4, 0.62), pal.glowBlue, [2.78, 1.18, 0.65], [0, 0, 0], false)

  return { group: root, update: (t) => animators.forEach((fn) => fn(t)) }
}

// ============================================================================
// 4. 物流传输系统：气动透明管网 + 换向器 + 鼓风机 + 3#收发站点 + 轨道小车
// ============================================================================
function buildLogistics(pal) {
  const root = new THREE.Group()
  const animators = []
  addBasePlate(root, 9.2, 4.6, pal)

  // 1) 左侧气动动力鼓风机组
  addMesh(root, new THREE.BoxGeometry(1.4, 1.15, 1.3), pal.enamelWhite, [-3.3, 0.72, -0.2])
  addMesh(root, new THREE.CylinderGeometry(0.38, 0.38, 0.65, 20), pal.darkSteel, [-3.3, 1.55, -0.2], [0, 0, Math.PI / 2])
  addMesh(root, new THREE.BoxGeometry(0.5, 0.9, 0.5), pal.primaryBlue, [-3.3, 0.6, 0.8])

  // 2) 中央四路高速换向器（高架支架上）
  addMesh(root, new THREE.BoxGeometry(0.14, 2.3, 0.14), pal.steel, [-0.55, 1.29, -0.6])
  addMesh(root, new THREE.BoxGeometry(0.14, 2.3, 0.14), pal.steel, [0.55, 1.29, -0.6])
  addMesh(root, new THREE.BoxGeometry(1.5, 0.75, 0.85), pal.enamelWhite, [0, 2.55, -0.55])
  addMesh(root, new THREE.BoxGeometry(1.54, 0.14, 0.88), pal.orange, [0, 2.9, -0.55])

  // 3) 透明气动传输管道网络
  const tubeCurve1 = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-3.0, 1.65, -0.2),
    new THREE.Vector3(-2.1, 2.55, -0.4),
    new THREE.Vector3(0, 2.55, -0.55),
    new THREE.Vector3(1.8, 2.55, -0.4),
    new THREE.Vector3(2.85, 1.9, -0.2)
  ])
  addMesh(root, new THREE.TubeGeometry(tubeCurve1, 48, 0.12, 16, false), pal.glass, [0, 0, 0], [0, 0, 0], false)
  // 管箍环
  for (let i = 1; i <= 5; i++) {
    const pt = tubeCurve1.getPoint(i / 6)
    addMesh(root, new THREE.SphereGeometry(0.145, 12, 12), pal.steel, [pt.x, pt.y, pt.z])
  }

  // 沿气动管网运动的发光传输瓶
  const capsule = addMesh(root, new THREE.CapsuleGeometry(0.085, 0.28, 8, 16), pal.glowBlue, [0, 2.55, -0.55], [0, 0, Math.PI / 2], false)
  animators.push((t) => {
    const u = (t * 0.22) % 1
    const pos = tubeCurve1.getPointAt(u)
    const tan = tubeCurve1.getTangentAt(u)
    capsule.position.copy(pos)
    capsule.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), tan.normalize())
  })

  // 4) 右侧 3# 气动收发站点机柜（带告警指示）
  addMesh(root, new THREE.BoxGeometry(1.25, 2.1, 1.15), pal.enamelWhite, [2.95, 1.19, -0.15])
  addMesh(root, new THREE.BoxGeometry(1.28, 0.16, 1.18), pal.primaryBlue, [2.95, 2.22, -0.15])
  addMesh(root, new THREE.BoxGeometry(0.62, 0.42, 0.05), pal.glowBlue, [2.95, 1.62, 0.44], [0, 0, 0], false)
  addMesh(root, new THREE.BoxGeometry(0.68, 0.56, 0.35), pal.chassis, [2.95, 0.85, 0.45])
  const stAlarm = addMesh(root, new THREE.SphereGeometry(0.09, 12, 12), pal.glowRed, [3.35, 2.38, 0.2], [0, 0, 0], false)
  animators.push((t) => {
    stAlarm.scale.setScalar(0.85 + Math.sin(t * 5.5) * 0.25)
  })

  // 5) 前景轨道物流小车轨道与移动小车
  addMesh(root, new THREE.BoxGeometry(7.2, 0.08, 0.48), pal.darkSteel, [0, 0.22, 1.25])
  addMesh(root, new THREE.BoxGeometry(7.2, 0.04, 0.12), pal.steel, [0, 0.28, 1.12])
  addMesh(root, new THREE.BoxGeometry(7.2, 0.04, 0.12), pal.steel, [0, 0.28, 1.38])
  const trolley = new THREE.Group()
  trolley.position.set(0, 0.52, 1.25)
  addMesh(trolley, new THREE.BoxGeometry(0.95, 0.46, 0.58), pal.enamelWhite, [0, 0.12, 0])
  addMesh(trolley, new THREE.BoxGeometry(0.98, 0.12, 0.6), pal.orange, [0, 0.36, 0])
  addMesh(trolley, new THREE.BoxGeometry(0.24, 0.14, 0.62), pal.glowGreen, [0, 0.14, 0], [0, 0, 0], false)
  root.add(trolley)
  animators.push((t) => {
    trolley.position.x = Math.sin(t * 0.65) * 2.6
  })

  return { group: root, update: (t) => animators.forEach((fn) => fn(t)) }
}

// ============================================================================
// 5. 污水处理工程：调节池 + 曝气池 + 圆形二沉池(旋转刮泥桥) + 加药消毒撬块
// ============================================================================
function buildSewage(pal) {
  const root = new THREE.Group()
  const animators = []
  addBasePlate(root, 9.4, 4.6, pal)

  // 辅助：创建敞口水池
  function makeBasin(x, z, w, h, d, waterMat) {
    const g = new THREE.Group()
    g.position.set(x, 0.14, z)
    const wall = 0.12
    addMesh(g, new THREE.BoxGeometry(w, h, wall), pal.concrete, [0, h / 2, d / 2 - wall / 2])
    addMesh(g, new THREE.BoxGeometry(w, h, wall), pal.concrete, [0, h / 2, -d / 2 + wall / 2])
    addMesh(g, new THREE.BoxGeometry(wall, h, d), pal.concrete, [-w / 2 + wall / 2, h / 2, 0])
    addMesh(g, new THREE.BoxGeometry(wall, h, d), pal.concrete, [w / 2 - wall / 2, h / 2, 0])
    addMesh(g, new THREE.BoxGeometry(w - wall * 2, h * 0.72, d - wall * 2), waterMat, [0, h * 0.38, 0], [0, 0, 0], false)
    root.add(g)
    return g
  }

  // 1) 调节池（左）
  makeBasin(-3.2, 0, 1.9, 1.35, 2.6, pal.water)
  addMesh(root, new THREE.BoxGeometry(1.9, 0.08, 0.45), pal.steel, [-3.2, 1.54, -0.8])

  // 2) 曝气生物池（中左）+ 曝气气泡动画
  makeBasin(-0.95, 0, 2.2, 1.35, 2.6, pal.water)
  const bubbles = []
  for (let i = 0; i < 8; i++) {
    const bx = -1.6 + (i % 4) * 0.42
    const bz = -0.45 + Math.floor(i / 4) * 0.9
    const b = addMesh(root, new THREE.SphereGeometry(0.075, 10, 10), pal.enamelWhite, [bx, 0.8, bz], [0, 0, 0], false)
    bubbles.push({ mesh: b, phase: i * 0.75 })
  }
  animators.push((t) => {
    bubbles.forEach(({ mesh, phase }) => {
      const y = 0.55 + ((t * 0.65 + phase) % 1) * 0.65
      mesh.position.y = y
      mesh.scale.setScalar(0.6 + ((y - 0.55) / 0.65) * 0.6)
    })
  })

  // 3) 辐流式圆形二沉池（中右）+ 旋转刮泥桥
  const clarifier = new THREE.Group()
  clarifier.position.set(1.65, 0.14, 0)
  addMesh(clarifier, new THREE.CylinderGeometry(1.28, 1.32, 1.25, 32, 1, true), pal.concrete, [0, 0.625, 0])
  addMesh(clarifier, new THREE.CylinderGeometry(1.2, 1.2, 0.95, 32), pal.waterClean, [0, 0.48, 0], [0, 0, 0], false)
  addMesh(clarifier, new THREE.CylinderGeometry(0.24, 0.24, 1.3, 16), pal.steel, [0, 0.68, 0])
  const bridge = new THREE.Group()
  bridge.position.set(0, 1.32, 0)
  addMesh(bridge, new THREE.BoxGeometry(2.45, 0.1, 0.28), pal.green, [0, 0, 0])
  addMesh(bridge, new THREE.BoxGeometry(0.32, 0.34, 0.32), pal.primaryBlue, [0, 0.2, 0])
  clarifier.add(bridge)
  animators.push((t) => {
    bridge.rotation.y = t * 0.45
  })
  root.add(clarifier)

  // 4) 次氯酸钠加药消毒撬块（右侧）
  const dosing = new THREE.Group()
  dosing.position.set(3.65, 0.14, 0.35)
  addMesh(dosing, new THREE.BoxGeometry(1.4, 0.16, 2.2), pal.chassis, [0, 0.08, 0])
  addMesh(dosing, new THREE.CylinderGeometry(0.38, 0.38, 1.3, 20), pal.enamelWhite, [-0.15, 0.8, -0.5])
  addMesh(dosing, new THREE.CylinderGeometry(0.39, 0.39, 0.18, 20), pal.green, [-0.15, 1.08, -0.5])
  addMesh(dosing, new THREE.CylinderGeometry(0.22, 0.22, 0.55, 16), pal.primaryBlue, [0.1, 0.44, 0.45])
  addMesh(dosing, new THREE.BoxGeometry(0.45, 1.05, 0.36), pal.enamelWhite, [0.42, 0.68, -0.55])
  addMesh(dosing, new THREE.BoxGeometry(0.28, 0.18, 0.04), pal.glowGreen, [0.42, 0.86, -0.36], [0, 0, 0], false)
  root.add(dosing)

  // 池间工艺连接管道
  addPipePath(root, [[-2.25, 1.25, -0.4], [-1.95, 1.25, -0.4]], 0.065, pal.steel)
  addPipePath(root, [[0.15, 1.25, -0.4], [0.55, 1.25, -0.4]], 0.065, pal.steel)
  addPipePath(root, [[2.85, 0.95, 0.2], [3.2, 0.95, 0.2], [3.5, 0.65, 0.45]], 0.055, pal.green)

  return { group: root, update: (t) => animators.forEach((fn) => fn(t)) }
}

// ============================================================================
// 6. 智能化 / 呼叫对讲系统：护士站主机 + 走廊双面屏 + 病床呼叫终端 + POE 机柜
// ============================================================================
function buildCallIntercom(pal) {
  const root = new THREE.Group()
  const animators = []
  addBasePlate(root, 9.2, 4.8, pal)

  // 1) 左后方弱电 POE 汇聚机柜
  addMesh(root, new THREE.BoxGeometry(0.95, 2.2, 0.9), pal.chassis, [-3.5, 1.24, -1.1])
  addMesh(root, new THREE.BoxGeometry(0.84, 1.95, 0.06), pal.glass, [-3.5, 1.24, -0.63], [0, 0, 0], false)
  for (let i = 0; i < 4; i++) {
    addMesh(root, new THREE.BoxGeometry(0.72, 0.14, 0.6), pal.darkSteel, [-3.5, 0.65 + i * 0.36, -1.05])
    addMesh(root, new THREE.BoxGeometry(0.18, 0.04, 0.05), pal.glowGreen, [-3.7, 0.65 + i * 0.36, -0.72], [0, 0, 0], false)
  }

  // 2) 左侧弧形智慧护士站主机台
  const nurseDesk = new THREE.Group()
  nurseDesk.position.set(-1.7, 0.14, 0.35)
  addMesh(nurseDesk, new THREE.BoxGeometry(2.3, 1.02, 1.15), pal.enamelWhite, [0, 0.51, 0])
  addMesh(nurseDesk, new THREE.BoxGeometry(2.34, 0.12, 1.2), pal.primaryBlue, [0, 1.02, 0])
  // 医护主控大屏 + 对讲话机
  addMesh(nurseDesk, new THREE.BoxGeometry(1.15, 0.62, 0.08), pal.chassis, [-0.25, 1.48, -0.15])
  addMesh(nurseDesk, new THREE.BoxGeometry(1.04, 0.52, 0.09), pal.glowBlue, [-0.25, 1.48, -0.13], [0, 0, 0], false)
  addMesh(nurseDesk, new THREE.BoxGeometry(0.55, 0.36, 0.25), pal.coolGray, [0.65, 1.24, 0.05])
  addMesh(nurseDesk, new THREE.BoxGeometry(0.42, 0.2, 0.04), pal.glowGreen, [0.65, 1.32, 0.18], [0, 0, 0], false)
  root.add(nurseDesk)

  // 3) 中央悬挂式走廊双面 LED 呼叫显示屏
  addMesh(root, new THREE.CylinderGeometry(0.035, 0.035, 0.7, 10), pal.steel, [-0.6, 3.15, -0.2])
  addMesh(root, new THREE.CylinderGeometry(0.035, 0.035, 0.7, 10), pal.steel, [0.6, 3.15, -0.2])
  addMesh(root, new THREE.BoxGeometry(2.1, 0.56, 0.24), pal.chassis, [0, 2.68, -0.2])
  addMesh(root, new THREE.BoxGeometry(1.92, 0.38, 0.26), pal.glowBlue, [0, 2.68, -0.2], [0, 0, 0], false)

  // 4) 右侧两个智慧病床设备带与床头呼叫分机（07床正常、08床按键预警）
  for (let i = 0; i < 2; i++) {
    const bx = 1.7 + i * 1.85
    const bed = new THREE.Group()
    bed.position.set(bx, 0.14, 0.3)
    // 病床背墙与医疗设备带
    addMesh(bed, new THREE.BoxGeometry(1.45, 2.2, 0.14), pal.enamelWhite, [0, 1.1, -1.15])
    addMesh(bed, new THREE.BoxGeometry(1.38, 0.28, 0.16), pal.coolGray, [0, 1.45, -1.06])
    // 床头呼叫终端屏 + 紧急呼叫指示灯
    addMesh(bed, new THREE.BoxGeometry(0.32, 0.22, 0.06), pal.chassis, [0.35, 1.45, -0.96])
    const ledMat = i === 1 ? pal.glowOrange : pal.glowGreen
    const led = addMesh(bed, new THREE.SphereGeometry(0.06, 12, 12), ledMat, [0.35, 1.72, -1.0], [0, 0, 0], false)
    if (i === 1) {
      animators.push((t) => {
        led.scale.setScalar(0.85 + Math.sin(t * 5) * 0.28)
      })
    }
    // 医用病床简化模型
    addMesh(bed, new THREE.BoxGeometry(1.05, 0.42, 1.85), pal.enamelWhite, [0, 0.45, 0.1])
    addMesh(bed, new THREE.BoxGeometry(0.95, 0.12, 1.72), pal.primaryBlue, [0, 0.68, 0.1])
    addMesh(bed, new THREE.BoxGeometry(0.65, 0.14, 0.35), pal.enamelWhite, [0, 0.78, -0.55])
    root.add(bed)
  }

  // 弱电总线光路（连接 POE 机柜 → 护士站 → 走廊屏 → 床头终端）
  addPipePath(root, [[-3.1, 1.8, -0.9], [-2.2, 2.2, -0.4], [-1.7, 1.4, 0.2]], 0.035, pal.glowBlue)
  addPipePath(root, [[-1.7, 1.4, 0.2], [-0.5, 2.68, -0.2], [1.7, 1.6, -0.95], [3.55, 1.6, -0.95]], 0.035, pal.glowBlue)

  return { group: root, update: (t) => animators.forEach((fn) => fn(t)) }
}

// ============================================================================
// 7. 高压氧舱等特殊装备：多人高压氧主舱 + 过渡舱 + 观察窗 + 舱门 + 主控台 + 供氧管路
// ============================================================================
function buildHyperbaric(pal) {
  const root = new THREE.Group()
  const animators = []
  addBasePlate(root, 9.4, 4.6, pal)

  // 1) 主治疗舱卧式耐压筒体 + 半球封头
  const chamber = new THREE.Group()
  chamber.position.set(-0.65, 1.48, -0.2)
  addMesh(chamber, new THREE.CylinderGeometry(1.18, 1.18, 4.1, 36), pal.enamelWhite, [0, 0, 0], [0, 0, Math.PI / 2])
  addMesh(chamber, new THREE.SphereGeometry(1.18, 32, 18, 0, Math.PI * 2, 0, Math.PI / 2), pal.enamelWhite, [2.05, 0, 0], [0, 0, -Math.PI / 2])
  addMesh(chamber, new THREE.SphereGeometry(1.18, 32, 18, 0, Math.PI * 2, 0, Math.PI / 2), pal.enamelWhite, [-2.05, 0, 0], [0, 0, Math.PI / 2])

  // 耐压加强筋环（蓝银双色）
  ;[-1.6, -0.55, 0.55, 1.6].forEach((x) => {
    addMesh(chamber, new THREE.TorusGeometry(1.2, 0.065, 12, 36), pal.primaryBlue, [x, 0, 0], [0, Math.PI / 2, 0])
  })

  // 鞍式底座支架
  ;[-1.4, 1.4].forEach((x) => {
    addMesh(chamber, new THREE.BoxGeometry(0.38, 0.95, 1.9), pal.darkSteel, [x, -0.92, 0])
  })

  // 正面 3 个圆形厚有机玻璃观察窗
  ;[-1.05, 0, 1.05].forEach((x) => {
    addMesh(chamber, new THREE.CylinderGeometry(0.32, 0.34, 0.18, 24), pal.steel, [x, 0.15, 1.12], [Math.PI / 2, 0, 0])
    addMesh(chamber, new THREE.CylinderGeometry(0.24, 0.24, 0.2, 24), pal.glass, [x, 0.15, 1.14], [Math.PI / 2, 0, 0], false)
  })

  // 左侧气密舱门与阶梯
  addMesh(chamber, new THREE.BoxGeometry(0.18, 1.42, 0.86), pal.steel, [-3.12, -0.05, 0])
  addMesh(chamber, new THREE.TorusGeometry(0.22, 0.04, 10, 20), pal.primaryBlue, [-3.24, -0.05, 0], [0, Math.PI / 2, 0])
  addMesh(chamber, new THREE.BoxGeometry(0.55, 0.22, 0.9), pal.coolGray, [-3.55, -1.23, 0])
  addMesh(chamber, new THREE.BoxGeometry(0.35, 0.44, 0.9), pal.coolGray, [-3.35, -1.12, 0])

  // 舱顶状态警示灯（传感漂移预警橙灯）
  const topLed = addMesh(chamber, new THREE.SphereGeometry(0.1, 14, 14), pal.glowOrange, [0, 1.32, 0], [0, 0, 0], false)
  animators.push((t) => {
    topLed.scale.setScalar(0.88 + Math.sin(t * 4.2) * 0.22)
  })
  root.add(chamber)

  // 2) 右前方计算机自动操舱控制台
  const consoleGroup = new THREE.Group()
  consoleGroup.position.set(3.0, 0.14, 0.72)
  addMesh(consoleGroup, new THREE.BoxGeometry(1.55, 1.02, 0.95), pal.enamelWhite, [0, 0.51, 0])
  addMesh(consoleGroup, new THREE.BoxGeometry(1.58, 0.1, 0.98), pal.primaryBlue, [0, 1.02, 0])
  addMesh(consoleGroup, new THREE.BoxGeometry(1.25, 0.58, 0.1), pal.chassis, [0, 1.4, -0.22], [-0.2, 0, 0])
  addMesh(consoleGroup, new THREE.BoxGeometry(1.12, 0.46, 0.12), pal.glowBlue, [0, 1.4, -0.2], [-0.2, 0, 0], false)
  root.add(consoleGroup)

  // 3) 后方高压供氧与应急水喷淋消防管路阀组
  addMesh(root, new THREE.CylinderGeometry(0.24, 0.24, 1.45, 20), pal.primaryBlue, [2.6, 0.88, -1.3])
  addMesh(root, new THREE.CylinderGeometry(0.24, 0.24, 1.45, 20), pal.red, [3.25, 0.88, -1.3])
  addPipePath(root, [[2.6, 1.62, -1.3], [2.6, 2.35, -1.3], [0.5, 2.35, -1.1], [0.5, 2.55, -0.2]], 0.055, pal.cyanBlue)
  addPipePath(root, [[3.25, 1.62, -1.3], [3.25, 2.55, -1.3], [-0.5, 2.55, -1.1], [-0.5, 2.66, -0.2]], 0.055, pal.red)

  return { group: root, update: (t) => animators.forEach((fn) => fn(t)) }
}

const BUILDERS = {
  'medical-gas': buildMedicalGas,
  purification: buildPurification,
  radiation: buildRadiation,
  logistics: buildLogistics,
  sewage: buildSewage,
  call: buildCallIntercom,
  hyperbaric: buildHyperbaric
}

/**
 * 根据专业 ID 创建独立的程序化 3D 设备场景
 * @param {string} specialtyId
 * @returns {{ group: THREE.Group, update: (elapsed: number) => void } | null}
 */
export function createSpecialtyModel(specialtyId) {
  const builder = BUILDERS[specialtyId]
  if (!builder) return null
  const pal = createPalette()
  return builder(pal)
}

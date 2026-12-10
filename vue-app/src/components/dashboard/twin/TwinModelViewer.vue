<template>
  <div ref="container" class="twin-viewer">
    <!-- 3D 监测热点层 -->
    <div v-if="showHotspots && hotspots.length && !loading" class="hotspot-layer">
      <button
        v-for="h in hotspots"
        :key="`${specialtyId}-${h.key}`"
        type="button"
        class="hotspot"
        :class="[h.status, { selected: selectedHotspotKey === h.key }]"
        @click.stop="onMarkerClick(h)"
      >
        <span class="hotspot-label">{{ h.label }}</span>
        <span class="hotspot-stem"></span>
        <span class="hotspot-dot"></span>
      </button>
    </div>

    <!-- 加载中状态 -->
    <div v-if="loading" class="viewer-loading">
      <span class="loading-spinner"></span>
      <span>正在加载 3D 设备模型…</span>
    </div>

    <!-- 错误提示 -->
    <div v-if="error" class="viewer-error">{{ error }}</div>

    <!-- 左下角视图控制工具条 -->
    <div class="viewer-controls">
      <button
        type="button"
        class="vc-btn"
        :class="{ active: autoRotateEnabled }"
        title="切换自动旋转"
        @click="toggleAutoRotate"
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
          <path d="M21 12a9 9 0 1 1-2.64-6.36" />
          <polyline points="21 3 21 9 15 9" />
        </svg>
        <span>{{ autoRotateEnabled ? '自动旋转：开' : '自动旋转：关' }}</span>
      </button>
      <button type="button" class="vc-btn" title="重置视角" @click="resetCamera">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
          <circle cx="12" cy="12" r="3" />
          <path d="M3 12h3m12 0h3M12 3v3m0 12v3" />
        </svg>
        <span>重置视角</span>
      </button>
      <button
        type="button"
        class="vc-btn"
        :class="{ active: showHotspots }"
        title="显示/隐藏监测点"
        @click="showHotspots = !showHotspots"
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v2m0 16v2M2 12h2m16 0h2" />
        </svg>
        <span>{{ showHotspots ? '热点：显' : '热点：隐' }}</span>
      </button>
    </div>

    <!-- 右下角操作提示 -->
    <div class="viewer-hint">左键拖拽旋转 · 滚轮缩放 · 点击监测热点查看详情</div>
  </div>
</template>

<script setup>
import { ref, watch, onMounted, onBeforeUnmount, nextTick } from 'vue'
import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { createSpecialtyModel, disposeObject3D } from './specialtyModelFactory'

const props = defineProps({
  specialtyId: { type: String, required: true },
  modelType: { type: String, default: 'procedural' },
  modelSrc: { type: String, default: '' },
  hotspots: { type: Array, default: () => [] },
  selectedHotspotKey: { type: String, default: '' },
  active: { type: Boolean, default: true },
  // 相机适配系数：默认 1（按最长边计算）。接近立方体的模型对角线比最长边长，
  // 需要 >1 把相机拉远，否则会被裁切。仅影响相机距离，不影响模型尺寸。
  fitScale: { type: Number, default: 1 }
})

const emit = defineEmits(['marker-click'])

const container = ref(null)
const loading = ref(false)
const error = ref('')
const autoRotateEnabled = ref(false)
const showHotspots = ref(true)

let renderer = null
let scene = null
let camera = null
let controls = null
let envRT = null
let stageGroup = null
let currentModelGroup = null
let currentUpdater = null
let mixer = null
let rafId = 0
let resizeObserver = null
let loadSeq = 0
let markerAnchors = []
let defaultCameraPos = new THREE.Vector3(6, 4.2, 8.2)
let defaultTarget = new THREE.Vector3(0, 1.0, 0)

const gltfLoader = new GLTFLoader()
gltfLoader.setMeshoptDecoder(MeshoptDecoder)

function onMarkerClick(h) {
  emit('marker-click', h)
}

function toggleAutoRotate() {
  autoRotateEnabled.value = !autoRotateEnabled.value
  if (envRT) {
    envRT.dispose()
    envRT = null
  }
  if (controls) {
    controls.autoRotate = autoRotateEnabled.value
  }
}

function resetCamera() {
  if (!camera || !controls) return
  camera.position.copy(defaultCameraPos)
  controls.target.copy(defaultTarget)
  controls.update()
}

function clearCurrentModel() {
  if (mixer) {
    mixer.stopAllAction()
    mixer = null
  }
  currentUpdater = null
  markerAnchors = []
  if (currentModelGroup && scene) {
    scene.remove(currentModelGroup)
    disposeObject3D(currentModelGroup)
    currentModelGroup = null
  }
}

function buildStage() {
  stageGroup = new THREE.Group()

  // 柔和浅色地面接收投影
  const shadowFloor = new THREE.Mesh(
    new THREE.CircleGeometry(9.5, 48),
    new THREE.ShadowMaterial({ opacity: 0.14 })
  )
  shadowFloor.rotation.x = -Math.PI / 2
  shadowFloor.position.y = 0.002
  shadowFloor.receiveShadow = true
  stageGroup.add(shadowFloor)

  // 细工程辅助网格
  const grid = new THREE.GridHelper(16, 32, 0x9abbe8, 0xd4e2f4)
  grid.position.y = 0.001
  if (Array.isArray(grid.material)) {
    grid.material.forEach((m) => {
      m.transparent = true
      m.opacity = 0.55
    })
  } else {
    grid.material.transparent = true
    grid.material.opacity = 0.55
  }
  stageGroup.add(grid)

  // 底部科技光环圆台
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(4.8, 4.92, 64),
    new THREE.MeshBasicMaterial({
      color: 0x2173d8,
      transparent: true,
      opacity: 0.24,
      side: THREE.DoubleSide
    })
  )
  ring.rotation.x = -Math.PI / 2
  ring.position.y = 0.004
  stageGroup.add(ring)

  scene.add(stageGroup)
}

function frameModelAndBindHotspots(rootObj) {
  const box = new THREE.Box3().setFromObject(rootObj)
  const center = box.getCenter(new THREE.Vector3())
  const size = box.getSize(new THREE.Vector3())
  const maxDim = Math.max(size.x, size.y, size.z) || 1

  // 统一归一化缩放到约 7.6 单位宽，并把底面精确落到 y = 0 工程平台上
  const targetSpan = 7.6
  const scale = targetSpan / maxDim
  rootObj.scale.multiplyScalar(scale)

  const scaledBox = new THREE.Box3().setFromObject(rootObj)
  const scaledCenter = scaledBox.getCenter(new THREE.Vector3())
  const scaledSize = scaledBox.getSize(new THREE.Vector3())

  rootObj.position.x -= scaledCenter.x
  rootObj.position.z -= scaledCenter.z
  rootObj.position.y -= scaledBox.min.y

  const finalBox = new THREE.Box3().setFromObject(rootObj)
  const finalSize = finalBox.getSize(new THREE.Vector3())
  const finalCenter = finalBox.getCenter(new THREE.Vector3())
  const finalMax = Math.max(finalSize.x, finalSize.y, finalSize.z) || 1

  const fovRad = (camera.fov * Math.PI) / 180
  const dist = (finalMax / (2 * Math.tan(fovRad / 2))) * 0.86 * (props.fitScale || 1)
  camera.near = Math.max(0.05, finalMax / 120)
  camera.far = finalMax * 60
  camera.updateProjectionMatrix()

  defaultTarget.set(finalCenter.x, finalCenter.y * 0.94, finalCenter.z)
  defaultCameraPos.set(
    finalCenter.x + dist * 0.48,
    finalCenter.y + dist * 0.34,
    finalCenter.z + dist * 0.78
  )
  camera.position.copy(defaultCameraPos)
  controls.target.copy(defaultTarget)
  controls.minDistance = finalMax * 0.28
  controls.maxDistance = finalMax * 2.8
  controls.update()

  markerAnchors = props.hotspots.map((h) => ({
    key: h.key,
    el: null,
    anchor: new THREE.Vector3(
      finalBox.min.x + h.frac[0] * finalSize.x,
      finalBox.min.y + h.frac[1] * finalSize.y,
      finalBox.min.z + h.frac[2] * finalSize.z
    )
  }))

  nextTick(() => {
    bindHotspotDomElements()
  })
}

function bindHotspotDomElements() {
  if (!container.value || !markerAnchors.length) return
  const els = container.value.querySelectorAll('.hotspot')
  els.forEach((el, idx) => {
    if (markerAnchors[idx]) {
      markerAnchors[idx].el = el
    }
  })
}

function loadActiveSpecialty() {
  if (!scene) return
  const seq = ++loadSeq
  error.value = ''
  clearCurrentModel()

  if (props.modelType === 'glb' && props.modelSrc) {
    loading.value = true
    gltfLoader.load(
      props.modelSrc,
      (gltf) => {
        if (seq !== loadSeq || !scene) {
          disposeObject3D(gltf.scene)
          return
        }
        const wrapper = new THREE.Group()
        gltf.scene.traverse((child) => {
          if (child.isMesh) {
            child.castShadow = true
            child.receiveShadow = true
          }
        })
        wrapper.add(gltf.scene)
        scene.add(wrapper)
        currentModelGroup = wrapper

        if (gltf.animations && gltf.animations.length) {
          mixer = new THREE.AnimationMixer(gltf.scene)
          gltf.animations.forEach((clip) => mixer.clipAction(clip).play())
        }

        loading.value = false
        frameModelAndBindHotspots(wrapper)
      },
      undefined,
      (err) => {
        if (seq !== loadSeq) return
        loading.value = false
        error.value = '3D 模型加载失败：' + (err?.message || '未知错误')
      }
    )
    return
  }

  // 程序化 3D 设备场景
  loading.value = false
  const built = createSpecialtyModel(props.specialtyId)
  if (!built) {
    error.value = '未找到该专业的 3D 模型构建器'
    return
  }
  currentModelGroup = built.group
  currentUpdater = built.update
  scene.add(currentModelGroup)
  frameModelAndBindHotspots(currentModelGroup)
}

function updateMarkers() {
  if (!showHotspots.value || !markerAnchors.length || !container.value || !camera) return
  const w = container.value.clientWidth
  const h = container.value.clientHeight
  if (!w || !h) return

  if (markerAnchors.some((m) => !m.el || !m.el.isConnected)) {
    bindHotspotDomElements()
  }

  for (let i = 0; i < markerAnchors.length; i++) {
    const m = markerAnchors[i]
    if (!m.el) continue
    const projected = m.anchor.clone().project(camera)
    if (projected.z > 1 || projected.z < -1) {
      m.el.style.opacity = '0'
      continue
    }
    const x = (projected.x * 0.5 + 0.5) * w
    const y = (-projected.y * 0.5 + 0.5) * h
    m.el.style.opacity = '1'
    m.el.style.transform = `translate(-50%, -100%) translate(${x}px, ${y}px)`
  }
}

const clock = new THREE.Clock()

function startLoop() {
  if (rafId) return
  clock.getDelta()
  const animate = () => {
    rafId = requestAnimationFrame(animate)
    const dt = Math.min(clock.getDelta(), 0.05)
    const elapsed = clock.elapsedTime
    if (mixer) mixer.update(dt)
    if (currentUpdater) currentUpdater(elapsed)
    if (controls) controls.update()
    updateMarkers()
    if (renderer && scene && camera) {
      renderer.render(scene, camera)
    }
  }
  animate()
}

function stopLoop() {
  if (rafId) {
    cancelAnimationFrame(rafId)
    rafId = 0
  }
}

function handleResize() {
  if (!container.value || !renderer || !camera) return
  const w = container.value.clientWidth
  const h = container.value.clientHeight
  if (!w || !h) return
  camera.aspect = w / h
  camera.updateProjectionMatrix()
  renderer.setSize(w, h)
}

onMounted(() => {
  const el = container.value
  const w = el.clientWidth || 780
  const h = el.clientHeight || 520

  scene = new THREE.Scene()

  camera = new THREE.PerspectiveCamera(38, w / h, 0.1, 200)
  camera.position.copy(defaultCameraPos)

  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
  renderer.setSize(w, h)
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFSoftShadowMap
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.08
  el.appendChild(renderer.domElement)

  // 内置棚拍环境反射，提升写实 GLB 金属/玻璃材质表现力
  const pmremGenerator = new THREE.PMREMGenerator(renderer)
  const roomEnv = new RoomEnvironment()
  envRT = pmremGenerator.fromScene(roomEnv, 0.04)
  scene.environment = envRT.texture
  roomEnv.dispose()
  pmremGenerator.dispose()

  // 三点柔和工业棚拍照明
  scene.add(new THREE.HemisphereLight(0xf6faff, 0xa8bbd4, 1.35))

  const keyLight = new THREE.DirectionalLight(0xffffff, 2.0)
  keyLight.position.set(7, 11, 8)
  keyLight.castShadow = true
  keyLight.shadow.mapSize.width = 1024
  keyLight.shadow.mapSize.height = 1024
  keyLight.shadow.camera.near = 1
  keyLight.shadow.camera.far = 32
  keyLight.shadow.camera.left = -7
  keyLight.shadow.camera.right = 7
  keyLight.shadow.camera.top = 7
  keyLight.shadow.camera.bottom = -7
  keyLight.shadow.bias = -0.0005
  scene.add(keyLight)

  const fillLight = new THREE.DirectionalLight(0xd9ebff, 0.85)
  fillLight.position.set(-7, 5, -6)
  scene.add(fillLight)

  buildStage()

  controls = new OrbitControls(camera, renderer.domElement)
  controls.enableDamping = true
  controls.dampingFactor = 0.08
  controls.enablePan = true
  controls.maxPolarAngle = Math.PI / 2 - 0.04
  controls.autoRotate = autoRotateEnabled.value
  controls.autoRotateSpeed = 0.65

  loadActiveSpecialty()
  if (props.active) startLoop()

  resizeObserver = new ResizeObserver(() => handleResize())
  resizeObserver.observe(el)
})

watch(
  () => [props.specialtyId, props.modelType, props.modelSrc],
  () => {
    loadActiveSpecialty()
  }
)

watch([showHotspots, loading, () => props.specialtyId], ([show, isLoading]) => {
  if (show && !isLoading) {
    nextTick(() => bindHotspotDomElements())
  }
})

watch(
  () => props.active,
  (isActive) => {
    if (isActive) {
      handleResize()
      startLoop()
    } else {
      stopLoop()
    }
  }
)

onBeforeUnmount(() => {
  loadSeq++
  stopLoop()
  if (resizeObserver) {
    resizeObserver.disconnect()
    resizeObserver = null
  }
  clearCurrentModel()
  if (stageGroup && scene) {
    scene.remove(stageGroup)
    disposeObject3D(stageGroup)
    stageGroup = null
  }
  if (envRT) {
    envRT.dispose()
    envRT = null
  }
  if (controls) {
    controls.dispose()
    controls = null
  }
  if (renderer) {
    renderer.dispose()
    if (renderer.domElement && renderer.domElement.parentNode) {
      renderer.domElement.parentNode.removeChild(renderer.domElement)
    }
    renderer = null
  }
  scene = null
  camera = null
})
</script>

<style scoped>
.twin-viewer {
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
  border-radius: var(--radius);
  background: radial-gradient(circle at 50% 42%, rgba(255, 255, 255, 0.92) 0%, rgba(232, 241, 252, 0.72) 55%, rgba(219, 232, 248, 0.62) 100%);
  border: 1px solid rgba(33, 115, 216, 0.14);
}
.twin-viewer :deep(canvas) {
  display: block;
  width: 100%;
  height: 100%;
  cursor: grab;
}
.twin-viewer :deep(canvas:active) {
  cursor: grabbing;
}

/* 3D 监测热点 */
.hotspot-layer {
  position: absolute;
  inset: 0;
  pointer-events: none;
  z-index: 2;
}
.hotspot {
  position: absolute;
  left: 0;
  top: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  border: none;
  background: transparent;
  padding: 0;
  pointer-events: auto;
  cursor: pointer;
  opacity: 0;
  transition: opacity 180ms ease;
}
.hotspot-label {
  font-size: 11px;
  font-weight: 600;
  color: #fff;
  padding: 3px 8px;
  border-radius: 6px;
  white-space: nowrap;
  box-shadow: 0 2px 8px rgba(15, 34, 62, 0.18);
  transition: transform 150ms ease, box-shadow 150ms ease;
}
.hotspot:hover .hotspot-label,
.hotspot.selected .hotspot-label {
  transform: translateY(-2px) scale(1.04);
  box-shadow: 0 4px 12px rgba(33, 115, 216, 0.32);
}
.hotspot-stem {
  width: 1.5px;
  height: 14px;
  background: rgba(33, 115, 216, 0.55);
}
.hotspot-dot {
  width: 12px;
  height: 12px;
  border-radius: 50%;
  border: 2px solid #fff;
  box-shadow: 0 1px 6px rgba(0, 0, 0, 0.35);
}
.hotspot.normal .hotspot-label { background: rgba(16, 124, 16, 0.9); }
.hotspot.normal .hotspot-dot { background: #107C10; animation: hsPulseGreen 2.2s ease-in-out infinite; }
.hotspot.warn .hotspot-label { background: rgba(230, 126, 0, 0.94); }
.hotspot.warn .hotspot-dot { background: #FF9500; animation: hsPulseWarn 1.5s ease-in-out infinite; }
.hotspot.alarm .hotspot-label { background: rgba(217, 48, 37, 0.94); }
.hotspot.alarm .hotspot-dot { background: #D93025; animation: hsPulseAlarm 1.1s ease-in-out infinite; }
.hotspot.selected .hotspot-dot {
  transform: scale(1.25);
  border-color: #2173D8;
}

@keyframes hsPulseGreen {
  0%, 100% { box-shadow: 0 0 0 0 rgba(16, 124, 16, 0.55); }
  50% { box-shadow: 0 0 0 8px rgba(16, 124, 16, 0); }
}
@keyframes hsPulseWarn {
  0%, 100% { box-shadow: 0 0 0 0 rgba(255, 149, 0, 0.65); }
  50% { box-shadow: 0 0 0 9px rgba(255, 149, 0, 0); }
}
@keyframes hsPulseAlarm {
  0%, 100% { box-shadow: 0 0 0 0 rgba(217, 48, 37, 0.72); }
  50% { box-shadow: 0 0 0 10px rgba(217, 48, 37, 0); }
}

/* 加载与报错 */
.viewer-loading {
  position: absolute;
  inset: 0;
  z-index: 4;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  font-size: 13px;
  font-weight: 500;
  color: var(--blue);
  background: rgba(244, 248, 253, 0.72);
  backdrop-filter: blur(6px);
}
.loading-spinner {
  width: 18px;
  height: 18px;
  border-radius: 50%;
  border: 2px solid rgba(33, 115, 216, 0.22);
  border-top-color: var(--blue);
  animation: spin 0.8s linear infinite;
}
@keyframes spin {
  to { transform: rotate(360deg); }
}
.viewer-error {
  position: absolute;
  left: 14px;
  top: 14px;
  z-index: 5;
  font-size: 12px;
  color: var(--red);
  background: rgba(255, 255, 255, 0.9);
  border: 1px solid rgba(217, 48, 37, 0.25);
  padding: 6px 10px;
  border-radius: 8px;
}

/* 左下角控制按钮 */
.viewer-controls {
  position: absolute;
  left: 12px;
  bottom: 12px;
  z-index: 3;
  display: flex;
  align-items: center;
  gap: 6px;
}
.vc-btn {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  height: 28px;
  padding: 0 10px;
  border-radius: 7px;
  border: 1px solid rgba(0, 0, 0, 0.08);
  background: rgba(255, 255, 255, 0.82);
  backdrop-filter: blur(12px);
  color: var(--text-sec);
  font-size: 11px;
  font-weight: 500;
  cursor: pointer;
  transition: all 160ms ease;
}
.vc-btn svg {
  width: 13px;
  height: 13px;
}
.vc-btn:hover {
  background: rgba(255, 255, 255, 0.96);
  color: var(--text);
  border-color: rgba(33, 115, 216, 0.25);
}
.vc-btn.active {
  background: rgba(33, 115, 216, 0.12);
  color: var(--blue);
  border-color: rgba(33, 115, 216, 0.32);
}

.viewer-hint {
  position: absolute;
  right: 12px;
  bottom: 14px;
  z-index: 3;
  font-size: 11px;
  color: var(--text-sec);
  background: rgba(255, 255, 255, 0.72);
  backdrop-filter: blur(10px);
  padding: 4px 10px;
  border-radius: 6px;
  border: 1px solid rgba(0, 0, 0, 0.06);
  pointer-events: none;
}
</style>

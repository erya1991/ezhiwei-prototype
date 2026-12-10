<template>
  <div ref="container" class="model-viewer">
    <div v-if="hotspots.length" class="hotspot-layer">
      <div
        v-for="h in hotspots" :key="h.key"
        class="hotspot" :class="h.status"
        @click="onMarkerClick(h)"
      >
        <span class="hotspot-dot"></span>
        <span class="hotspot-label">{{ h.label }}</span>
      </div>
    </div>
    <div v-if="error" class="error-tip">{{ error }}</div>
  </div>
</template>

<script setup>
import { ref, onMounted, onBeforeUnmount, nextTick } from 'vue'
import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'

const props = defineProps({
  src: { type: String, required: true },
  autoRotate: { type: Boolean, default: false },
  // 水平偏移（相对模型自身宽度，负数=向左）
  offsetX: { type: Number, default: 0 },
  // 监测点：{ key, label, status: normal|warn|alarm, frac: [x,y,z] }，frac 为包围盒 0~1 相对位置
  hotspots: { type: Array, default: () => [] }
})
const emit = defineEmits(['marker-click'])

const container = ref(null)
const error = ref('')

let renderer, scene, camera, controls, mixer, rafId
let markerAnchors = []

const onMarkerClick = (h) => emit('marker-click', h)

const loadModel = () => {
  const loader = new GLTFLoader()
  loader.setMeshoptDecoder(MeshoptDecoder)
  loader.load(
    props.src,
    (gltf) => {
      const model = gltf.scene
      scene.add(model)

      const box = new THREE.Box3().setFromObject(model)
      const center = box.getCenter(new THREE.Vector3())
      const size = box.getSize(new THREE.Vector3())
      const maxDim = Math.max(size.x, size.y, size.z) || 1
      model.position.sub(center)
      const offX = size.x * (props.offsetX || 0)
      model.position.x += offX

      const fov = camera.fov * (Math.PI / 180)
      const dist = (maxDim / (2 * Math.tan(fov / 2))) * 1.5
      camera.near = maxDim / 200
      camera.far = maxDim * 200
      camera.updateProjectionMatrix()
      camera.position.set(dist * 0.55, dist * 0.35, dist)
      controls.target.set(0, size.y * 0.1, 0)
      controls.minDistance = maxDim * 0.12
      controls.maxDistance = maxDim * 5
      controls.update()

      if (gltf.animations.length) {
        mixer = new THREE.AnimationMixer(model)
        gltf.animations.forEach((clip) => mixer.clipAction(clip).play())
      }

      markerAnchors = props.hotspots.map(h => ({
        el: null,
        anchor: new THREE.Vector3(
          (h.frac[0] - 0.5) * size.x + offX,
          (h.frac[1] - 0.5) * size.y,
          (h.frac[2] - 0.5) * size.z
        ),
        key: h.key
      }))
      nextTick(() => {
        const els = container.value.querySelectorAll('.hotspot')
        els.forEach((el, i) => { if (markerAnchors[i]) markerAnchors[i].el = el })
      })
    },
    undefined,
    (err) => { error.value = '模型加载失败：' + (err?.message || err) }
  )
}

function updateMarkers() {
  if (!markerAnchors.length) return
  const w = container.value.clientWidth
  const h = container.value.clientHeight
  if (!w || !h) return
  markerAnchors.forEach(m => {
    if (!m.el) return
    const v = m.anchor.clone().project(camera)
    if (v.z > 1 || v.z < -1) { m.el.style.opacity = 0; return }
    const x = (v.x * 0.5 + 0.5) * w
    const y = (-v.y * 0.5 + 0.5) * h
    m.el.style.opacity = 1
    m.el.style.transform = `translate(-50%, -50%) translate(${x}px, ${y}px)`
  })
}

onMounted(() => {
  const el = container.value
  const w = el.clientWidth || 800
  const h = el.clientHeight || 600

  scene = new THREE.Scene()

  camera = new THREE.PerspectiveCamera(45, w / h, 0.1, 1000)
  camera.position.set(5, 3, 5)

  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
  renderer.setSize(w, h)
  el.appendChild(renderer.domElement)

  scene.add(new THREE.HemisphereLight(0xffffff, 0x8899aa, 1.3))
  const key = new THREE.DirectionalLight(0xffffff, 2.2)
  key.position.set(6, 10, 6)
  scene.add(key)
  const fill = new THREE.DirectionalLight(0xffffff, 0.9)
  fill.position.set(-6, 4, -6)
  scene.add(fill)

  controls = new OrbitControls(camera, renderer.domElement)
  controls.enableDamping = true
  controls.dampingFactor = 0.08
  controls.autoRotate = props.autoRotate
  controls.autoRotateSpeed = 0.6
  controls.target.set(0, 0, 0)

  loadModel()

  const clock = new THREE.Clock()
  const animate = () => {
    rafId = requestAnimationFrame(animate)
    const dt = clock.getDelta()
    if (mixer) mixer.update(dt)
    controls.update()
    updateMarkers()
    renderer.render(scene, camera)
  }
  animate()

  const onResize = () => {
    const w2 = el.clientWidth, h2 = el.clientHeight
    if (!w2 || !h2) return
    camera.aspect = w2 / h2
    camera.updateProjectionMatrix()
    renderer.setSize(w2, h2)
  }
  window.addEventListener('resize', onResize)

  onBeforeUnmount(() => {
    window.removeEventListener('resize', onResize)
    cancelAnimationFrame(rafId)
    controls.dispose()
    renderer.dispose()
  })
})
</script>

<style scoped>
.model-viewer {
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
  background: transparent;
}
.model-viewer :deep(canvas) { display: block; }

.hotspot-layer { position: absolute; inset: 0; pointer-events: none; }
.hotspot {
  position: absolute; left: 0; top: 0;
  display: flex; flex-direction: column; align-items: center; gap: 2px;
  pointer-events: auto; cursor: pointer; opacity: 0; transition: opacity 200ms;
}
.hotspot-dot {
  width: 13px; height: 13px; border-radius: 50%;
  border: 2px solid #fff; box-shadow: 0 1px 6px rgba(0,0,0,0.4);
}
.hotspot-label {
  font-size: 10px; font-weight: 600; color: #fff; padding: 2px 7px;
  border-radius: 4px; white-space: nowrap; text-shadow: 0 1px 2px rgba(0,0,0,0.45);
}
.hotspot.normal .hotspot-dot { background: #107C10; animation: hspulse 2.2s ease-in-out infinite; }
.hotspot.normal .hotspot-label { background: rgba(16,124,16,0.88); }
.hotspot.warn .hotspot-dot { background: #FF9500; animation: hspulse 1.4s ease-in-out infinite; }
.hotspot.warn .hotspot-label { background: rgba(255,149,0,0.9); }
.hotspot.alarm .hotspot-dot { background: #D93025; animation: hspulse 1s ease-in-out infinite; }
.hotspot.alarm .hotspot-label { background: rgba(217,48,37,0.94); }

@keyframes hspulse {
  0%, 100% { box-shadow: 0 0 0 0 rgba(255,255,255,0.75); }
  50% { box-shadow: 0 0 0 9px rgba(255,255,255,0); }
}

.error-tip {
  position: absolute; left: 12px; bottom: 12px; z-index: 5;
  font-size: 12px; color: #d93025; padding: 6px 10px; border-radius: 6px;
  background: rgba(255,255,255,0.7);
}
</style>

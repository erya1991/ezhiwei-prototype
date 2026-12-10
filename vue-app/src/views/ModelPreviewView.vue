<template>
  <div class="preview-page">
    <div class="head">
      <h2>3D 模型预览</h2>
      <p class="sub">医用纯水系统 · 撬装机组（Meshy 生成）— 鼠标拖拽旋转 / 滚轮缩放 / 右键平移</p>
    </div>
    <div class="stage">
      <ModelViewer src="/models/water-system-skid.glb" :auto-rotate="true" />
    </div>
  </div>
</template>

<script setup>
import ModelViewer from '../components/ModelViewer.vue'
</script>

<style scoped>
.preview-page { padding: 24px; height: 100%; display: flex; flex-direction: column; gap: 16px; }
.head h2 { font-size: 20px; }
.head .sub { color: #888; font-size: 13px; margin-top: 4px; }
.stage { flex: 1; min-height: 0; }
</style>

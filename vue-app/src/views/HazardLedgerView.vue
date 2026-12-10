<template>
  <div class="page-stub">
    <div class="stub-card">
      <div class="stub-title">隐患台账</div>
      <div class="stub-desc">建设中 —— 全量隐患列表 + 8专项/等级/来源/状态筛选 + 溯源详情 + 派单</div>
    </div>
  </div>
</template>

<style scoped>
.page-stub {
  position: fixed; top: var(--topbar-h); left: var(--sidebar-w); right: 0; bottom: 0;
  display: flex; align-items: center; justify-content: center; overflow: auto;
}
.stub-card {
  background: var(--card-bg); backdrop-filter: blur(22px) saturate(1.5);
  border: 1px solid var(--border); border-radius: var(--radius);
  box-shadow: var(--shadow-md); padding: 48px 60px; text-align: center;
}
.stub-title { font-size: 22px; font-weight: 700; color: var(--text); }
.stub-desc { font-size: 13px; color: var(--text-sec); margin-top: 10px; }
</style>

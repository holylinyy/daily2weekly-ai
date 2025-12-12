<script setup lang="ts">
</script>

<template>
  <div class="about">
    <div class="card">
      <h1>关于项目</h1>
      <div class="info-list">
        <div class="info-item">
          <span class="label">项目名称</span>
          <span class="value">Daily2Weekly AI</span>
        </div>
        <div class="info-item">
          <span class="label">前端框架</span>
          <span class="value">Vue 3 + Vite + TypeScript</span>
        </div>
        <div class="info-item">
          <span class="label">后端框架</span>
          <span class="value">Koa + TypeScript</span>
        </div>
        <div class="info-item">
          <span class="label">包管理</span>
          <span class="value">pnpm workspace</span>
        </div>
        <div class="info-item">
          <span class="label">路由</span>
          <span class="value">Vue Router 4</span>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.about {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: calc(100vh - 80px);
  padding: 2rem;
}

.card {
  background: rgba(255, 255, 255, 0.03);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 24px;
  padding: 3rem 4rem;
  backdrop-filter: blur(10px);
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.3);
  max-width: 500px;
  width: 100%;
}

h1 {
  font-size: 2rem;
  font-weight: 600;
  background: linear-gradient(135deg, #bd34fe 0%, #41d1ff 100%);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
  margin-bottom: 2rem;
  text-align: center;
}

.info-list {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.info-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 1rem;
  background: rgba(255, 255, 255, 0.02);
  border-radius: 12px;
  border: 1px solid rgba(255, 255, 255, 0.05);
}

.label {
  color: rgba(255, 255, 255, 0.5);
  font-size: 0.9rem;
}

.value {
  color: rgba(255, 255, 255, 0.9);
  font-weight: 500;
}
</style>


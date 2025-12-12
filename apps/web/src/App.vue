<script setup lang="ts">
import { RouterView } from 'vue-router'
import NavBar from './components/NavBar.vue'
import zhCn from 'element-plus/es/locale/lang/zh-cn'
</script>

<template>
  <el-config-provider :locale="zhCn" size="default">
    <div class="h-full flex flex-col text-white overflow-hidden">
      <NavBar />
      <main class="flex-1 overflow-auto">
        <RouterView />
      </main>
    </div>
  </el-config-provider>
</template>

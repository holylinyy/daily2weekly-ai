<script setup lang="ts">
import { SwitchButton } from '@element-plus/icons-vue'
import { getOllamaStatus } from '@/services/system'

const currentUserId = computed(() => localStorage.getItem('userId'))
const ollamaStatus = ref<{ connected: boolean; host: string } | null>(null)

const checkAIStatus = async () => {
  try {
    ollamaStatus.value = await getOllamaStatus()
  } catch (e) {
    ollamaStatus.value = { connected: false, host: '' }
  }
}

onMounted(() => {
  if (currentUserId.value) {
    checkAIStatus()
  }
})

const logout = () => {
  localStorage.removeItem('userId')
  window.location.reload()
}
</script>

<template>
  <nav class="flex justify-between items-center px-8 py-4 bg-black/30 border-b border-white/10 backdrop-blur-md sticky top-0 z-50">
    <div class="flex items-center gap-3">
      <div class="text-xl font-bold bg-gradient-to-r from-[#bd34fe] to-[#41d1ff] bg-clip-text text-transparent">
        Daily2Weekly AI
      </div>
      
      <div 
        v-if="ollamaStatus"
        class="flex items-center gap-1.5 px-2 py-0.5 rounded-full border text-[10px] font-mono transition-colors cursor-help select-none"
        :class="ollamaStatus.connected 
          ? 'bg-green-500/10 border-green-500/20 text-green-400' 
          : 'bg-red-500/10 border-red-500/20 text-red-400'"
        :title="ollamaStatus.connected ? `AI 服务在线 (${ollamaStatus.host})` : 'AI 服务离线，请检查 Ollama 服务'"
      >
        <span class="w-1.5 h-1.5 rounded-full" :class="ollamaStatus.connected ? 'bg-green-500' : 'bg-red-500'"></span>
        {{ ollamaStatus.connected ? 'AI ONLINE' : 'AI OFFLINE' }}
      </div>
    </div>

    <div class="flex gap-1 items-center">
      <RouterLink to="/" class="nav-link" active-class="active">日报</RouterLink>
      <RouterLink to="/weekly" class="nav-link" active-class="active">周报</RouterLink>
      <RouterLink to="/tags" class="nav-link" active-class="active">标签</RouterLink>
      <div v-if="currentUserId" class="flex items-center gap-3 ml-4 pl-4 border-l border-white/20">
        <span class="text-white/50 text-sm">{{ currentUserId }}</span>
        <el-button size="small" :icon="SwitchButton" @click="logout">
          切换用户
        </el-button>
      </div>
    </div>
  </nav>
</template>

<style scoped>
.nav-link {
  padding: 8px 16px;
  border-radius: 8px;
  color: rgba(255, 255, 255, 0.6);
  font-weight: 500;
  transition: all 0.2s;
}

.nav-link:hover {
  color: rgba(255, 255, 255, 0.9);
  background: rgba(255, 255, 255, 0.05);
}

.nav-link.active {
  color: #fff;
  background: rgba(100, 108, 255, 0.2);
}
</style>


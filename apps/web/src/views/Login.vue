<script setup lang="ts">
const userId = ref('')
const router = useRouter()

const login = () => {
  if (!userId.value.trim()) return
  localStorage.setItem('userId', userId.value.trim())
  router.push('/')
}
</script>

<template>
  <div class="h-screen flex-center bg-[radial-gradient(ellipse_80%_50%_at_50%_-20%,rgba(120,119,198,0.3),transparent)]">
    <div class="card-glass p-12 text-center w-full max-w-400px">
      <h1 class="text-3xl font-bold mb-2 bg-gradient-to-br from-[#bd34fe] to-[#41d1ff] bg-clip-text text-transparent">
        Daily2Weekly AI
      </h1>
      <p class="text-white/60 mb-8">请输入您的用户编号以继续</p>
      
      <div class="flex flex-col gap-4">
        <input 
          v-model="userId" 
          type="text" 
          placeholder="例如: user_001"
          class="input-glass text-center"
          @keyup.enter="login"
        />
        <button @click="login" :disabled="!userId.trim()" class="btn-primary">
          进入系统
        </button>
      </div>
    </div>
  </div>
</template>

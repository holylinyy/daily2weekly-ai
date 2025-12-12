<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted, watch } from 'vue'
import { useRouter } from 'vue-router'
import { getWeeklies, getWeeklyGenerateStreamUrl } from '@/services/weekly'
import type { Weekly } from '@/types/daily'
import { ElMessage } from 'element-plus'
import { Document, RefreshRight } from '@element-plus/icons-vue'
import MarkdownIt from 'markdown-it'
import dayjs from 'dayjs'

const router = useRouter()

// --- State ---
const currentDate = ref(new Date()) // 当前选定周的某一天（默认为今天）
const currentWeekly = ref<Weekly | null>(null)
const historyList = ref<Weekly[]>([])
const loading = ref(false)
const generating = ref(false)
const streamContent = ref('') // 生成时的临时内容
const error = ref('')
const status = ref('')

// markdown 解析器
const md = new MarkdownIt({
  html: true,
  breaks: true,
  linkify: true
})

// --- Computed ---
const weekRange = computed(() => {
  const now = dayjs(currentDate.value)
  const day = now.day()
  const diff = now.date() - day + (day === 0 ? -6 : 1)
  const monday = now.date(diff)
  const sunday = monday.add(6, 'day')
  
  return {
    start: monday.toDate(),
    end: sunday.toDate(),
    startStr: monday.format('YYYY-MM-DD'),
    endStr: sunday.format('YYYY-MM-DD')
  }
})

// 计算渲染后的 HTML
const renderedContent = computed(() => {
  if (generating.value) {
    return md.render(streamContent.value)
  }
  if (currentWeekly.value?.content) {
    return md.render(currentWeekly.value.content)
  }
  return ''
})

// --- Actions ---
const fetchHistory = async () => {
  try {
    const res = await getWeeklies({ limit: 50 })
    historyList.value = res || []
  } catch (e) {
    console.error('获取历史周报失败', e)
  }
}

const fetchWeekly = async () => {
  const targetDate = weekRange.value.startStr
  loading.value = true
  currentWeekly.value = null
  error.value = ''
  
  try {
    const res = await getWeeklies({ startDate: targetDate })
    // 防止竞态条件：如果请求返回时，当前选中的日期已经变了，就丢弃结果
    if (weekRange.value.startStr !== targetDate) {
      return
    }

    if (res && res.length > 0) {
      currentWeekly.value = res[0]
      // 检查状态，如果是 pending，可能之前的生成中断了，或者需要重新生成
      if (currentWeekly.value.status === 'pending') {
         // Optionally handle pending state
      }
    }
  } catch (e) {
    if (weekRange.value.startStr === targetDate) {
      ElMessage.error('获取周报失败')
    }
  } finally {
    if (weekRange.value.startStr === targetDate) {
      loading.value = false
    }
  }
}

const selectFromHistory = (weekly: Weekly) => {
  if (generating.value) return
  const start = dayjs(weekly.startDate)
  if (start.isValid()) {
    currentDate.value = start.toDate()
    // 移除手动赋值，完全依赖 watch -> fetchWeekly，避免状态不一致
    // currentWeekly.value = weekly 
  }
}

const prevWeek = () => {
  if (generating.value) return
  currentDate.value = dayjs(currentDate.value).subtract(7, 'day').toDate()
}

const nextWeek = () => {
  if (generating.value) return
  currentDate.value = dayjs(currentDate.value).add(7, 'day').toDate()
}

const goToday = () => {
  if (generating.value) return
  currentDate.value = new Date()
}

// 监听日期变化重新获取
watch(() => weekRange.value.startStr, () => {
  fetchWeekly()
})

let eventSource: EventSource | null = null

const closeConnection = () => {
  if (eventSource) {
    eventSource.close()
    eventSource = null
  }
}

const generateReport = async () => {
  const userId = localStorage.getItem('userId')
  if (!userId) {
     router.push('/login')
     return
  }

  generating.value = true
  streamContent.value = ''
  error.value = ''
  status.value = '正在连接 AI 服务...'
  
  // Create temporary weekly object for UI updates if none exists
  if (!currentWeekly.value) {
      currentWeekly.value = {
        id: 'temp',
        userId,
        startDate: weekRange.value.startStr,
        endDate: weekRange.value.endStr,
        status: 'pending',
        content: '',
        createdAt: dayjs().toISOString()
      }
  } else {
      currentWeekly.value.status = 'pending'
  }

  const url = getWeeklyGenerateStreamUrl(userId, weekRange.value.startStr)
  
  try {
      eventSource = new EventSource(url)

      eventSource.onopen = () => {
        status.value = 'AI 正在思考中...'
      }

      eventSource.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data)
          
          if (data.error) {
            error.value = data.error
            status.value = '生成出错'
            if (currentWeekly.value) currentWeekly.value.status = 'failed'
            closeConnection()
            generating.value = false
            return
          }

          if (data.content) {
            streamContent.value += data.content
            if (currentWeekly.value) currentWeekly.value.content = streamContent.value
          }

          if (data.done) {
            status.value = '生成完成'
            if (currentWeekly.value) currentWeekly.value.status = 'completed'
            closeConnection()
            generating.value = false
            ElMessage.success('周报生成完成')
            fetchHistory() // 刷新列表
          }
        } catch (e) {
          console.error(e)
        }
      }

      eventSource.onerror = (err) => {
        console.error('SSE Error:', err)
        if (generating.value && !streamContent.value) {
             error.value = '连接中断或服务异常'
        }
        if (currentWeekly.value) currentWeekly.value.status = 'failed'
        closeConnection()
        generating.value = false
      }
  } catch (e) {
      console.error(e)
      generating.value = false
      error.value = '启动生成失败'
  }
}

onMounted(() => {
  fetchHistory()
  fetchWeekly()
})

onUnmounted(() => {
  closeConnection()
})
</script>

<template>
  <div class="h-[calc(100vh-80px)] p-4 md:p-8 max-w-[1400px] mx-auto flex gap-6">
    
    <!-- 左侧：历史列表 -->
    <div class="w-64 flex-shrink-0 flex flex-col gap-4 bg-[#1e1e1e] rounded-xl border border-white/10 p-4">
      <div class="flex items-center justify-between text-white/50 text-xs uppercase font-bold tracking-wider mb-2">
        <span>历史周报</span>
        <el-button link :icon="RefreshRight" class="!text-white/30 hover:!text-white/80" @click="fetchHistory" />
      </div>
      
      <div class="flex-1 overflow-y-auto space-y-2 pr-2 custom-scrollbar">
        <div 
          v-for="item in historyList" 
          :key="item.id"
          class="p-3 rounded-lg border cursor-pointer transition-all group"
          :class="[
            item.startDate === weekRange.startStr 
              ? 'bg-white/10 border-white/20' 
              : 'bg-transparent border-transparent hover:bg-white/5 hover:border-white/5'
          ]"
          @click="selectFromHistory(item)"
        >
          <div class="flex items-center gap-2 mb-1">
            <el-icon :class="item.startDate === weekRange.startStr ? 'text-[#41d1ff]' : 'text-white/30'"><Document /></el-icon>
            <span class="text-sm font-medium text-white/90">
              {{ dayjs(item.startDate).format('MM.DD') }} - {{ dayjs(item.endDate).format('MM.DD') }}
            </span>
          </div>
          <div class="text-xs text-white/40 pl-6 truncate">
            {{ item.status === 'completed' ? (item.content.slice(0, 20) + '...') : '生成失败/进行中' }}
          </div>
        </div>

        <div v-if="historyList.length === 0" class="text-center text-white/20 text-xs py-10">
          暂无历史周报
        </div>
      </div>
    </div>

    <!-- 右侧：内容区域 -->
    <div class="flex-1 min-w-0 flex flex-col gap-6">
      
      <!-- Header / Nav -->
      <header class="flex flex-col md:flex-row justify-between items-center gap-4 bg-[#1e1e1e] p-4 rounded-xl border border-white/10 shadow-lg shrink-0">
        <div class="flex items-center gap-4">
            <button class="btn-icon" @click="prevWeek" :disabled="generating">
                 &lt; 
            </button>
            <div class="flex flex-col items-center">
                <span class="text-white font-medium text-lg">
                    {{ weekRange.startStr }} ~ {{ weekRange.endStr }}
                </span>
                <span v-if="new Date().toDateString() === currentDate.toDateString()" class="text-xs text-[#41d1ff]">本周</span>
            </div>
            <button class="btn-icon" @click="nextWeek" :disabled="generating">
                 &gt; 
            </button>
             <button class="text-xs text-white/50 hover:text-white transition-colors" @click="goToday" :disabled="generating">
                回今天
            </button>
        </div>

        <div class="flex items-center gap-3">
            <button 
              v-if="!generating"
              @click="generateReport" 
              class="btn-secondary"
            >
              {{ currentWeekly ? '重新生成' : '生成周报' }}
            </button>
            <div v-else class="flex items-center gap-2 text-[#41d1ff] text-sm">
                <span class="w-2 h-2 rounded-full bg-current animate-pulse"></span>
                Generating...
            </div>
        </div>
      </header>

      <!-- Content Area -->
      <div class="flex-1 min-h-0 relative">
        <div v-if="loading" class="absolute inset-0 flex items-center justify-center text-white/50 bg-[#1e1e1e]/50 backdrop-blur-sm z-10 rounded-xl">
            加载中...
        </div>

        <div v-else-if="error" class="bg-red-500/10 border border-red-500/20 text-red-500 p-4 rounded-lg text-center">
            {{ error }}
        </div>

        <div v-else-if="!currentWeekly && !generating" class="h-full flex flex-col items-center justify-center text-white/30 border border-dashed border-white/10 rounded-xl bg-[#1e1e1e]">
            <p>本周暂无周报</p>
            <p class="text-sm mt-2">点击上方按钮生成</p>
        </div>

        <div v-else class="h-full bg-[#1e1e1e] rounded-xl shadow-2xl overflow-hidden border border-white/10 flex flex-col">
          <!-- Status Bar if generating or finished -->
          <div class="bg-[#2d2d2d] px-4 py-3 flex items-center justify-between border-b border-[#333] shrink-0">
            <div class="flex gap-1.5 mr-4">
              <span class="w-3 h-3 rounded-full bg-[#ff5f56]"></span>
              <span class="w-3 h-3 rounded-full bg-[#ffbd2e]"></span>
              <span class="w-3 h-3 rounded-full bg-[#27c93f]"></span>
            </div>
            <span class="text-[#888] text-xs font-mono">
                Status: {{ generating ? status : (currentWeekly?.status === 'completed' ? 'Completed' : 'Pending/Failed') }}
            </span>
          </div>
          
          <!-- Markdown Content -->
          <div class="flex-1 p-6 overflow-y-auto font-mono bg-[#1e1e1e] custom-scrollbar">
            <div class="markdown-body">
              <span v-html="renderedContent"></span><span v-if="generating" class="cursor">|</span>
            </div>
            
            <div v-if="currentWeekly?.status === 'failed' && !generating" class="mt-8 text-center text-red-400 text-sm">
                周报生成失败，请重试
            </div>
          </div>
        </div>
      </div>

    </div>
  </div>
</template>

<style scoped>
.btn-icon {
    @apply w-8 h-8 flex items-center justify-center rounded-full bg-white/5 hover:bg-white/10 text-white transition-colors disabled:opacity-50 disabled:cursor-not-allowed;
}

.markdown-body {
  @apply text-[#d4d4d4] leading-relaxed text-sm;
}

/* Custom Scrollbar */
.custom-scrollbar::-webkit-scrollbar {
  width: 6px;
}
.custom-scrollbar::-webkit-scrollbar-track {
  background: rgba(255, 255, 255, 0.05);
}
.custom-scrollbar::-webkit-scrollbar-thumb {
  background: rgba(255, 255, 255, 0.1);
  border-radius: 3px;
}
.custom-scrollbar::-webkit-scrollbar-thumb:hover {
  background: rgba(255, 255, 255, 0.2);
}

/* Markdown Styles */
:deep(h1), :deep(h2), :deep(h3) {
  @apply text-white mt-6 mb-2 first:mt-0 font-bold;
}

:deep(h1) { @apply text-2xl border-b border-white/10 pb-2; }
:deep(h2) { @apply text-xl; }
:deep(h3) { @apply text-lg; }

:deep(p) {
  @apply mb-4;
}

:deep(ul), :deep(ol) {
  @apply pl-6 mb-4;
}

:deep(li) {
  @apply mb-1 list-disc;
}

:deep(strong) {
  @apply text-white font-bold;
}

:deep(code) {
  @apply bg-white/10 px-1.5 py-0.5 rounded text-sm font-mono text-[#41d1ff];
}

:deep(pre) {
  @apply bg-[#111] p-4 rounded-lg overflow-x-auto mb-4 border border-white/10;
}

:deep(pre code) {
  @apply bg-transparent p-0 text-gray-300;
}

:deep(blockquote) {
  @apply border-l-4 border-[#41d1ff] pl-4 text-[#888] ml-0 bg-white/5 py-2 pr-2 rounded-r;
}

:deep(a) {
    @apply text-[#41d1ff] hover:underline;
}

.cursor {
  display: inline-block;
  width: 2px;
  height: 1.2em;
  background: #fff;
  vertical-align: text-bottom;
  animation: blink 1s step-end infinite;
  margin-left: 2px;
}

@keyframes blink {
  0%, 100% { opacity: 1; }
  50% { opacity: 0; }
}
</style>

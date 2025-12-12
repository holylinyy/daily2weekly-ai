<script setup lang="ts">
import { Plus } from '@element-plus/icons-vue'
import { getDailies, deleteDaily } from '@/services/daily'
import { getTags } from '@/services/tags'
import type { Daily, Tag } from '@/types/daily'
import DailyCalendar from './components/DailyCalendar.vue'
import DailyList from './components/DailyList.vue'
import DailyFormDialog from './components/DailyFormDialog.vue'
import dayjs from 'dayjs'

// 状态
const calendarValue = ref(new Date())

// const selectedDate = ref(new Date().toISOString().split('T')[0])
const selectedDate = computed(() => {
  return dayjs(calendarValue.value).format('YYYY-MM-DD')
})
const allDailies = ref<Daily[]>([])
const tags = ref<Tag[]>([])
const loading = ref(false)

// 弹窗状态
const dialogVisible = ref(false)
const editingDaily = ref<Daily | null>(null)

// 当天的日报记录
const dailiesOfDay = computed(() => {
  return allDailies.value
    .filter(d => d.date === selectedDate.value)
    .sort((a, b) => a.inputTime.localeCompare(b.inputTime))
})

// 提取历史标题
const historyTitles = computed(() => {
  const titles = new Set<string>()
  allDailies.value.forEach(d => {
    if (d.title) titles.add(d.title)
  })
  return Array.from(titles)
})

// 加载数据
const fetchData = async () => {
  loading.value = true
  try {
    const [dailiesData, tagsData] = await Promise.all([
      getDailies(),
      getTags()
    ])
    allDailies.value = dailiesData
    tags.value = tagsData
  } catch (error) {
    // Error is handled by request util
  } finally {
    loading.value = false
  }
}

// 打开新增弹窗
const handleAdd = () => {
  editingDaily.value = null
  dialogVisible.value = true
}

// 打开编辑弹窗
const handleEdit = (daily: Daily) => {
  editingDaily.value = daily
  dialogVisible.value = true
}

// 删除日报
const handleDelete = async (id: string) => {
  try {
    await deleteDaily(id)
    ElMessage.success('删除成功')
    await fetchData()
  } catch (error) {
    // Error handled by request util
  }
}

onMounted(fetchData)
</script>

<template>
  <div class="p-6">
    <div class="max-w-7xl mx-auto">
      <!-- 顶部标题 -->
      <header class="mb-6 flex justify-between items-center">
        <h1 class="text-3xl font-bold bg-gradient-to-r from-[#646cff] to-[#bd34fe] bg-clip-text text-transparent">
          日报记录
        </h1>
        <div class="flex gap-3">
          <el-button type="primary" :icon="Plus" @click="handleAdd">
            添加记录
          </el-button>
        </div>
      </header>

      <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div class="lg:col-span-6">
          <DailyCalendar v-model="calendarValue" :dailies="allDailies" />
        </div>

        <div class="lg:col-span-6">
          <DailyList
            :dailies="dailiesOfDay"
            :tags="tags"
            :selected-date="selectedDate"
            :loading="loading"
            @add="handleAdd"
            @edit="handleEdit"
            @delete="handleDelete"
          />
        </div>
      </div>

      <!-- 新增/编辑弹窗 -->
      <DailyFormDialog
        v-model:visible="dialogVisible"
        :tags="tags"
        :selected-date="selectedDate"
        :editing-daily="editingDaily"
        :history-titles="historyTitles"
        @saved="fetchData"
      />
    </div>
  </div>
</template>


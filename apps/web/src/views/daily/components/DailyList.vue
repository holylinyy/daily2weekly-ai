<script setup lang="ts">
import { Plus } from '@element-plus/icons-vue'
import type { Daily, Tag } from '@/types/daily'
import dayjs from 'dayjs'
import DailyItem from './DailyItem.vue'

defineProps<{
  dailies: Daily[]
  tags: Tag[]
  selectedDate: string
  loading: boolean
}>()

const emit = defineEmits<{
  add: []
  edit: [daily: Daily]
  delete: [id: string]
}>()

const expandedIds = ref<string[]>([])

const toggleExpand = (id: string) => {
  const index = expandedIds.value.indexOf(id)
  if (index > -1) {
    expandedIds.value.splice(index, 1)
  } else {
    expandedIds.value.push(id)
  }
}

// 格式化日期显示
const formatDateDisplay = (dateStr: string) => {
  return dayjs(dateStr).format('M月D日 dddd')
}
</script>

<template>
  <div class="bg-white/5 backdrop-blur-sm rounded-2xl border border-white/10 p-5 sticky top-24">
    <div class="flex justify-between items-center mb-4">
      <div>
        <h2 class="text-lg font-semibold text-white">
          {{ formatDateDisplay(selectedDate) }}
        </h2>
        <p class="text-xs text-white/40 mt-0.5">{{ selectedDate }}</p>
      </div>
      <el-button size="small" :icon="Plus" circle @click="emit('add')" />
    </div>

    <div v-if="loading" key="loading" class="text-white/50 text-center py-8">
      加载中...
    </div>
    
    <div v-else-if="dailies.length === 0" key="empty" class="text-white/40 text-center py-8">
      <p class="mb-2">📝</p>
      <p>当天暂无记录</p>
      <el-button class="mt-4" type="primary" size="small" @click="emit('add')">
        添加第一条
      </el-button>
    </div>

    <div v-else key="list" class="space-y-3 max-h-[60vh] overflow-y-auto pr-2">
      <DailyItem
        v-for="daily in dailies"
        :key="daily.id"
        :daily="daily"
        :tags="tags"
        :expanded="expandedIds.includes(daily.id)"
        @toggle="toggleExpand(daily.id)"
        @edit="emit('edit', daily)"
        @delete="emit('delete', daily.id)"
      />
    </div>
  </div>
</template>


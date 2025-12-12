<script setup lang="ts">
import { Warning, Clock, Edit, Delete } from '@element-plus/icons-vue'
import type { Daily, Tag } from '@/types/daily'

const props = defineProps<{
  daily: Daily
  tags: Tag[]
  expanded: boolean
}>()

const emit = defineEmits<{
  toggle: []
  edit: []
  delete: []
}>()

// 获取标签名称
const getTagName = (tagId: string) => {
  return props.tags.find(t => t.id === tagId)?.name || ''
}

// 获取标签颜色
const getTagColor = (tagId: string) => {
  return props.tags.find(t => t.id === tagId)?.color || '#909399'
}
</script>

<template>
  <div 
    class="bg-white/5 rounded-xl p-4 border border-white/10 hover:border-white/20 transition-all cursor-pointer group"
    :class="{ 'bg-white/10': expanded }"
    @click="emit('toggle')"
  >
    <!-- 标题行 -->
    <div class="flex justify-between items-start gap-4">
      <div class="flex-1 min-w-0 flex items-center gap-2">
        <h3 class="text-white/90 font-medium truncate">
          {{ daily.title || (daily.content.length > 20 ? daily.content.slice(0, 20) + '...' : daily.content) }}
        </h3>
        <div class="hidden group-hover:flex items-center opacity-80" @click.stop>
          <el-button link type="primary" :icon="Edit" @click="emit('edit')" />
          <el-popconfirm title="确定删除？" @confirm="emit('delete')">
            <template #reference>
              <el-button link type="danger" :icon="Delete" />
            </template>
          </el-popconfirm>
        </div>
      </div>
      
      <!-- 时间和风险标记 -->
      <div class="flex items-center gap-2 text-xs text-white/50 shrink-0 mt-1">
        <Clock class="w-3 h-3" />
        <span>{{ daily.inputTime }}</span>
        <Warning v-if="daily.hasRisk" class="w-3 h-3 text-amber-400" />
      </div>
    </div>

    <!-- 展开的内容 -->
    <div v-if="expanded" class="mt-4 pt-3 border-t border-white/10" @click.stop>
      <!-- 完整内容 -->
      <div class="text-white/80 text-sm leading-relaxed mb-3 whitespace-pre-wrap">
        {{ daily.content }}
      </div>

      <!-- 标签 -->
      <div v-if="daily.tags && daily.tags.length > 0" class="flex flex-wrap gap-1 mb-3">
        <el-tag 
          v-for="tagId in daily.tags" 
          :key="tagId"
          size="small"
          :color="getTagColor(tagId)"
          effect="dark"
        >
          {{ getTagName(tagId) }}
        </el-tag>
      </div>

      <!-- 备注 -->
      <div v-if="daily.remark" class="text-xs text-white/40 italic border-l-2 border-white/20 pl-2 mb-3">
        {{ daily.remark }}
      </div>

    </div>
  </div>
</template>


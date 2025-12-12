<script setup lang="ts">
import { Plus } from '@element-plus/icons-vue'
import { createDaily, updateDaily } from '@/services/daily'
import type { Daily, Tag, DailyFormData } from '@/types/daily'

const props = defineProps<{
  tags: Tag[]
  selectedDate: string
  editingDaily: Daily | null
  historyTitles?: string[]
}>()

const visible = defineModel<boolean>('visible', { required: true })

const emit = defineEmits<{
  saved: []
}>()

const formData = ref<DailyFormData>({
  title: '',
  content: '',
  tags: [],
  hasRisk: false,
  remark: ''
})

const isTitleManual = ref(false)

// 监听 visible 变化，重置表单
watch(visible, (val) => {
  if (val && !props.editingDaily) {
    formData.value = {
      title: '',
      content: '',
      tags: [],
      hasRisk: false,
      remark: ''
    }
    isTitleManual.value = false
  }
})

// 监听 editingDaily 变化，初始化表单
watch(() => props.editingDaily, (daily) => {
  isTitleManual.value = false // 重置手动标记
  if (daily) {
    formData.value = {
      title: daily.title || '',
      content: daily.content,
      tags: [...(daily.tags || [])],
      hasRisk: daily.hasRisk,
      remark: daily.remark
    }
    // 如果有标题，视为手动设置（或之前保存的），避免自动覆盖（除非我们想在编辑时也自动更新，这里保守一点）
    if (daily.title) {
      isTitleManual.value = true
    }
  } else {
    formData.value = {
      title: '',
      content: '',
      tags: [],
      hasRisk: false,
      remark: ''
    }
  }
}, { immediate: true })

// 自动生成标题
watch(() => formData.value.content, (newVal) => {
  if (!isTitleManual.value && newVal) {
    // 取第一行或前20个字符作为标题
    const firstLine = newVal.split('\n')[0].trim()
    formData.value.title = firstLine.slice(0, 20) + (firstLine.length > 20 ? '...' : '')
  } else if (!isTitleManual.value && !newVal) {
    // 内容清空时，如果标题也是自动生成的，则清空标题
    formData.value.title = ''
  }
})

// 监听标题手动输入
const handleTitleInput = () => {
  isTitleManual.value = true
}

const querySearch = (queryString: string, cb: (results: { value: string }[]) => void) => {
  const titles = props.historyTitles || []
  const results = queryString
    ? titles.filter(t => t.toLowerCase().includes(queryString.toLowerCase()))
    : titles
  cb(results.map(t => ({ value: t })))
}

// 切换标签选中状态
const toggleTag = (tagId: string) => {
  const index = formData.value.tags.indexOf(tagId)
  if (index > -1) {
    formData.value.tags.splice(index, 1)
  } else {
    formData.value.tags.push(tagId)
  }
}

// 保存日报
const saveDaily = async () => {
  if (!formData.value.content.trim()) {
    ElMessage.warning('请输入工作内容')
    return
  }
  
  try {
    const data = {
      ...formData.value,
      date: props.selectedDate
    }

    if (props.editingDaily) {
      // 编辑
      await updateDaily(props.editingDaily.id, data)
      ElMessage.success('更新成功')
    } else {
      // 新增
      await createDaily(data)
      ElMessage.success('添加成功')
    }
    
    visible.value = false
    emit('saved')
  } catch (error) {
    // Error handled by request util
  }
}
</script>

<template>
  <el-dialog 
    v-model="visible" 
    :title="editingDaily ? '编辑记录' : '添加记录'"
    width="500px"
    destroy-on-close
  >
    <div class="space-y-4">
      <!-- 标题 -->
      <div>
        <label class="block text-sm text-white/70 mb-2">标题</label>
        <el-autocomplete
          v-model="formData.title"
          :fetch-suggestions="querySearch"
          placeholder="请输入标题（可选，默认截取内容）"
          class="w-full"
          @input="handleTitleInput"
          @select="handleTitleInput"
        />
      </div>

      <!-- 工作内容 -->
      <div>
        <label class="block text-sm text-white/70 mb-2">工作内容 *</label>
        <el-input
          v-model="formData.content"
          type="textarea"
          :rows="4"
          placeholder="今天做了什么..."
        />
      </div>

      <!-- 标签选择 -->
      <div>
        <label class="block text-sm text-white/70 mb-2">标签</label>
        <div class="flex flex-wrap gap-2">
          <el-tag
            v-for="tag in tags"
            :key="tag.id"
            :color="formData.tags.includes(tag.id) ? tag.color : 'transparent'"
            :effect="formData.tags.includes(tag.id) ? 'dark' : 'plain'"
            class="cursor-pointer transition-all"
            :style="{ 
              borderColor: tag.color,
              color: formData.tags.includes(tag.id) ? '#fff' : tag.color 
            }"
            @click="toggleTag(tag.id)"
          >
            {{ tag.name }}
          </el-tag>
          <RouterLink to="/tags" class="text-xs text-white/40 hover:text-white/60 flex items-center gap-1">
            <Plus class="w-3 h-3" /> 管理标签
          </RouterLink>
        </div>
      </div>

      <!-- 是否有风险 -->
      <div class="flex items-center gap-3">
        <el-switch v-model="formData.hasRisk" active-color="#f59e0b" />
        <span class="text-sm text-white/70">标记为有风险</span>
      </div>

      <!-- 备注 -->
      <div>
        <label class="block text-sm text-white/70 mb-2">备注</label>
        <el-input
          v-model="formData.remark"
          type="textarea"
          :rows="2"
          placeholder="补充说明（可选）"
        />
      </div>
    </div>

    <template #footer>
      <el-button @click="visible = false">取消</el-button>
      <el-button type="primary" @click="saveDaily">
        {{ editingDaily ? '更新' : '添加' }}
      </el-button>
    </template>
  </el-dialog>
</template>


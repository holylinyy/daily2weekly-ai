<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { ElButton, ElInput, ElColorPicker, ElMessage, ElPopconfirm, ElEmpty } from 'element-plus'
import { Plus, Delete, Edit, Check, Close } from '@element-plus/icons-vue'
import { getTags, createTag, updateTag, deleteTag as deleteTagApi } from '@/services/tags'

interface Tag {
  id: string
  name: string
  color: string
}

const tags = ref<Tag[]>([])
const loading = ref(false)

// 新增标签表单
const newTag = ref({ name: '', color: '#409EFF' })
const showAddForm = ref(false)

// 编辑状态
const editingId = ref<string | null>(null)
const editForm = ref({ name: '', color: '' })

// 预设颜色
const presetColors = [
  '#409EFF', // 蓝
  '#67C23A', // 绿
  '#E6A23C', // 橙
  '#F56C6C', // 红
  '#909399', // 灰
  '#BD34FE', // 紫
  '#41D1FF', // 青
  '#FF6B6B', // 粉红
]

// 获取标签列表
const fetchTags = async () => {
  loading.value = true
  try {
    const res = await getTags()
    tags.value = res
  } catch (error) {
    console.error('获取标签失败', error)
  } finally {
    loading.value = false
  }
}

// 添加标签
const addTag = async () => {
  if (!newTag.value.name.trim()) {
    ElMessage.warning('请输入标签名称')
    return
  }
  
  try {
    await createTag(newTag.value)
    ElMessage.success('添加成功')
    newTag.value = { name: '', color: '#409EFF' }
    showAddForm.value = false
    await fetchTags()
  } catch (error) {
    ElMessage.error('添加失败')
  }
}

// 开始编辑
const startEdit = (tag: Tag) => {
  editingId.value = tag.id
  editForm.value = { name: tag.name, color: tag.color }
}

// 取消编辑
const cancelEdit = () => {
  editingId.value = null
}

// 保存编辑
const saveEdit = async (id: string) => {
  if (!editForm.value.name.trim()) {
    ElMessage.warning('标签名称不能为空')
    return
  }
  
  try {
    await updateTag(id, editForm.value)
    ElMessage.success('更新成功')
    editingId.value = null
    await fetchTags()
  } catch (error) {
    ElMessage.error('更新失败')
  }
}

// 删除标签
const deleteTag = async (id: string) => {
  try {
    await deleteTagApi(id)
    ElMessage.success('删除成功')
    await fetchTags()
  } catch (error) {
    ElMessage.error('删除失败')
  }
}

onMounted(() => {
  fetchTags()
})
</script>

<template>
  <div class="min-h-screen p-6">
    <div class="max-w-2xl mx-auto">
      <!-- 标题 -->
      <header class="mb-8 flex justify-between items-center">
        <div>
          <h1 class="text-3xl font-bold bg-gradient-to-r from-[#646cff] to-[#bd34fe] bg-clip-text text-transparent">
            标签管理
          </h1>
          <p class="text-white/50 mt-2">管理日报的分类标签</p>
        </div>
        <el-button 
          v-if="!showAddForm" 
          type="primary" 
          :icon="Plus" 
          @click="showAddForm = true"
        >
          添加标签
        </el-button>
      </header>

      <!-- 新增表单 -->
      <div 
        v-if="showAddForm" 
        class="bg-white/5 backdrop-blur-sm rounded-2xl border border-white/10 p-6 mb-6"
      >
        <h3 class="text-lg font-medium text-white mb-4">新建标签</h3>
        <div class="flex flex-col sm:flex-row gap-4">
          <el-input 
            v-model="newTag.name" 
            placeholder="标签名称" 
            class="flex-1"
            @keyup.enter="addTag"
          />
          <el-color-picker 
            v-model="newTag.color" 
            :predefine="presetColors"
            show-alpha
          />
          <div class="flex gap-2">
            <el-button type="primary" @click="addTag">添加</el-button>
            <el-button @click="showAddForm = false">取消</el-button>
          </div>
        </div>
        
        <!-- 快速选色 -->
        <div class="mt-4 flex gap-2">
          <span class="text-xs text-white/40">快速选色：</span>
          <button 
            v-for="color in presetColors" 
            :key="color"
            class="w-6 h-6 rounded-full border-2 transition-transform hover:scale-110"
            :style="{ 
              backgroundColor: color,
              borderColor: newTag.color === color ? '#fff' : 'transparent'
            }"
            @click="newTag.color = color"
          ></button>
        </div>
      </div>

      <!-- 标签列表 -->
      <div class="bg-white/5 backdrop-blur-sm rounded-2xl border border-white/10 overflow-hidden">
        <div v-if="loading" class="text-white/50 text-center py-12">
          加载中...
        </div>

        <el-empty v-else-if="tags.length === 0" description="暂无标签" class="py-12">
          <el-button type="primary" @click="showAddForm = true">创建第一个标签</el-button>
        </el-empty>

        <div v-else class="divide-y divide-white/5">
          <div 
            v-for="tag in tags" 
            :key="tag.id"
            class="flex items-center gap-4 p-4 hover:bg-white/5 transition-colors"
          >
            <!-- 颜色标记 -->
            <div 
              class="w-4 h-4 rounded-full flex-shrink-0"
              :style="{ backgroundColor: tag.color }"
            ></div>

            <!-- 名称（正常状态 / 编辑状态） -->
            <template v-if="editingId === tag.id">
              <el-input 
                v-model="editForm.name" 
                size="small" 
                class="flex-1"
                @keyup.enter="saveEdit(tag.id)"
              />
              <el-color-picker 
                v-model="editForm.color" 
                size="small"
                :predefine="presetColors"
              />
              <el-button :icon="Check" size="small" type="success" circle @click="saveEdit(tag.id)" />
              <el-button :icon="Close" size="small" circle @click="cancelEdit" />
            </template>

            <template v-else>
              <span class="flex-1 text-white/90">{{ tag.name }}</span>
              <el-button :icon="Edit" size="small" text @click="startEdit(tag)" />
              <el-popconfirm 
                title="删除后，已使用该标签的日报将解除关联" 
                confirm-button-text="确定"
                cancel-button-text="取消"
                @confirm="deleteTag(tag.id)"
              >
                <template #reference>
                  <el-button :icon="Delete" size="small" text type="danger" />
                </template>
              </el-popconfirm>
            </template>
          </div>
        </div>
      </div>

      <!-- 预设标签建议 -->
      <div class="mt-8 bg-white/3 rounded-xl p-5 border border-white/5">
        <h4 class="text-sm font-medium text-white/70 mb-3">💡 常用标签建议</h4>
        <div class="flex flex-wrap gap-2">
          <span 
            v-for="(item, index) in [
              { name: '需求', color: '#409EFF' },
              { name: '临时需求', color: '#E6A23C' },
              { name: '会议', color: '#67C23A' },
              { name: '咨询', color: '#BD34FE' },
              { name: 'Bug修复', color: '#F56C6C' },
              { name: '学习', color: '#41D1FF' },
              { name: '文档', color: '#909399' },
            ]"
            :key="index"
            class="px-3 py-1.5 rounded-full text-xs cursor-pointer transition-all hover:opacity-80"
            :style="{ 
              backgroundColor: item.color + '20',
              color: item.color,
              border: `1px solid ${item.color}40`
            }"
            @click="newTag = { ...item }; showAddForm = true"
          >
            + {{ item.name }}
          </span>
        </div>
      </div>
    </div>
  </div>
</template>


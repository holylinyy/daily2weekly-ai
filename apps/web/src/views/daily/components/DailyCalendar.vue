<script setup lang="ts">
import type { Daily } from '@/types/daily'

const props = defineProps<{
  dailies: Daily[]
}>()

const calendarValue = defineModel<Date>('modelValue', { required: true })

// 判断某天是否有记录
const hasRecordOnDate = (date: string) => {
  return props.dailies.some(d => d.date === date)
}

// 获取某天的记录数
const getRecordCount = (date: string) => {
  return props.dailies.filter(d => d.date === date).length
}
</script>

<template>
  <div class="bg-white/5 backdrop-blur-sm rounded-2xl border border-white/10 p-4 overflow-hidden">
    <el-calendar v-model="calendarValue">
      <template #date-cell="{ data }">
        <div 
          class="h-full flex flex-col items-center justify-center relative cursor-pointer"
          :class="{ 'text-[#646cff] font-bold': hasRecordOnDate(data.day) }"
        >
          <span>{{ data.day.split('-')[2] }}</span>
          <div v-if="hasRecordOnDate(data.day)" class="flex gap-0.5 mt-1">
            <span 
              v-for="n in Math.min(getRecordCount(data.day), 5)" 
              :key="n"
              class="w-1.5 h-1.5 rounded-full bg-[#646cff]"
            ></span>
          </div>
        </div>
      </template>
    </el-calendar>
  </div>
</template>

<style scoped>
/* 日历整体 */
:deep(.el-calendar) {
  --el-calendar-border: rgba(255, 255, 255, 0.1);
  background: transparent !important;
}

/* 日历头部 */
:deep(.el-calendar__header) {
  padding: 16px 20px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
  background: rgba(255, 255, 255, 0.02);
}

:deep(.el-calendar__title) {
  color: #fff;
  font-weight: 600;
  font-size: 1.1rem;
}

/* 头部按钮组 */
:deep(.el-calendar__button-group) {
  display: flex;
  gap: 4px;
}

:deep(.el-calendar__button-group .el-button-group) {
  display: flex;
  gap: 4px;
}

:deep(.el-calendar__button-group .el-button) {
  background: rgba(255, 255, 255, 0.08) !important;
  border: 1px solid rgba(255, 255, 255, 0.15) !important;
  color: rgba(255, 255, 255, 0.8) !important;
  border-radius: 6px !important;
  padding: 6px 14px !important;
  font-size: 13px !important;
  transition: all 0.2s;
}

:deep(.el-calendar__button-group .el-button:hover) {
  background: rgba(255, 255, 255, 0.15) !important;
  color: #fff !important;
}

/* 日历主体 */
:deep(.el-calendar__body) {
  padding: 16px;
}

/* 星期标题行 */
:deep(.el-calendar-table thead th) {
  color: rgba(255, 255, 255, 0.6);
  font-weight: 600;
  font-size: 13px;
  padding: 12px 0;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

/* 日期单元格 */
:deep(.el-calendar-table td) {
  border: none !important;
}

:deep(.el-calendar-table .el-calendar-day) {
  height: 80px !important;
  padding: 8px;
  border-radius: 12px;
  margin: 3px;
  transition: all 0.2s;
  background: rgba(255, 255, 255, 0.02);
  border: 1px solid transparent;
}

:deep(.el-calendar-table .el-calendar-day:hover) {
  background: rgba(255, 255, 255, 0.06);
  border-color: rgba(255, 255, 255, 0.1);
}

/* 选中日期 */
:deep(.el-calendar-table td.is-selected .el-calendar-day) {
  background: rgba(100, 108, 255, 0.2) !important;
  border-color: rgba(100, 108, 255, 0.4) !important;
}

/* 今天 */
:deep(.el-calendar-table td.is-today .el-calendar-day) {
  border: 2px solid #646cff !important;
  background: rgba(100, 108, 255, 0.1);
}

/* 非当月日期 */
:deep(.el-calendar-table .prev .el-calendar-day),
:deep(.el-calendar-table .next .el-calendar-day) {
  opacity: 0.3;
}

:deep(.el-calendar-table .prev),
:deep(.el-calendar-table .next) {
  color: rgba(255, 255, 255, 0.25);
}

/* 当月日期文字颜色 */
:deep(.el-calendar-table .current) {
  color: rgba(255, 255, 255, 0.85);
}
</style>


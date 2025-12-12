import schedule from 'node-schedule'
import dayjs from 'dayjs'
import { DailyModel, WeeklyModel } from '../db.js'
import { ollamaService } from './ollama.js'
import { logger } from '../utils/logger.js'

// 获取本周的日期范围（假设周一为一周开始）
function getWeekRange(date?: Date | string) {
  const now = date ? dayjs(date) : dayjs()
  
  const day = now.day()
  const diff = now.date() - day + (day === 0 ? -6 : 1) // adjust when day is sunday
  const monday = now.date(diff)
  const sunday = monday.add(6, 'day')
  
  return {
    start: monday.format('YYYY-MM-DD'),
    end: sunday.format('YYYY-MM-DD')
  }
}

export const generateWeeklyReportTask = async () => {
  logger.info('🤖 Starting weekly report generation task...')
  
  const { start, end } = getWeekRange()
  const userIds = await DailyModel.getAllUserIds()

  logger.info(`👥 Found ${userIds.length} users to process.`)

  for (const userId of userIds) {
    try {
      // 1. 检查本周是否已经生成过（且成功）
      const existing = await WeeklyModel.findOne({ userId, startDate: start, endDate: end })

      if (existing && existing.status === 'completed') {
        logger.info(`✅ Weekly report for user ${userId} already exists.`)
        continue
      }

      // 2. 获取本周日报
      const dailies = await DailyModel.findBetween(userId, start, end)

      if (dailies.length === 0) {
        logger.info(`⚠️ No dailies found for user ${userId}. Skipping.`)
        continue
      }

      // 3. 创建或更新 Weekly 记录状态为 pending
      let weekly = existing
      if (!weekly) {
        weekly = await WeeklyModel.create({
          userId,
          startDate: start,
          endDate: end,
          status: 'pending'
        })
      } else {
        await WeeklyModel.updateStatus(weekly.id, 'pending')
      }

      // 4. 调用 AI 生成
      const dailyContents = dailies.map(d => `${d.date}: ${d.content}`)
      logger.info(`Sending ${dailyContents.length} daily records for user ${userId}...`)
      
      const reportContent = await ollamaService.generateWeeklyReport(dailyContents)

      // 5. 保存结果
      await WeeklyModel.updateStatus(weekly!.id, 'completed', reportContent)

      logger.info(`✨ Weekly report for user ${userId} generated successfully!`)

    } catch (error) {
      logger.error(`❌ Failed to generate weekly report for user ${userId}:`, error)
      // 尝试更新状态为 failed
      try {
        const existing = await WeeklyModel.findOne({ userId, startDate: start, endDate: end })
        if (existing) {
          await WeeklyModel.updateStatus(existing.id, 'failed')
        }
      } catch (e) { /* ignore */ }
    }
  }
}

export const initScheduler = () => {
  // 每周五下午 17:00 执行 (0 17 * * 5)
  logger.info('⏰ Scheduler initialized. Task scheduled for Friday 17:00.')
  
  schedule.scheduleJob('0 17 * * 5', () => {
    generateWeeklyReportTask()
  })
}

import Router from '@koa/router'
import { Context } from 'koa'
import { PassThrough } from 'stream'
import { WeeklyModel, DailyModel, TagModel } from '../db.js'
import { ollamaService } from '../services/ollama.js'
import dayjs from 'dayjs'
import { EventEmitter } from 'events'
import { logger } from '../utils/logger.js'

const router = new Router()
const generationEvents = new EventEmitter()
// Increase limit just in case multiple tabs/refreshes listen
generationEvents.setMaxListeners(50)

// Store active generation state: content so far, and whether it's running
interface ActiveTask {
  content: string
  timestamp: number
}
const activeTasks = new Map<string, ActiveTask>()

// Helper to get user ID
const getUserId = (ctx: Context) => {
  const userId = ctx.get('X-User-ID') || ctx.query.userId as string
  if (!userId) {
    ctx.throw(401, 'User ID is required')
  }
  return userId
}

// === Weeklies API ===
router.get('/api/weeklies', async (ctx) => {
  const userId = getUserId(ctx)
  const { startDate, limit } = ctx.query

  try {
    if (startDate) {
        const weeklies = await WeeklyModel.findAll({ userId, limit: 100 })
        const match = weeklies.find(w => w.startDate === startDate)
        ctx.body = match ? [match] : []
    } else {
        const queryLimit = limit ? parseInt(limit as string) : 10
        const weeklies = await WeeklyModel.findAll({ userId, limit: queryLimit })
        ctx.body = weeklies
    }
  } catch (error) {
    logger.error('Failed to fetch weeklies', error)
    ctx.status = 500
    ctx.body = { error: 'Failed to fetch weeklies' }
  }
})

router.post('/api/weeklies/generate', async (ctx) => {
  ctx.body = { message: 'Use stream API for generation' }
})

// Background Generation Logic
const generateWeeklyReportInBackground = async (
  userId: string,
  start: string,
  end: string,
  weeklyId: string,
  dailyContents: string[],
  taskKey: string
) => {
  try {
    logger.info(`[Weekly] Starting background generation for ${taskKey}`)
    
    // Initialize task state
    activeTasks.set(taskKey, { content: '', timestamp: Date.now() })

    const ollamaStream = await ollamaService.generateWeeklyReportStream(dailyContents)
    
    let fullContent = ''

    ollamaStream.on('data', (chunk) => {
      const lines = chunk.toString().split('\n').filter((l: string) => l.trim())
      
      for (const line of lines) {
        try {
          const json = JSON.parse(line)
          if (json.message && json.message.content) {
            const content = json.message.content
            fullContent += content
            
            // Update active task state
            const task = activeTasks.get(taskKey)
            if (task) task.content = fullContent
            
            // Emit event for listeners
            generationEvents.emit(`${taskKey}:data`, content)
          }
          
          if (json.done) {
            logger.info(`[Weekly] Generation completed for ${taskKey}`)
            WeeklyModel.updateStatus(weeklyId, 'completed', fullContent)
            generationEvents.emit(`${taskKey}:done`)
            activeTasks.delete(taskKey)
          }
        } catch (e) {
          // ignore parsing errors
        }
      }
    })

    ollamaStream.on('end', () => {
       // Just in case 'done' in json wasn't caught or stream ended differently
       // We rely on the json.done for the official completion signal usually, 
       // but here we ensure cleanup if stream closes naturally.
       // However, to avoid race with json.done, we check if task is still active.
       if (activeTasks.has(taskKey)) {
           // If we are here, it means stream ended but maybe we didn't get json.done?
           // Or simply cleanup.
           // Let's assume valid completion if we have content.
           if (fullContent.length > 0) {
              WeeklyModel.updateStatus(weeklyId, 'completed', fullContent)
              generationEvents.emit(`${taskKey}:done`)
           }
           activeTasks.delete(taskKey)
       }
    })

    ollamaStream.on('error', (err) => {
      logger.error('Ollama stream error:', err)
      WeeklyModel.updateStatus(weeklyId, 'failed')
      generationEvents.emit(`${taskKey}:error`, '生成失败')
      activeTasks.delete(taskKey)
    })

  } catch (error) {
    logger.error('Stream generation failed:', error)
    WeeklyModel.updateStatus(weeklyId, 'failed')
    generationEvents.emit(`${taskKey}:error`, '服务内部错误')
    activeTasks.delete(taskKey)
  }
}

// SSE Stream Generation
router.get('/api/weeklies/generate-stream', async (ctx) => {
  const userId = getUserId(ctx)
  const dateParam = ctx.query.date as string

  // Set SSE headers
  ctx.request.socket.setTimeout(0)
  ctx.req.socket.setNoDelay(true)
  ctx.req.socket.setKeepAlive(true)
  
  ctx.set({
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache',
    'Connection': 'keep-alive',
  })
  
  const stream = new PassThrough()
  ctx.body = stream
  ctx.status = 200

  // Send helper
  const sendData = (data: any) => {
      if (!stream.writable) return
      stream.write(`data: ${JSON.stringify(data)}\n\n`)
  }

  // Get week range based on date param or current date
  const now = dateParam ? dayjs(dateParam) : dayjs()
  if (!now.isValid()) {
      sendData({ error: '无效的日期参数' })
      stream.end()
      return
  }

  const day = now.day()
  const diff = now.date() - day + (day === 0 ? -6 : 1) 
  const monday = now.date(diff)
  const sunday = monday.add(6, 'day')
  
  const start = monday.format('YYYY-MM-DD')
  const end = sunday.format('YYYY-MM-DD')
  
  const taskKey = `${userId}:${start}`

  // 1. Check if we need to start a new task
  if (!activeTasks.has(taskKey)) {
    // Only start if not active.
    // First, gather data.
    try {
        const dailies = await DailyModel.findBetween(userId, start, end)
        
        if (dailies.length === 0) {
            sendData({ error: '本周暂无日报记录' })
            stream.end()
            return
        }

        const tags = await TagModel.findAll({ userId })
        const tagMap = new Map(tags.map(t => [t.id, t.name]))

        const dailyContents = dailies.map(d => {
            const tags = d.tags || []
            const tagNames = tags.map(id => tagMap.get(id) || '').filter(Boolean)
            let text = `${d.date} ${d.inputTime}: ${d.content}`
            if (tagNames.length > 0) text += ` [标签: ${tagNames.join(', ')}]`
            if (d.hasRisk) text += ` [⚠️ 有风险]`
            if (d.remark) text += ` [备注: ${d.remark}]`
            return text
        })
        
        let weekly = await WeeklyModel.findOne({ userId, startDate: start, endDate: end })
        if (!weekly) {
            weekly = await WeeklyModel.create({ userId, startDate: start, endDate: end, status: 'pending' })
        } else {
            await WeeklyModel.updateStatus(weekly.id, 'pending', '')
        }

        // Start background task
        // We do NOT await this.
        generateWeeklyReportInBackground(userId, start, end, weekly.id, dailyContents, taskKey)

    } catch (e) {
        logger.error('Preparation failed', e)
        sendData({ error: '准备数据失败' })
        stream.end()
        return
    }
  }

  // 2. Subscribe to events (whether we started it or it was already running)
  
  // If there is existing content, send it first
  const activeTask = activeTasks.get(taskKey)
  if (activeTask && activeTask.content) {
      sendData({ content: activeTask.content })
  }

  const onData = (content: string) => sendData({ content })
  const onDone = () => {
      sendData({ done: true })
      stream.end()
      cleanup()
  }
  const onError = (msg: string) => {
      sendData({ error: msg })
      stream.end()
      cleanup()
  }

  const cleanup = () => {
      generationEvents.off(`${taskKey}:data`, onData)
      generationEvents.off(`${taskKey}:done`, onDone)
      generationEvents.off(`${taskKey}:error`, onError)
  }

  generationEvents.on(`${taskKey}:data`, onData)
  generationEvents.on(`${taskKey}:done`, onDone)
  generationEvents.on(`${taskKey}:error`, onError)

  // Clean up listener if client disconnects
  ctx.req.on('close', cleanup)
  ctx.req.on('finish', cleanup)
  ctx.req.on('error', cleanup)
})

export default router

import Router from '@koa/router'
import { Context } from 'koa'
import { DailyModel } from '../db.js'
import dayjs from 'dayjs'
import { config } from '../config.js'
import { ollamaService } from '../services/ollama.js'
import { logger } from '../utils/logger.js'

const router = new Router()

// Helper to get user ID
const getUserId = (ctx: Context) => {
  const userId = ctx.get('X-User-ID') || ctx.query.userId as string
  if (!userId) {
    ctx.throw(401, 'User ID is required')
  }
  return userId
}

// API Routes
router.get('/api/hello', (ctx) => {
  ctx.body = {
    message: '欢迎使用 Daily2Weekly AI',
    timestamp: dayjs().toISOString(),
  }
})

router.get('/api/health', (ctx) => {
  ctx.body = {
    status: 'ok',
    uptime: process.uptime(),
  }
})

// === User Data Reset ===
router.post('/api/user/reset', async (ctx) => {
  const userId = getUserId(ctx)
  try {
    await DailyModel.clearUserData(userId)
    ctx.body = { message: 'Data cleared successfully' }
  } catch (error) {
    logger.error('Failed to clear user data', error)
    ctx.status = 500
    ctx.body = { error: 'Failed to clear data' }
  }
})

// === Ollama Status ===
router.get('/api/ollama/status', async (ctx) => {
  const isConnected = await ollamaService.checkConnection()
  ctx.body = { 
    connected: isConnected,
    host: config.ollama.host
  }
})

export default router



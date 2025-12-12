import Router from '@koa/router'
import { Context } from 'koa'
import { DailyModel } from '../db.js'
import dayjs from 'dayjs'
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

// === Dailies API ===
interface CreateDailyBody {
  title?: string
  content: string
  date?: string
  tags?: string[]
  hasRisk?: boolean
  remark?: string
}

router.post('/api/dailies', async (ctx) => {
  const userId = getUserId(ctx)
  const { title, content, date, tags, hasRisk, remark } = ctx.request.body as CreateDailyBody
  if (!content) {
    ctx.status = 400
    ctx.body = { error: 'Content is required' }
    return
  }
  
  const now = dayjs()
  try {
    const daily = await DailyModel.create({
      userId,
      title: title || '',
      content,
      date: date || now.format('YYYY-MM-DD'),
      inputTime: now.format('HH:mm:ss'),
      tags: tags || [],
      hasRisk: hasRisk || false,
      remark: remark || ''
    })
    ctx.body = daily
  } catch (error) {
    logger.error('Failed to create daily', error)
    ctx.status = 500
    ctx.body = { error: 'Failed to create daily record' }
  }
})

router.put('/api/dailies/:id', async (ctx) => {
  const userId = getUserId(ctx)
  const { id } = ctx.params
  const { title, content, date, tags, hasRisk, remark } = ctx.request.body as Partial<CreateDailyBody>
  
  try {
    await DailyModel.update(id, userId, { title, content, date, tags, hasRisk, remark })
    ctx.body = { message: 'Updated' }
  } catch (error) {
    logger.error('Failed to update daily', error)
    ctx.status = 500
    ctx.body = { error: 'Failed to update daily' }
  }
})

router.delete('/api/dailies/:id', async (ctx) => {
  const userId = getUserId(ctx)
  const { id } = ctx.params
  
  try {
    await DailyModel.delete(id, userId)
    ctx.body = { message: 'Deleted' }
  } catch (error) {
    logger.error('Failed to delete daily', error)
    ctx.status = 500
    ctx.body = { error: 'Failed to delete daily' }
  }
})

router.get('/api/dailies', async (ctx) => {
  const userId = getUserId(ctx)
  const { date } = ctx.query
  
  try {
    if (date) {
      // Query specific date
      const dailies = await DailyModel.findByDate(userId, date as string)
      ctx.body = dailies
    } else {
      const dailies = await DailyModel.findAll({ userId, limit: 100 })
      ctx.body = dailies
    }
  } catch (error) {
    logger.error('Failed to fetch dailies', error)
    ctx.status = 500
    ctx.body = { error: 'Failed to fetch dailies' }
  }
})

export default router



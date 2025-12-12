import Router from '@koa/router'
import { Context } from 'koa'
import { TagModel } from '../db.js'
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

// === Tags API ===
router.get('/api/tags', async (ctx) => {
  const userId = getUserId(ctx)
  try {
    const tags = await TagModel.findAll({ userId })
    ctx.body = tags
  } catch (error) {
    logger.error('Failed to fetch tags', error)
    ctx.status = 500
    ctx.body = { error: 'Failed to fetch tags' }
  }
})

interface CreateTagBody {
  name: string
  color?: string
}

router.post('/api/tags', async (ctx) => {
  const userId = getUserId(ctx)
  const { name, color } = ctx.request.body as CreateTagBody
  if (!name) {
    ctx.status = 400
    ctx.body = { error: 'Name is required' }
    return
  }
  
  try {
    const tag = await TagModel.create({
      userId,
      name,
      color: color || '#409EFF'
    })
    ctx.body = tag
  } catch (error) {
    logger.error('Failed to create tag', error)
    ctx.status = 500
    ctx.body = { error: 'Failed to create tag' }
  }
})

interface UpdateTagBody {
  name?: string
  color?: string
}

router.put('/api/tags/:id', async (ctx) => {
  const userId = getUserId(ctx)
  const { id } = ctx.params
  const { name, color } = ctx.request.body as UpdateTagBody
  
  try {
    await TagModel.update(id, userId, { name, color })
    ctx.body = { message: 'Updated' }
  } catch (error) {
    logger.error('Failed to update tag', error)
    ctx.status = 500
    ctx.body = { error: 'Failed to update tag' }
  }
})

router.delete('/api/tags/:id', async (ctx) => {
  const userId = getUserId(ctx)
  const { id } = ctx.params
  
  try {
    await TagModel.delete(id, userId)
    ctx.body = { message: 'Deleted' }
  } catch (error) {
    logger.error('Failed to delete tag', error)
    ctx.status = 500
    ctx.body = { error: 'Failed to delete tag' }
  }
})

export default router



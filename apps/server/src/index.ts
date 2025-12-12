import Koa from 'koa'
import serve from 'koa-static'
import bodyParser from 'koa-bodyparser'
import { fileURLToPath } from 'url'
import { dirname, join } from 'path'
import { config } from './config.js'
import { initDB } from './db.js'
import apiRouter from './routes/index.js'
import { initScheduler } from './services/scheduler.js'
import { logger } from './utils/logger.js'

const __filename = fileURLToPath(import.meta.url)
const __dirname = dirname(__filename)

const app = new Koa()

// Global Error Handling Middleware
app.use(async (ctx, next) => {
  try {
    await next()
  } catch (err: any) {
    const status = err.status || 500
    const message = err.message || 'Internal Server Error'
    
    // Log error
    logger.error(`[Request Error] ${ctx.method} ${ctx.url}`, err)
    
    ctx.status = status
    ctx.body = {
      error: message,
      code: status
    }
    
    // Emit error event
    ctx.app.emit('error', err, ctx)
  }
})

// Global Error Event Listener
app.on('error', (err, ctx) => {
  // Prevent duplicate logging if already handled in middleware
  // logger.error('server error', err)
})

// Process Error Handling
process.on('uncaughtException', (err) => {
  logger.error('CRITICAL: Uncaught Exception:', err)
  // Prevent server from crashing
})

process.on('unhandledRejection', (reason, promise) => {
  logger.error('CRITICAL: Unhandled Rejection:', reason)
  // Prevent server from crashing
})

app.use(bodyParser())

// Initialize DB
await initDB()

// Initialize Scheduler
initScheduler()

// Use API Routes
app.use(apiRouter.routes())
app.use(apiRouter.allowedMethods())

// Static Files
const publicPath = join(__dirname, '../public')
app.use(serve(publicPath))

// SPA Fallback
app.use(async (ctx) => {
  if (!ctx.body && ctx.method === 'GET' && !ctx.path.startsWith('/api')) {
    const fs = await import('fs/promises')
    const indexPath = join(publicPath, 'index.html')
    try {
      ctx.type = 'html'
      ctx.body = await fs.readFile(indexPath, 'utf-8')
    } catch {
      ctx.status = 404
      ctx.body = 'Not Found - Please run `pnpm build` first'
    }
  }
})

app.listen(config.port, () => {
  logger.info(`🚀 Server running at http://localhost:${config.port}`)
  logger.info(`📁 Serving static files from: ${publicPath}`)
})

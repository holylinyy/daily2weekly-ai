import { JSONFilePreset } from 'lowdb/node'
import { join, dirname } from 'path'
import { fileURLToPath } from 'url'
import { mkdir } from 'fs/promises'
import dayjs from 'dayjs'
import { logger } from './utils/logger.js'

const __filename = fileURLToPath(import.meta.url)
const __dirname = dirname(__filename)

// 数据结构定义
export interface Tag {
  id: string
  userId: string
  name: string
  color: string
  createdAt: string
}

export interface Daily {
  id: string
  userId: string
  title?: string // 标题
  content: string
  date: string
  inputTime: string // 输入时间 HH:mm:ss
  tags: string[] // 标签 ID 数组
  hasRisk: boolean // 是否有风险
  remark: string // 备注
  createdAt: string
}

export interface Weekly {
  id: string
  userId: string
  content: string
  startDate: string
  endDate: string
  status: 'pending' | 'completed' | 'failed'
  createdAt: string
}

export interface Data {
  tags: Tag[]
  dailies: Daily[]
  weeklies: Weekly[]
}

// 默认数据
const defaultData: Data = { tags: [], dailies: [], weeklies: [] }

// 确保数据目录存在
const dbPath = process.env.DB_FILE || join(__dirname, '../../data/db.json')
await mkdir(dirname(dbPath), { recursive: true })

// 初始化数据库
import type { Low } from 'lowdb'
export const db: Low<Data> = await JSONFilePreset<Data>(dbPath, defaultData)

export const initDB = async () => {
  await db.read()
  // 确保数据结构完整
  let changed = false
  if (!Array.isArray(db.data.tags)) {
    db.data.tags = []
    changed = true
  }
  if (!Array.isArray(db.data.dailies)) {
    db.data.dailies = []
    changed = true
  }
  if (!Array.isArray(db.data.weeklies)) {
    db.data.weeklies = []
    changed = true
  }
  
  // 修复僵尸状态：将所有 pending 状态的周报重置为 failed
  const pendingWeeklies = db.data.weeklies.filter(w => w.status === 'pending')
  if (pendingWeeklies.length > 0) {
    logger.info(`🧹 Found ${pendingWeeklies.length} interrupted tasks. Fixing...`)
    pendingWeeklies.forEach(w => {
      w.status = 'failed'
      w.content = w.content || '任务因服务重启或中断而失败，请重试。'
    })
    changed = true
  }

  if (changed) {
    await db.write()
    logger.info('🔧 Database structure repaired.')
  }
  
  logger.info(`📦 JSON Database initialized at: ${dbPath}`)
}

// ==================== Tag Model ====================
export const TagModel = {
  async create(data: Omit<Tag, 'id' | 'createdAt'>) {
    await db.read()
    const newTag: Tag = {
      ...data,
      id: Date.now().toString(),
      createdAt: dayjs().toISOString()
    }
    await db.update(({ tags }) => tags.push(newTag))
    return newTag
  },

  async findAll({ userId }: { userId: string }) {
    await db.read()
    return (db.data.tags || []).filter(t => t.userId === userId)
  },

  async update(id: string, userId: string, data: Partial<Pick<Tag, 'name' | 'color'>>) {
    await db.update(({ tags }) => {
      const tag = tags.find(t => t.id === id && t.userId === userId)
      if (tag) {
        if (data.name !== undefined) tag.name = data.name
        if (data.color !== undefined) tag.color = data.color
      }
    })
  },

  async delete(id: string, userId: string) {
    await db.update((data) => {
      data.tags = data.tags.filter(t => !(t.id === id && t.userId === userId))
      // 同时清除日报中对该标签的引用
      data.dailies.forEach(d => {
        if (d.userId === userId) {
          d.tags = d.tags.filter(tagId => tagId !== id)
        }
      })
    })
  }
}

// ==================== Daily Model ====================
export const DailyModel = {
  async create(data: Omit<Daily, 'id' | 'createdAt'>) {
    await initDB() 
    const newDaily: Daily = {
      ...data,
      id: Date.now().toString(),
      createdAt: dayjs().toISOString()
    }
    await db.update(({ dailies }) => dailies.push(newDaily))
    return newDaily
  },

  async update(id: string, userId: string, data: Partial<Omit<Daily, 'id' | 'userId' | 'createdAt'>>) {
    await db.update(({ dailies }) => {
      const daily = dailies.find(d => d.id === id && d.userId === userId)
      if (daily) {
        // 如果 data 中没有 title，但 content 有变化，且原 title 也是自动生成的，这里不做额外处理
        // 前端传过来的 data 应该包含完整的字段
        Object.assign(daily, data)
      }
    })
  },

  async delete(id: string, userId: string) {
    await db.update((data) => {
      data.dailies = data.dailies.filter(d => !(d.id === id && d.userId === userId))
    })
  },
  
  async findAll({ userId, limit = 30, order = 'DESC' }: { userId: string, limit?: number, order?: 'ASC' | 'DESC' }) {
    await db.read()
    const list = db.data.dailies || []
    const sorted = [...list]
      .filter(d => d.userId === userId)
      .sort((a, b) => {
        return order === 'ASC' 
          ? a.date.localeCompare(b.date)
          : b.date.localeCompare(a.date)
      })
    return sorted.slice(0, limit)
  },

  async findByDate(userId: string, date: string) {
    await db.read()
    return (db.data.dailies || [])
      .filter(d => d.userId === userId && d.date === date)
      .sort((a, b) => a.inputTime.localeCompare(b.inputTime))
  },

  async findBetween(userId: string, start: string, end: string) {
    await db.read()
    const list = db.data.dailies || []
    return list
      .filter(d => d.userId === userId && d.date >= start && d.date <= end)
      .sort((a, b) => a.date.localeCompare(b.date) || a.inputTime.localeCompare(b.inputTime))
  },

  // 清空用户数据
  async clearUserData(userId: string) {
    await db.update((data) => {
        data.tags = data.tags.filter(t => t.userId !== userId)
        data.dailies = data.dailies.filter(d => d.userId !== userId)
        data.weeklies = data.weeklies.filter(w => w.userId !== userId)
    })
  },

  async getAllUserIds() {
    await db.read()
    const userIds = new Set<string>()
    db.data.dailies.forEach(d => userIds.add(d.userId))
    db.data.tags.forEach(t => userIds.add(t.userId))
    db.data.weeklies.forEach(w => userIds.add(w.userId))
    return Array.from(userIds)
  }
}

// ==================== Weekly Model ====================
export const WeeklyModel = {
  async create(data: Omit<Weekly, 'id' | 'createdAt' | 'content'>) {
    await initDB()
    const newWeekly: Weekly = {
      ...data,
      content: '',
      id: Date.now().toString(),
      createdAt: dayjs().toISOString()
    }
    await db.update(({ weeklies }) => weeklies.push(newWeekly))
    return newWeekly
  },

  async findOne({ userId, startDate, endDate }: { userId: string, startDate: string, endDate: string }) {
    await db.read()
    const list = db.data.weeklies || []
    return list.find(w => w.userId === userId && w.startDate === startDate && w.endDate === endDate)
  },

  async findAll({ userId, limit = 10 }: { userId: string, limit?: number }) {
    await db.read()
    const list = db.data.weeklies || []
    return [...list]
      .filter(w => w.userId === userId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, limit)
  },

  async updateStatus(id: string, status: Weekly['status'], content?: string) {
    await db.update(({ weeklies }) => {
      if (!weeklies) return
      const w = weeklies.find(x => x.id === id)
      if (w) {
        w.status = status
        if (content !== undefined) w.content = content
      }
    })
  }
}

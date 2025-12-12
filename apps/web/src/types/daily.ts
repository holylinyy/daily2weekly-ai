export interface Tag {
  id: string
  name: string
  color: string
}

export interface Daily {
  id: string
  title?: string
  content: string
  date: string
  inputTime: string
  tags: string[]
  hasRisk: boolean
  remark: string
}

export interface DailyFormData {
  title?: string
  content: string
  tags: string[]
  hasRisk: boolean
  remark: string
}

export interface Weekly {
  id: string
  userId?: string
  content: string
  startDate: string
  endDate: string
  status: 'pending' | 'completed' | 'failed'
  createdAt: string
}

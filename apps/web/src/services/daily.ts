import { request } from '@/utils/request'
import type { Daily, DailyFormData } from '@/types/daily'

export const getDailies = () => {
  return request<Daily[]>('/api/dailies')
}

export const createDaily = (data: DailyFormData & { date: string }) => {
  return request('/api/dailies', {
    method: 'POST',
    body: JSON.stringify(data)
  })
}

export const updateDaily = (id: string, data: DailyFormData & { date: string }) => {
  return request(`/api/dailies/${id}`, {
    method: 'PUT',
    body: JSON.stringify(data)
  })
}

export const deleteDaily = (id: string) => {
  return request(`/api/dailies/${id}`, { method: 'DELETE' })
}


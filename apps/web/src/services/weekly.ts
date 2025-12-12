import { request } from '@/utils/request'
import type { Weekly } from '@/types/daily'

export const getWeeklies = (params?: { startDate?: string; limit?: number }) => {
  const url = new URL('/api/weeklies', window.location.origin)
  if (params) {
    if (params.startDate) {
      url.searchParams.append('startDate', params.startDate)
    }
    if (typeof params.limit === 'number') {
      url.searchParams.append('limit', params.limit.toString())
    }
  }
  return request<Weekly[]>(url.pathname + url.search)
}

export const getWeeklyGenerateStreamUrl = (userId: string, date?: string) => {
  let url = `/api/weeklies/generate-stream?userId=${userId}`
  if (date) {
    url += `&date=${date}`
  }
  return url
}

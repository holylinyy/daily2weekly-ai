import { request } from '@/utils/request'
import type { Tag } from '@/types/daily'

export const getTags = () => {
  return request<Tag[]>('/api/tags')
}

export const createTag = (data: Omit<Tag, 'id'>) => {
  return request('/api/tags', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  })
}

export const updateTag = (id: string, data: Omit<Tag, 'id'>) => {
  return request(`/api/tags/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  })
}

export const deleteTag = (id: string) => {
  return request(`/api/tags/${id}`, { method: 'DELETE' })
}


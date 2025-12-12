import { request } from '@/utils/request'

export const getOllamaStatus = () => {
  return request<{ connected: boolean; host: string }>('/api/ollama/status')
}


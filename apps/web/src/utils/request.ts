import { ElMessage } from 'element-plus'

export interface ApiResponse {
  error?: string
  message?: string
  [key: string]: any
}

export const request = async <T = any>(url: string, options: RequestInit = {}): Promise<T> => {
  const userId = localStorage.getItem('userId')
  if (!userId) {
    window.location.href = '/login'
    throw new Error('User not logged in')
  }

  const headers: HeadersInit = {
    'X-User-ID': userId,
    ...options.headers,
  }

  // Only add Content-Type: application/json for methods that typically have a body
  if (!options.method || ['POST', 'PUT', 'PATCH'].includes(options.method.toUpperCase())) {
    (headers as any)['Content-Type'] = 'application/json'
  }

  try {
    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), 10000) // 10s timeout

    const fetchOptions: RequestInit = {
      ...options,
      headers,
      signal: controller.signal
    }

    const res = await fetch(url, fetchOptions)
    clearTimeout(timeoutId)

    if (res.status === 401) {
      localStorage.removeItem('userId')
      window.location.href = '/login'
      throw new Error('Unauthorized')
    }

    if (!res.ok) {
      const errorData = await res.json().catch(() => ({}))
      const errorMessage = errorData.error || `Request failed with status ${res.status}`
      throw new Error(errorMessage)
    }

    // Handle empty responses
    if (res.status === 204) {
      return {} as T
    }

    return await res.json()
  } catch (error: any) {
    console.error('Request error:', error)
    // Only show toast for non-auth errors to avoid double feedback with redirect
    if (error.message !== 'Unauthorized' && error.message !== 'User not logged in') {
      ElMessage.error(error.message || '请求失败，请稍后重试')
    }
    throw error
  }
}

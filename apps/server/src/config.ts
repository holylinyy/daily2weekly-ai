import dotenv from 'dotenv'
import { join } from 'path'

// 1. Try loading from ENV_FILE environment variable (highest priority for custom location)
if (process.env.ENV_FILE) {
  dotenv.config({ path: process.env.ENV_FILE })
}

// 2. Try loading from current directory (standard local dev / deployment)
dotenv.config()

// 3. Try loading from parent directory (deployment structure)
dotenv.config({ path: join(process.cwd(), '../.env') })

export const config = {
  port: process.env.PORT || 3005,
  ollama: {
    host: process.env.OLLAMA_HOST || 'http://10.13.155.181:11434',
    model: process.env.OLLAMA_MODEL || 'deepseek-r1:1.5b',
  },
  cors: {
    origin: process.env.CORS_ORIGIN || '*',
  }
}


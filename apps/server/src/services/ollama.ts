import axios from 'axios'
import { IncomingMessage } from 'http'
import { config } from '../config.js'
import { logger } from '../utils/logger.js'

export interface OllamaChatResponse {
  model: string
  created_at: string
  message: {
    role: string
    content: string
  }
  done: boolean
}

export class OllamaService {
  private host: string
  private model: string

  constructor(host: string = config.ollama.host, model: string = config.ollama.model) {
    // Ensure host has a protocol
    if (!host.startsWith('http://') && !host.startsWith('https://')) {
      this.host = `http://${host}`
    } else {
      this.host = host
    }
    this.model = model
  }

  async checkConnection(): Promise<boolean> {
    try {
      const res = await axios.get(`${this.host}/`)
      return res.status === 200
    } catch (error) {
      logger.error('Ollama connection failed:', error)
      return false
    }
  }

  private getPrompts(dailies: string[]) {
    const systemPrompt = `你是一个经验丰富的技术项目经理和周报助手。你的目标是将用户碎片化的每日工作记录，整理成一份逻辑清晰、重点突出、语言专业的周报。

## 核心能力与规则
1.  **智能聚合**：识别不同日期但属于同一个项目或任务线的内容，将其合并为一条简洁的记录。例如，不要列出三条关于"登录功能"的流水账，而是合并为"完成登录功能开发与测试"。
2.  **专业润色**：将口语化的表达转化为职场专业术语。例如，将"跟后端对接口"改为"与后端进行接口联调"。
3.  **实事求是**：严格基于提供的日报内容生成，可以进行合理的逻辑推断和语言组织，但严禁捏造从未提及的功能或数据。
4.  **格式规范**：使用标准的 Markdown 语法（使用 - 或 * 作为列表符）。

## 输出结构（严格遵守以下 Markdown 格式）

### ✅ 已完成工作
- **[项目/模块名称]**：[具体的完成情况与产出，聚合相关任务]
- **[其他任务]**：[零散的小任务]

### 🚀 进行中工作
- **[任务名称]**：[描述当前状态，如：调研中、开发中、联调中]

### 💡 问题与挑战
- **问题**：[遇到的具体困难或阻碍，若无则写"本周工作推进顺利，未遇到显著阻碍"]
- **解决方案**：[已采取或计划采取的措施，若无问题则忽略此项]

### 📝 本周总结
[用 2-3 句话高度概括本周的核心产出与价值，适合汇报给上级看的摘要]

### 📅 下周计划
- [基于进行中工作和常规迭代逻辑推导出的下周待办事项，末尾标注"(待确认)"]

---
注意：请直接输出 Markdown 内容，不要包含任何开场白或结束语。`

    const userContent = `以下是本周的每日工作记录，请严格根据这些内容生成周报：

${dailies.map((d, i) => `【第${i + 1}天】${d}`).join('\n\n')}`

    return { systemPrompt, userContent }
  }

  // 非流式生成（保留给定时任务使用）
  async generateWeeklyReport(dailies: string[]): Promise<string> {
    const { systemPrompt, userContent } = this.getPrompts(dailies)

    try {
      const response = await axios.post(
        `${this.host}/api/chat`,
        {
          model: this.model,
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userContent },
          ],
          stream: false,
        },
        { timeout: 120000 }
      )

      const data = response.data as OllamaChatResponse
      return data.message?.content || ''
    } catch (error) {
      if (axios.isAxiosError(error)) {
        logger.error('Ollama API error:', error.response?.data || error.message)
      } else {
        logger.error('Failed to generate report:', error)
      }
      throw new Error('Ollama generation failed')
    }
  }

  // 流式生成
  async generateWeeklyReportStream(dailies: string[]): Promise<IncomingMessage> {
    const { systemPrompt, userContent } = this.getPrompts(dailies)

    try {
      const response = await axios.post(
        `${this.host}/api/chat`,
        {
          model: this.model,
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userContent },
          ],
          stream: true,
        },
        {
          responseType: 'stream',
          timeout: 120000 
        }
      )

      return response.data
    } catch (error) {
      logger.error('Failed to initiate stream:', error)
      throw error
    }
  }
}

export const ollamaService = new OllamaService()

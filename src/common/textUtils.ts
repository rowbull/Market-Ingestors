/**
 * textUtils.ts
 * Shared text processing utilities for Quin's social-ingestors.
 * Used by "texture" RSS jobs (full-content blog sources).
 */

import OpenAI from 'openai'

// Optional: if you want to call an external LLM summarizer
const client =
  process.env.OPENAI_API_KEY && new OpenAI({ apiKey: process.env.OPENAI_API_KEY })

// fallback summarizer (when no API key is set)
function localSummary(text: string): string {
  return text.split(/[.!?]/).slice(0, 3).join('. ').trim()
}

// fallback topic extractor
function localTopics(text: string): string[] {
  const words = text
    .replace(/[^a-zA-Z\s]/g, '')
    .split(/\s+/)
    .filter((w) => w.length > 6)
  return Array.from(new Set(words.slice(0, 10)))
}

export async function summarizeText(text: string): Promise<string> {
  if (!client) return localSummary(text)
  try {
    const prompt = `Summarize the following text in 2-3 concise sentences:\n\n${text.slice(0, 4000)}`
    const res = await client.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [{ role: 'user', content: prompt }],
    })
    return res.choices[0].message.content?.trim() || localSummary(text)
  } catch (err) {
    console.error('Summarization failed, using fallback:', err)
    return localSummary(text)
  }
}

export async function extractTopics(text: string): Promise<string[]> {
  if (!client) return localTopics(text)
  try {
    const prompt = `Extract 5-10 key topics from the text as short lowercase keywords:\n\n${text.slice(
      0,
      4000
    )}`
    const res = await client.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [{ role: 'user', content: prompt }],
    })
    const content = res.choices[0].message.content || ''
    const topics = content
      .split(/[,;.\n]/)
      .map((t) => t.trim().toLowerCase())
      .filter(Boolean)
    return Array.from(new Set(topics))
  } catch (err) {
    console.error('Topic extraction failed, using fallback:', err)
    return localTopics(text)
  }
}

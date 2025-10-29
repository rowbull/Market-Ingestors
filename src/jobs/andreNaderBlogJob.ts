import Parser from 'rss-parser'
import { supabase } from '../common/supabaseClient'
import { summarizeText, extractTopics } from '../common/textUtils'

const SOURCE_ID = 'ff6a07f5-fd80-418f-b4e2-71b7f96d8b17'

export async function runAndreNaderBlogJob() {
  const parser = new Parser()
  const feed = await parser.parseURL('https://www.faangfire.com/feed')

  for (const item of feed.items) {
    const title = item.title ?? 'Untitled'
    const url = item.link ?? ''
    const pubDate = item.pubDate ?? null
    const content = item['content:encoded'] ?? item.content ?? ''

    const summary = await summarizeText(content)
    const topics = await extractTopics(content)

    const { error } = await supabase.from('social_content').insert({
      source_id: SOURCE_ID,
      title,
      url,
      published_at: pubDate,
      summary,
      topics,
      content,
      depth: 'texture',
    })

    if (error) console.error(`❌ Insert failed for ${title}`, error)
    else console.log(`✅ Inserted ${title}`)
  }
}

// ESM-safe entry point
const isDirectRun =
  import.meta.url === `file://${process.argv[1]}`

// Temporary direct run for testing
runAndreNaderBlogJob()
  .then(() => console.log('✅ Job finished'))
  .catch((err) => console.error('❌ Job failed', err))

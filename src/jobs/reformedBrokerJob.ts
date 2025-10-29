import Parser from "rss-parser";
import { supabase } from "../common/supabaseClient.js";
import { log } from "../common/logger.js";
import { summarizeText, extractTopics } from "../common/summarize.js";

const FEED_URL = "https://thereformedbroker.com/feed/";
const SOURCE_ID = "67a7594c-4510-454f-8733-960576530e78";

const parser = new Parser({
  customFields: {
    item: ["content:encoded"],
  },
});

async function run() {
  log("Starting Reformed Broker blog ingestion...");

  const feed = await parser.parseURL(FEED_URL);

  for (const item of feed.items) {
    const url = item.link || "";
    const title = item.title || "";

    // Prefer full post content
    const content =
      item["content:encoded"] ||
      item.content ||
      item.contentSnippet ||
      "";

    if (!content || content.length < 300) {
      log("Skipping short or empty entry:", title);
      continue;
    }

    // Generate summaries + topics
    const summary = summarizeText(content);
    const topics = extractTopics(content);

    const { error } = await supabase.from("social_content").upsert(
      {
        source_id: SOURCE_ID,
        title,
        content,
        url,
        published_at: item.pubDate || new Date().toISOString(),
        summary,
        topics,
        depth: "texture",
      },
      { onConflict: "url" }
    );

    if (error) log("Error inserting", url, error.message);
    else log("Inserted or updated:", title);
  }

  log("Reformed Broker ingestion completed.");
}

run().catch((e) => log("Job failed", e));
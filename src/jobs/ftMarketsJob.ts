import Parser from "rss-parser";
import { supabase } from "../common/supabaseClient.js";
import { log } from "../common/logger.js";
import { summarizeText, extractTopics } from "../common/summarize.js";

const FEED_URL = process.env.FEED_URL || "https://www.ft.com/rss/markets";
const SOURCE_ID = process.env.SOURCE_ID || "7a4954e0-4931-4b24-a934-7983b4f9ecdc";

const parser = new Parser();

async function run() {
  log("Starting RSS ingestion for", FEED_URL);

  const feed = await parser.parseURL(FEED_URL);
  for (const item of feed.items) {
    const url = item.link || "";
    const title = item.title || "";
    const content = item.contentSnippet || item.content || "";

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
      },
      { onConflict: "url" }
    );

    if (error) log("Error inserting", url, error.message);
    else log("Inserted or updated:", title);
  }

  log("RSS ingestion completed");
}

run().catch((e) => log("Job failed", e));


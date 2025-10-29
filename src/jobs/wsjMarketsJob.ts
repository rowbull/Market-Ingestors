import Parser from "rss-parser";
import { supabase } from "../common/supabaseClient.js";
import { log } from "../common/logger.js";

const FEED_URL = "https://feeds.a.dj.com/rss/RSSMarketsMain.xml";
const SOURCE_ID = "100f6b5e-f1da-4159-ad18-efbfe6942da3";

const parser = new Parser();

async function run() {
  log("Starting WSJ Markets headline ingestion...");

  const feed = await parser.parseURL(FEED_URL);
  for (const item of feed.items) {
    const url = item.link || "";
    const title = item.title || "";
    const published_at = item.pubDate || new Date().toISOString();

    // just grab short text for keyword extraction
    const topics = title
      .toLowerCase()
      .match(/\b[a-z]{4,}\b/g)
      ?.slice(0, 5) || [];

    const { error } = await supabase.from("social_content").upsert(
      {
        source_id: SOURCE_ID,
        title,
        url,
        published_at,
        topics,
      },
      { onConflict: "url" }
    );

    if (error) log("Error inserting", url, error.message);
    else log("Inserted or updated:", title);
  }

  log("WSJ headline ingestion completed.");
}

run().catch((e) => log("Job failed", e));

import Parser from "rss-parser";
import { supabase } from "../common/supabaseClient.js";
import { log } from "../common/logger.js";

const feeds = [
  { url: "https://rss.nytimes.com/services/xml/rss/nyt/YourMoney.xml", sourceId: "df109963-ee6c-443e-b769-f18a63fe7a78" },
  { url: "https://rss.nytimes.com/services/xml/rss/nyt/Dealbook.xml", sourceId: "d248349b-6097-4ab4-b6f8-e3fb3a8142d3" },
  { url: "https://rss.nytimes.com/services/xml/rss/nyt/Technology.xml", sourceId: "826ba464-f728-441f-bc51-e98ccb807f9f" },
];

const parser = new Parser();

async function run() {
  log("Starting NYT headline ingestion...");

  for (const feedInfo of feeds) {
    const feed = await parser.parseURL(feedInfo.url);

    for (const item of feed.items) {
      const url = item.link || "";
      const title = item.title || "";
      const published_at = item.pubDate || new Date().toISOString();

      const topics = title
        .toLowerCase()
        .match(/\b[a-z]{4,}\b/g)
        ?.slice(0, 5) || [];

      const { error } = await supabase.from("social_content").upsert(
        {
          source_id: feedInfo.sourceId,
          title,
          url,
          published_at,
          topics,
        },
        { onConflict: "url" }
      );

      if (error) log("Error inserting", url, error.message);
      else log(`Inserted or updated: ${title}`);
    }
  }

  log("NYT headline ingestion completed.");
}

run().catch((e) => log("Job failed", e));

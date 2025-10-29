import Parser from "rss-parser";
import { supabase } from "../common/supabaseClient.js";
import { log } from "../common/logger.js";

const feeds = [
  // Signal feeds — macro/institutional content
  { 
    url: "https://www.cnbc.com/id/15839069/device/rss/rss.html", 
    sourceId: "4d549328-4ae3-413f-b3a2-7c9c25b61917", 
    depth: "signal" 
  },
  { 
    url: "https://www.cnbc.com/id/10000664/device/rss/rss.html", 
    sourceId: "9c3567be-06d3-4122-9712-7e149d46df35", 
    depth: "signal" 
  },

  // Texture feeds — personal and advisory content
  { 
    url: "https://www.cnbc.com/id/100646281/device/rss/rss.html", 
    sourceId: "a546bbc6-22ec-48da-b6cc-da4ac8b7d6b1", 
    depth: "texture" 
  },
  { 
    url: "https://www.cnbc.com/id/10000354/device/rss/rss.html", 
    sourceId: "64fe7ea6-1328-4a03-8688-7454b5cd2b79", 
    depth: "texture" 
  },
  { 
    url: "https://www.cnbc.com/id/10001147/device/rss/rss.html", 
    sourceId: "098a4ec0-8134-4727-b21e-f0187239e62f", 
    depth: "texture" 
  },
];

const parser = new Parser();

async function run() {
  log("Starting CNBC headline ingestion...");

  for (const feedInfo of feeds) {
    log(`Fetching feed: ${feedInfo.url} (${feedInfo.depth})`);

    const feed = await parser.parseURL(feedInfo.url);

    for (const item of feed.items) {
      const url = item.link || "";
      const title = item.title || "";
      const published_at = item.pubDate || new Date().toISOString();

      // Extract a few keywords for topic clustering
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
          depth: feedInfo.depth,
        },
        { onConflict: "url" }
      );

      if (error) log("Error inserting", url, error.message);
      else log(`Inserted or updated (${feedInfo.depth}): ${title}`);
    }
  }

  log("CNBC headline ingestion completed.");
}

run().catch((e) => log("Job failed", e));

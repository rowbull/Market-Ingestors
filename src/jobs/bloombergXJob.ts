// src/jobs/bloombergXJob.ts
import fetch from "node-fetch";
import { supabase } from "../common/supabaseClient.js";
import { log } from "../common/logger.js";
import { extractTopics } from "../common/summarize.js";

const BEARER = process.env.X_BEARER_TOKEN;
if (!BEARER) throw new Error("Missing X_BEARER_TOKEN env var");

const USERNAME = "wealth"; // change to the Bloomberg account you prefer
const FEED_URL = `https://x.com/${USERNAME}`;
const SOURCE_ID = "7157c60d-142b-47d7-864d-693a765a30eb";

async function getUserId(username) {
  const res = await fetch(`https://api.twitter.com/2/users/by/username/${username}`, {
    headers: { Authorization: `Bearer ${BEARER}` }
  });
  if (!res.ok) throw new Error(`Failed to fetch user: ${res.status} ${await res.text()}`);
  const j = await res.json();
  return j.data?.id;
}

async function fetchTweets(userId, maxResults = 50) {
  const url = new URL(`https://api.twitter.com/2/users/${userId}/tweets`);
  url.searchParams.set("max_results", String(Math.min(maxResults, 100)));
  url.searchParams.set("tweet.fields", "created_at,lang,public_metrics,referenced_tweets");
  // If you want retweets/quote filtering or expansions later, add params.

  const res = await fetch(url.toString(), {
    headers: { Authorization: `Bearer ${BEARER}` }
  });
  if (!res.ok) throw new Error(`Failed to fetch tweets: ${res.status} ${await res.text()}`);
  return (await res.json()).data || [];
}

function makeUrl(username, tweetId) {
  return `https://x.com/${username}/status/${tweetId}`;
}

async function run() {
  log("Starting Bloomberg X ingestion for", FEED_URL);
  const userId = await getUserId(USERNAME);
  const tweets = await fetchTweets(userId, 50);

  for (const t of tweets) {
    const text = t.text || "";
    const url = makeUrl(USERNAME, t.id);
    const published_at = t.created_at || new Date().toISOString();
    const summary = text.length > 300 ? text.slice(0, 300) + "…" : text; // headline-only, optional summary
    const topics = extractTopics(text);

    const { error } = await supabase.from("social_content").upsert(
      {
        source_id: SOURCE_ID,
        title: text.split(/\n/)[0].slice(0, 200), // first line as title
        content: null, // we only store headline-level content for X
        url,
        published_at,
        summary,
        topics,
        depth: "signal",
      },
      { onConflict: "url" }
    );

    if (error) log("Error inserting", url, error.message);
    else log("Inserted/updated:", url);
  }

  log("Bloomberg X ingestion completed.");
}

run().catch((e) => log("Job failed", e));

import { supabase } from "../common/supabaseClient.js";
import { log } from "../common/logger.js";

async function run() {
  log("Starting weekly social-content analysis…");

  // Aggregate topics across the last 14 days
  const { data, error } = await supabase.rpc("analyze_social_content");
  if (error) throw error;

  log(`Aggregated ${data.length} topic rows.`);
  log("Weekly analysis completed.");
}

run().catch((e) => log("Job failed", e));

# 🕸 Quin — Social Ingestors

*Listening to the market’s conversation so Quin can reason about it.*

---

## 🌍 Concept

The **Social Ingestors** service is Quin’s sensory network — a set of modular, headless jobs that monitor what’s being published across the financial internet.

It collects **public** data only: RSS feeds, verified X (Twitter) accounts, and open blogs.
Each source is parsed, summarized, and written into Supabase, giving Quin a structured record of what the financial world is saying.

This is not content generation.
It’s **context acquisition** — building the background knowledge Quin uses to understand what people are exposed to and what they misunderstand.

---

## 🧭 Philosophy

* **Headless, Modular, Durable** — each job runs independently; one failure doesn’t stop the network.
* **Signal vs Texture**

  * *Signal:* short-form, institutional headlines (WSJ / FT / CNBC / Bloomberg X).
  * *Texture:* long-form reasoning and narrative (Ramit Sethi / Financial Samurai / Reformed Broker).
* **Shared Contract** — all jobs write to a single table schema in Supabase.
* **Truth > Trend** — Quin tracks what’s popular to find what’s missing, not to echo it.

---

## 🧱 Architecture

```
social-ingestors/
│
├── src/
│   ├── common/
│   │   ├── supabaseClient.ts   # shared client & env loading
│   │   ├── summarize.ts        # summarization & topic extraction
│   │   └── logger.ts           # timestamped logging
│   │
│   └── jobs/
│       ├── <source>Job.ts          # individual ingestion scripts
│       └── analyzeSocialContent.ts # optional meta-analysis
│
├── .github/workflows/
│   ├── blog-ingestors.yml      # runs long-form (weekly)
│   ├── media-ingestors.yml     # runs headline sources (daily)
│   └── social-analysis.yml     # optional analysis routines
│
├── .env.sample
├── package.json
└── README.md
```

---

## 🗃 Supabase Tables

### `social_sources`

| column        | purpose                                 |
| :------------ | :-------------------------------------- |
| id (UUID)     | primary key                             |
| creator_name  | “Bloomberg – X”                         |
| platform      | `RSS`, `X`, `Podcast`, …                |
| handle        | feed URL or @handle                     |
| category      | “Professional Media”, “Advisor Blog”, … |
| ingest_method | `rss`, `x-api`, `scraper`               |
| cadence       | `daily`, `weekly`, …                    |

### `social_content`

| column       | purpose                  |
| :----------- | :----------------------- |
| id           | auto                     |
| source_id    | FK → `social_sources`    |
| title        | headline / post title    |
| content      | full text (if available) |
| url          | canonical link           |
| published_at | ISO timestamp            |
| summary      | condensed overview       |
| topics       | keyword array            |
| depth        | `signal` or `texture`    |

---

## ⚙️ Adding a New Source

### 1. Classify the feed

| Type              | Description                  | Depth     |
| :---------------- | :--------------------------- | :-------- |
| **Headline Feed** | Short titles only (RSS or X) | `signal`  |
| **Blog Feed**     | Full post content            | `texture` |

### 2. Register in Supabase

```sql
insert into social_sources
  (creator_name, platform, handle, category, ingest_method, cadence)
values
  ('<Name> – <Platform>', '<Platform>', '<URL or Handle>',
   '<Category>', '<rss | x-api>', '<daily | weekly>')
returning id;
```

### 3. Create a feature branch

```bash
git checkout -b feature/<source-name>
```

### 4. Add a job file

* RSS → copy `templateJob.ts`
* X → copy `bloombergXJob.ts`
  Replace constants (`FEED_URL`, `SOURCE_ID`, `USERNAME`) and test locally:

```bash
npx tsx src/jobs/<jobName>.ts
```

### 5. Merge to production

```bash
git add src/jobs/<jobName>.ts
git commit -m "Add <Source> ingestion job"
git push -u origin feature/<source-name>
git checkout production
git merge feature/<source-name>
git push origin production
git branch -d feature/<source-name>
git push origin --delete feature/<source-name>
```

The GitHub Actions workflow will automatically include the new job on its next scheduled run.

---

## 🔐 Security & Access

All inputs are **public**.
No customer data, PII, or authentication beyond platform API keys is stored.

Because this is internal and read-only to the world:

* **RLS (Row Level Security) is not required.**
* Only the service-role key (stored in `.env` / GitHub Secrets) can write.
* If Quin later exposes this data externally, RLS can be added easily for read-only policies.

---

## 🚀 Ideas for Expansion

* NLP clustering to detect emerging themes.
* Influence scoring to rank which voices drive discussion.
* Sentiment surface over time.
* Cross-medium correlation between blogs, X, and media outlets.

---

## 🧩 Summary

**Social Ingestors** is Quin’s early-warning system for financial narratives.
It hears the hum of markets, advisors, and creators, filters the noise, and hands Quin structured context for reasoning.

> *It doesn’t predict the future.
> It just keeps listening — carefully.*

---

# 🤝 CONTRIBUTING.md

*(for internal developers)*

---

## Branch Model

* `template` → generic job scaffolding, never edited directly.
* `feature/*` → one source per branch.
* `production` → consolidated running jobs, synced with GitHub Actions.

---

## Adding a Source

1. Create the Supabase record, copy its UUID.
2. Branch from `template`.
3. Implement job file under `src/jobs/`.
4. Test locally.
5. Merge into `production` and delete the feature branch.

---

## Testing Checklist

* ✅ Job runs without exceptions.
* ✅ Rows appear in `social_content` with correct `source_id`.
* ✅ `depth` field matches type (`signal` / `texture`).
* ✅ Workflows trigger as expected on schedule.
* ✅ No new dependencies left behind unless required.

---

## Deployment

All jobs are triggered via GitHub Actions.
Daily and weekly schedules are defined in the workflow YAMLs.
Any commit to `production` automatically includes the new job on the next run.

---

## Removing a Source

1. Delete its job file.
2. Remove it from `social_sources`.
3. Commit → push → clean branch.
4. If extra dependencies were used (e.g., `puppeteer`), uninstall them and commit `package.json`.

---

## Security Posture

* Public data only.
* Service role key limited to write operations.
* No user secrets stored in code.
* GitHub Actions secrets handle API keys (Supabase, X, etc.).

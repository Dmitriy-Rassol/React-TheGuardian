import { writeFile, rename } from "node:fs/promises";
import { setTimeout as wait } from "node:timers/promises";
import config from "../src/shared/config.ts";
import type { Article, NewsFeed } from "../src/api.ts";

const key = process.env.GUARDIAN_API_KEY;
if (!key) throw new Error("Задайте GUARDIAN_API_KEY перед обновлением новостей.");

async function load(section: string, apiKey: string, size = 20): Promise<Article[]> {
  const url = new URL("https://content.guardianapis.com/search");
  if (section) url.searchParams.set("section", section);
  url.searchParams.set("page-size", String(size));
  url.searchParams.set("show-fields", "thumbnail");
  url.searchParams.set("lang", "en");
  url.searchParams.set("api-key", apiKey);
  const response = await fetch(url, { signal: AbortSignal.timeout(15000) });
  if (!response.ok) throw new Error("HTTP " + response.status);
  const { response: page } = await response.json();
  if (!Array.isArray(page?.results) || !page.results.length) {
    throw new Error("Отсутствуют новости");
  }
  return page.results.map((a: Article) => ({
    id: a.id,
    webTitle: a.webTitle,
    webUrl: a.webUrl,
    webPublicationDate: a.webPublicationDate,
    sectionName: a.sectionName,
    fields: { thumbnail: a.fields?.thumbnail },
  }));
}

const feeds: NewsFeed = {};
for (const section of ["", ...Object.keys(config.categories)]) {
  if (section) await wait(1500);
  const articles = await load(section, key).catch(async (error: unknown) => {
    if (error instanceof Error && /^HTTP 4/.test(error.message)) throw error;
    console.warn("Повторная загрузка:", section || "home");
    await wait(3000);
    return load(section, key, 10);
  });
  feeds[section || "home"] = articles;
  console.log(section || "home", articles.length);
}

const json = JSON.stringify(feeds);
if (json.includes(key)) throw new Error("Ключ обнаружен в данных");
await writeFile("public/news.json.local", json);
await rename("public/news.json.local", "public/news.json");

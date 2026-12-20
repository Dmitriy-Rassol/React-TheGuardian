import axios from "axios";

export interface Article {
  id: string;
  webTitle: string;
  webUrl: string;
  webPublicationDate: string;
  sectionName: string;
  fields?: { thumbnail?: string };
  image?: string;
}

export type NewsFeed = Record<string, Article[]>;

export interface NewsPage {
  results: Article[];
  pages: number;
}

interface NewsRequest {
  category: string;
  query: string;
  page: number;
  size: number;
  signal: AbortSignal;
}

export async function getNews({
  category,
  query,
  page,
  size,
  signal,
}: NewsRequest): Promise<NewsPage> {
  const url = import.meta.env.BASE_URL + "news.json";
  const { data } = await axios.get<NewsFeed>(url, { signal });
  const articles = data[category || "home"];
  if (!Array.isArray(articles)) throw new Error("Лента новостей недоступна.");

  const term = query.trim().toLowerCase();
  const matches = articles.filter((article) =>
    article.webTitle.toLowerCase().includes(term),
  );
  return {
    results: matches.slice((page - 1) * size, page * size),
    pages: Math.ceil(matches.length / size),
  };
}

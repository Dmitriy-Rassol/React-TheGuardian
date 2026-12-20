import { useEffect, useState } from "react";
import { getNews, type Article, type NewsPage } from "@/api";
import config from "@/shared/config";
import "./NewsList.css";

const sections: Record<string, string> = {
  "": "Главная",
  ...config.categories,
};
const date = new Date().toLocaleDateString("ru-RU", {
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
});
const paths = {
  bookmark: "M5 3h14v18l-7-5-7 5z",
  moon: "M20 15A9 9 0 0 1 9 3a9 9 0 1 0 11 12Z",
  sun: "M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1",
  search: "M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0Zm-2 5 6 6",
  close: "M5 5l14 14M5 19 19 5",
  calendar: "M3 5h18v16H3zM7 3v4m10-4v4M3 10h18",
};
function icon(name: keyof typeof paths, filled = false) {
  return (
    <svg
      aria-hidden="true"
      width="20"
      height="20"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      fill={filled ? "currentColor" : "none"}
    >
      <path d={paths[name]} />
    </svg>
  );
}

export default function NewsList() {
  const [category, setCategory] = useState("");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [size, setSize] = useState(10);
  const [attempt, retry] = useState(0);
  const [data, setData] = useState<NewsPage | null>(null);
  const [error, setError] = useState("");
  const [favorites, showFavorites] = useState(false);
  const [saved, setSaved] = useState<Article[]>(() =>
    JSON.parse(localStorage.getItem("reading") || "[]"),
  );
  const [dark, setDark] = useState(
    () => localStorage.getItem("theme") === "dark",
  );

  useEffect(() => {
    document.documentElement.dataset.theme = dark ? "dark" : "light";
    localStorage.setItem("theme", dark ? "dark" : "light");
  }, [dark]);

  useEffect(() => {
    if (favorites) return;
    const controller = new AbortController();
    setError("");
    setData(null);
    getNews({ category, query, page, size, signal: controller.signal })
      .then((result) => {
        if (!controller.signal.aborted) setData(result);
      })
      .catch((err: unknown) => {
        if (!controller.signal.aborted)
          setError(err instanceof Error ? err.message : "Ошибка загрузки");
      });
    return () => controller.abort();
  }, [category, query, page, size, attempt, favorites]);

  function navigate(section: string, bookmarks = false) {
    setCategory(section);
    setPage(1);
    setQuery("");
    showFavorites(bookmarks);
  }
  function story(article: Article, style: "brief" | "lead" | "card") {
    const marked = saved.some((item) => item.id === article.id);
    const photo = article.image || article.fields?.thumbnail;
    const time = new Date(article.webPublicationDate);
    const today = time.toDateString() === new Date().toDateString();
    function toggle() {
      const next = marked
        ? saved.filter((item) => item.id !== article.id)
        : [article, ...saved];
      localStorage.setItem("reading", JSON.stringify(next));
      setSaved(next);
    }
    return (
      <article className={style} key={article.id}>
        <a href={article.webUrl} target="_blank" rel="noopener noreferrer">
          {style !== "brief" && photo && (
            <div className="photo">
              <img
                src={photo}
                alt=""
                loading={style === "lead" ? "eager" : "lazy"}
                onError={(e) => {
                  const box = e.currentTarget.parentElement;
                  if (box) box.hidden = true;
                }}
              />
            </div>
          )}
          <div className="meta">
            <span>{article.sectionName}</span>
            <time dateTime={article.webPublicationDate}>
              {time.toLocaleString("ru-RU", {
                ...(!today && { day: "numeric", month: "short" }),
                hour: "2-digit",
                minute: "2-digit",
              })}
            </time>
          </div>
          <h3 lang="en">{article.webTitle}</h3>
        </a>
        <button
          className="save"
          aria-label={marked ? "Убрать из сохранённых" : "Сохранить статью"}
          aria-pressed={marked}
          onClick={toggle}
        >
          {icon("bookmark", marked)}
        </button>
      </article>
    );
  }

  const items = favorites
    ? saved.filter((a) =>
        a.webTitle.toLowerCase().includes(query.toLowerCase()),
      )
    : data?.results || [];
  const feature = !favorites && !query && page === 1 && items.length >= 5;
  const lead = items.find((a) => a.image || a.fields?.thumbnail) || items[0];
  const rest = feature ? items.filter((a) => a !== lead) : items;
  const latest = feature
    ? [...rest]
        .sort(
          (a, b) =>
            Date.parse(b.webPublicationDate) - Date.parse(a.webPublicationDate),
        )
        .slice(0, 4)
    : [];
  const grid = rest.filter((a) => !latest.includes(a));

  return (
    <div className="paper">
      <header>
        <div className="mast">
          <div className="date">
            {icon("calendar")}
            {date}
          </div>
          <h1>
            <button onClick={() => navigate("")}>
              The Guardian<span>.</span>
            </button>
          </h1>
          <div className="tools">
            <button
              aria-label="Сохранённые"
              aria-pressed={favorites}
              onClick={() => navigate("", !favorites)}
            >
              {icon("bookmark", favorites)}
              <span>Сохранённые</span>
            </button>
            <button
              aria-label="Тёмная тема"
              aria-pressed={dark}
              onClick={() => setDark(!dark)}
            >
              {icon(dark ? "sun" : "moon")}
            </button>
          </div>
        </div>
        <div className="bar">
          <nav>
            {Object.entries(sections).map(([id, name]) => (
              <button
                key={id}
                aria-current={
                  !favorites && category === id ? "page" : undefined
                }
                onClick={() => navigate(id)}
              >
                {name}
              </button>
            ))}
          </nav>
          <form
            role="search"
            key={category + favorites + query}
            onSubmit={(e) => {
              e.preventDefault();
              setQuery(
                String(new FormData(e.currentTarget).get("topic") ?? "").trim(),
              );
              setPage(1);
            }}
          >
            <button aria-label="Найти">{icon("search")}</button>
            <input
              name="topic"
              aria-label="Поиск по новостям"
              defaultValue={query}
              placeholder="Поиск по новостям"
            />
            {query && (
              <button
                type="button"
                aria-label="Очистить поиск"
                onClick={() => setQuery("")}
              >
                {icon("close")}
              </button>
            )}
          </form>
        </div>
      </header>
      <main>
        {query || favorites || category || page > 1 ? (
          <h2 className="title">
            {query
              ? "Поиск по запросу «" + query + "»"
              : favorites
                ? "Сохранённые"
                : sections[category]}
          </h2>
        ) : null}
        {!favorites && error ? (
          <div role="alert">
            {error}{" "}
            <button onClick={() => retry(attempt + 1)}>Повторить</button>
          </div>
        ) : !favorites && !data ? (
          <p role="status">Загрузка новостей…</p>
        ) : !items.length ? (
          <p role="status">
            {favorites && !query
              ? "Нажмите на закладку рядом с заголовком, чтобы сохранить статью."
              : "Ничего не найдено. Попробуйте запрос на английском языке."}
          </p>
        ) : (
          <>
            {feature && (
              <div className="front">
                {story(lead, "lead")}
                <aside>
                  <h2>Последние новости</h2>
                  {latest.map((a) => story(a, "brief"))}
                </aside>
              </div>
            )}
            {!!grid.length && (
              <>
                {feature && <h2 className="more">Другие материалы</h2>}
                <div className="grid">{grid.map((a) => story(a, "card"))}</div>
              </>
            )}
            {!favorites && data && (
              <div className="pages">
                <button
                  disabled={page === 1}
                  onClick={() => {
                    setPage(page - 1);
                    window.scrollTo(0, 0);
                  }}
                >
                  Назад
                </button>
                {page} из {data.pages}
                <button
                  disabled={page >= data.pages}
                  onClick={() => {
                    setPage(page + 1);
                    window.scrollTo(0, 0);
                  }}
                >
                  Вперёд
                </button>
                <label>
                  На странице{" "}
                  <select
                    value={size}
                    onChange={(e) => {
                      setSize(Number(e.target.value));
                      setPage(1);
                    }}
                  >
                    {config.numberOfNews.map((n) => (
                      <option key={n}>{n}</option>
                    ))}
                  </select>
                </label>
              </div>
            )}
          </>
        )}
      </main>
      <footer>
        Источник материалов ·{" "}
        <a href="https://www.theguardian.com/">The Guardian</a>
      </footer>
    </div>
  );
}

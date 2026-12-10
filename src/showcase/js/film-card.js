const posterDirectory = "../../../datasets/fictional-film-archive/";
export const placeholderPosterUrl = "placeholder-poster.svg";

export function createFilmCard(film, options = {}) {
  const { context = "default", matchReasons = [], watched = false } = options;
  const card = document.createElement("article");
  card.className = context === "arrival"
    ? "film-card arrival-card"
    : "film-card";

  const hasDetailsLink = ["arrival", "archive", "search", "related"].includes(context);
  const content = hasDetailsLink
    ? document.createElement("a")
    : card;

  if (hasDetailsLink) {
    content.className = context === "arrival"
      ? "arrival-card-link"
      : "film-card-link";
    content.href = `film-detail.html?filmId=${encodeURIComponent(film.id)}`;
    content.setAttribute("aria-label", `View details for ${film.title}`);
  }

  const poster = document.createElement("img");
  poster.className = context === "arrival"
    ? "film-poster arrival-poster"
    : "film-poster";
  const hasPoster = typeof film.poster === "string" && film.poster.trim().length > 0;
  poster.alt = hasPoster
    ? film.posterAlt || `Poster artwork for ${film.title}`
    : `Poster artwork unavailable for ${film.title}`;
  poster.addEventListener("error", () => {
    poster.alt = `Poster artwork unavailable for ${film.title}`;
    poster.src = placeholderPosterUrl;
  }, { once: true });
  poster.src = hasPoster
    ? `${posterDirectory}${film.poster}`
    : placeholderPosterUrl;
  content.appendChild(poster);

  const copy = document.createElement("div");
  copy.className = context === "arrival"
    ? "film-copy arrival-copy"
    : "film-copy";

  const title = document.createElement("h2");
  title.textContent = film.title;
  copy.appendChild(title);

  const metadata = [
    formatRuntime(film.runtimeSeconds),
    film.year,
    film.form,
    ...(film.genres || [])
  ].filter(Boolean);
  const metadataLine = document.createElement("p");
  metadataLine.textContent = metadata.join(" · ");
  copy.appendChild(metadataLine);

  if (film.published) {
    const published = document.createElement("p");
    published.className = "film-published";
    published.textContent = `Published ${formatPublishedDate(film.published)}`;
    copy.appendChild(published);
  }

  if (matchReasons.length > 0) {
    const reasons = document.createElement("ul");
    reasons.className = "film-match-reasons";

    matchReasons.forEach(reason => {
      const item = document.createElement("li");
      item.textContent = reason;
      reasons.appendChild(item);
    });

    copy.appendChild(reasons);
  }

  if (watched) {
    const indicator = document.createElement("span");
    indicator.className = "watched-indicator";
    indicator.textContent = "Watched";
    copy.appendChild(indicator);
  }

  content.appendChild(copy);

  if (hasDetailsLink) {
    card.appendChild(content);
  }

  return card;
}

export function formatRuntime(runtimeSeconds) {
  if (!Number.isFinite(runtimeSeconds)) {
    return "Runtime unavailable";
  }

  const minutes = Math.floor(runtimeSeconds / 60);
  const seconds = runtimeSeconds % 60;
  return `${minutes} min ${seconds} sec`;
}

function formatPublishedDate(published) {
  const date = new Date(`${published}T00:00:00`);

  if (Number.isNaN(date.getTime())) {
    return published;
  }

  return new Intl.DateTimeFormat("en", {
    month: "short",
    day: "numeric",
    year: "numeric"
  }).format(date);
}

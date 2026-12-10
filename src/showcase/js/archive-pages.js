import {
  createFilmCard,
  formatRuntime,
  placeholderPosterUrl
} from "./film-card.js";

const archiveDirectory = "../../../datasets/fictional-film-archive/";
const stageThreeDirectory = `${archiveDirectory}stage-3-connected-archive/`;
const filmsUrl = `${stageThreeDirectory}films.json`;
const watchHistoryKey = "short-film-archive-watch-history";
const searchRelatedLimit = 10;
const filmGrid = document.querySelector("[data-film-grid]");
const filmStatus = document.querySelector("[data-film-status]");
const filmDetail = document.querySelector("[data-film-detail]");
const detailStatus = document.querySelector("[data-detail-status]");

if (filmGrid && filmStatus) {
  loadFilms();
}

async function loadFilms() {
  let detailsLoaded = false;

  try {
    filmStatus.textContent = "";
    filmStatus.hidden = true;

    const films = await loadArray(filmsUrl, "film archive");
    const relationships = filmDetail ? await loadRelationships() : null;

    if (filmDetail) {
      const currentFilm = showFilmDetails(films, relationships);
      filmGrid.dataset.filmId = currentFilm.id;
      detailsLoaded = true;
    }

    const sortedFilms = [...films].sort((first, second) => {
      return (second.published || "").localeCompare(first.published || "");
    });
    const filmsWithArtwork = sortedFilms.filter(film => {
      return typeof film.poster === "string" && film.poster.trim().length > 0;
    });

    switch (filmGrid.dataset.filmView) {
      case "arrivals":
        showArrivals(filmsWithArtwork);
        break;
      case "archive":
        showFilmList(sortedFilms);
        break;
      case "search":
        await showSearchResults(sortedFilms);
        break;
      case "related":
        showRelatedFilms(films, sortedFilms, relationships);
        break;
      default:
        throw new Error("This page has an unknown film view.");
    }

  } catch (error) {
    if (filmDetail && !detailsLoaded && detailStatus) {
      detailStatus.textContent = `Unable to show film details. ${error.message}`;
      detailStatus.hidden = false;
    } else {
      filmStatus.textContent = `Unable to show films. ${error.message}`;
      filmStatus.hidden = false;
    }
  }
}

async function loadArray(url, name) {
  const response = await fetch(url);

  if (!response.ok) {
    throw new Error(`Could not load ${name} (${response.status}).`);
  }

  const records = await response.json();

  if (!Array.isArray(records)) {
    throw new Error(`The ${name} data has an unexpected format.`);
  }

  return records;
}

function showArrivals(films) {
  const arrivals = films.slice(0, 2);
  renderCards(arrivals, "arrival");

  if (arrivals.length === 0) {
    filmStatus.textContent = "No new arrivals with poster artwork are available.";
    filmStatus.hidden = false;
  }
}

function showFilmDetails(films, relationships) {
  const filmId = new URLSearchParams(window.location.search).get("filmId")
    || filmDetail.dataset.filmId;
  const film = films.find(record => record.id === filmId);

  if (!film) {
    throw new Error("The requested film was not found in the archive.");
  }

  document.title = `${film.title} | Short Film Archive`;
  filmDetail.querySelector("[data-film-breadcrumb]").textContent = film.title;
  filmDetail.querySelector("[data-film-title]").textContent = film.title;
  filmDetail.querySelector("[data-film-eyebrow]").textContent = [
    film.year,
    film.form
  ].filter(Boolean).join(" · ").toLocaleUpperCase();
  filmDetail.querySelector("[data-film-synopsis]").textContent =
    film.synopsis || "Synopsis unavailable.";

  const poster = filmDetail.querySelector("[data-film-poster]");
  const hasPoster = typeof film.poster === "string" && film.poster.trim().length > 0;
  poster.alt = hasPoster
    ? film.posterAlt || `Poster artwork for ${film.title}`
    : `Poster artwork unavailable for ${film.title}`;
  poster.addEventListener("error", () => {
    poster.alt = `Poster artwork unavailable for ${film.title}`;
    poster.src = placeholderPosterUrl;
  }, { once: true });
  poster.src = hasPoster
    ? `${archiveDirectory}${film.poster}`
    : placeholderPosterUrl;

  filmDetail.querySelector("[data-film-form]").textContent = film.form || "Not listed";
  filmDetail.querySelector("[data-film-genres]").textContent =
    film.genres?.join(", ") || "Not listed";
  filmDetail.querySelector("[data-film-year]").textContent =
    film.year?.toString() || "Not listed";
  filmDetail.querySelector("[data-film-runtime]").textContent =
    formatRuntime(film.runtimeSeconds);

  if (detailStatus) {
    detailStatus.textContent = "";
    detailStatus.hidden = true;
  }

  renderFilmTopics(film, relationships);
  setupWatchHistory(film);

  return film;
}

function renderFilmTopics(film, relationships) {
  const topicList = filmDetail.querySelector("[data-film-topics]");
  const topics = (relationships.taxonomyByFilm.get(film.id) || [])
    .filter(item => item.taxonomy === "theme");

  topicList.replaceChildren();

  if (topics.length === 0) {
    const emptyMessage = document.createElement("li");
    emptyMessage.textContent = "No topics listed.";
    topicList.appendChild(emptyMessage);
    return;
  }

  topics.forEach(topic => {
    const tag = document.createElement("li");
    tag.textContent = topic.term;
    topicList.appendChild(tag);
  });
}

function setupWatchHistory(film) {
  const watchButton = filmDetail.querySelector("[data-watch-button]");
  const watchIndicator = filmDetail.querySelector("[data-watch-indicator]");

  function updateWatchState(history) {
    const latestWatch = getLatestWatch(film.id, history);
    watchButton.textContent = latestWatch ? "Watch again" : "Watch film";
    watchIndicator.hidden = latestWatch === null;
    watchIndicator.textContent = latestWatch
      ? `Watched on ${formatWatchDate(latestWatch.watchedAt)}`
      : "";
  }

  try {
    updateWatchState(readWatchHistory());
  } catch (error) {
    watchButton.disabled = true;
    showWatchHistoryError(`Unable to load watch history. ${error.message}`);
  }

  watchButton.addEventListener("click", () => {
    try {
      updateWatchState(recordWatch(film.id));
    } catch (error) {
      showWatchHistoryError(`Unable to save watch history. ${error.message}`);
    }
  });
}

function showWatchHistoryError(message) {
  if (detailStatus) {
    detailStatus.textContent = message;
    detailStatus.hidden = false;
  }
}

function readWatchHistory() {
  let savedHistory;

  try {
    savedHistory = window.localStorage.getItem(watchHistoryKey);
  } catch (error) {
    throw new Error(`Browser storage is unavailable. ${error.message}`);
  }

  if (savedHistory === null) {
    return [];
  }

  let history;

  try {
    history = JSON.parse(savedHistory);
  } catch {
    throw new Error("Saved watch history is not valid JSON.");
  }

  const hasInvalidRecord = !Array.isArray(history) || history.some(record => {
    return !record
      || typeof record.filmId !== "string"
      || record.filmId.length === 0
      || typeof record.watchedAt !== "string"
      || Number.isNaN(Date.parse(record.watchedAt));
  });

  if (hasInvalidRecord) {
    throw new Error("Saved watch history has an unexpected format.");
  }

  return history;
}

function recordWatch(filmId) {
  const history = readWatchHistory();
  history.push({ filmId, watchedAt: new Date().toISOString() });

  try {
    window.localStorage.setItem(watchHistoryKey, JSON.stringify(history));
  } catch (error) {
    throw new Error(`Browser storage is unavailable. ${error.message}`);
  }

  return history;
}

function getLatestWatch(filmId, history) {
  let latestWatch = null;

  history.forEach(record => {
    if (record.filmId === filmId) {
      latestWatch = record;
    }
  });

  return latestWatch;
}

function formatWatchDate(watchedAt) {
  return new Intl.DateTimeFormat("en", {
    dateStyle: "medium",
    timeStyle: "short"
  }).format(new Date(watchedAt));
}

function showFilmList(films) {
  const filterContainer = document.querySelector("[data-film-filters]");

  if (!filterContainer) {
    throw new Error("The Films page is missing its genre filters.");
  }

  const watchedFilmIds = new Set(
    readWatchHistory().map(record => record.filmId)
  );
  const renderArchiveCards = archiveFilms => {
    const cards = archiveFilms.map(film => ({
      film,
      options: {
        context: "archive",
        watched: watchedFilmIds.has(film.id)
      }
    }));

    renderCards(cards);
  };
  const renderGenre = genre => {
    const filteredFilms = genre
      ? films.filter(film => (film.genres || []).includes(genre))
      : films;

    renderArchiveCards(filteredFilms);
    filmStatus.textContent = filteredFilms.length === 0
      ? "No films in this topic. Choose All to browse the full catalogue."
      : "";
    filmStatus.hidden = filteredFilms.length > 0;
    setFilmCount(genre
      ? `${filteredFilms.length} ${genre} films`
      : `${films.length} films`);
  };
  const genres = [...new Set(films.flatMap(film => film.genres || []))]
    .sort((first, second) => first.localeCompare(second));
  const filterButtons = new Map();
  filterContainer.replaceChildren();

  [null, ...genres].forEach(genre => {
    const button = document.createElement("button");
    button.className = "filter-chip";
    button.type = "button";
    button.textContent = genre || "All";
    button.setAttribute("aria-pressed", String(genre === null));
    button.addEventListener("click", () => {
      filterButtons.forEach((filterButton, filterGenre) => {
        filterButton.setAttribute("aria-pressed", String(filterGenre === genre));
      });

      renderGenre(genre);
    });

    filterButtons.set(genre, button);
    filterContainer.appendChild(button);
  });

  renderGenre(null);
}

async function showSearchResults(films) {
  const searchInput = document.querySelector("#film-search");
  const searchHeading = document.querySelector("[data-search-heading]");
  const searchGroups = document.querySelector("[data-search-groups]");
  const emptyState = document.querySelector("[data-search-empty]");
  const emptyMessage = document.querySelector("[data-search-empty-message]");
  const exactCount = document.querySelector("[data-exact-count]");
  const relatedCount = document.querySelector("[data-related-count]");
  const relatedGrid = document.querySelector("[data-related-results]");
  const relatedEmpty = document.querySelector("[data-related-empty]");
  const query = new URLSearchParams(window.location.search).get("q")?.trim()
    ?? searchInput?.value.trim()
    ?? "";
  const normalizedQuery = query.toLocaleLowerCase();

  if (searchInput) {
    searchInput.value = query;
  }

  if (searchHeading) {
    searchHeading.textContent = query
      ? `Results for "${query}"`
      : "Search the archive";
  }

  const exactMatches = normalizedQuery
    ? films.filter(film => film.title.toLocaleLowerCase().includes(normalizedQuery))
    : [];

  if (exactMatches.length === 0) {
    searchGroups.hidden = true;
    emptyState.hidden = false;
    emptyMessage.textContent = query
      ? `No exact title matches for "${query}". Did you mean to browse the full Films catalogue?`
      : "Enter a film title above, or browse the full Films catalogue.";
    setFilmCount(query ? "No title matches" : "Enter a film title");
    renderCards([], "search");
    relatedGrid.replaceChildren();
    return;
  }

  const relationships = await loadRelationships();
  const allRelatedFilms = findRelatedFilms(exactMatches, films, relationships);
  const relatedFilms = allRelatedFilms.slice(0, searchRelatedLimit);
  const watchedFilmIds = new Set(
    readWatchHistory().map(record => record.filmId)
  );
  const exactCards = exactMatches.map(film => ({
    film,
    options: {
      context: "search",
      watched: watchedFilmIds.has(film.id)
    }
  }));
  const relatedCards = relatedFilms.map(({ film, reasons }) => ({
    film,
    options: {
      context: "search",
      matchReasons: reasons.slice(0, 3),
      watched: watchedFilmIds.has(film.id)
    }
  }));

  searchGroups.hidden = false;
  emptyState.hidden = true;
  const exactCountLabel = `${exactMatches.length} exact ${exactMatches.length === 1
    ? "match"
    : "matches"}`;
  const relatedCountLabel = allRelatedFilms.length > relatedFilms.length
    ? `Showing ${relatedFilms.length} of ${allRelatedFilms.length} related films`
    : `${allRelatedFilms.length} related ${allRelatedFilms.length === 1 ? "film" : "films"}`;
  exactCount.textContent = exactCountLabel;
  relatedCount.textContent = relatedCountLabel;
  relatedEmpty.hidden = relatedFilms.length > 0;
  renderCards(exactCards, "search");
  renderCards(relatedCards, "search", relatedGrid);
  setFilmCount(`${exactCountLabel}; ${relatedCountLabel}`);

  if (allRelatedFilms.length === 0) {
    relatedEmpty.textContent = "No films share archive relationships with these title matches.";
  }
}

function showRelatedFilms(films, candidates, relationships) {
  const currentFilmId = filmGrid.dataset.filmId;
  const currentFilm = films.find(film => film.id === currentFilmId);

  if (!currentFilm) {
    throw new Error("The film for this related-films rail was not found.");
  }

  const relatedFilms = findRelatedFilms([currentFilm], candidates, relationships)
    .slice(0, 4);
  const watchedFilmIds = new Set(
    readWatchHistory().map(record => record.filmId)
  );

  const cards = relatedFilms.map(({ film, reasons }) => ({
    film,
    options: {
      context: "related",
      matchReasons: reasons.slice(0, 3),
      watched: watchedFilmIds.has(film.id)
    }
  }));
  renderCards(cards);
  const relatedEmpty = document.querySelector("[data-related-films-empty]");
  relatedEmpty.hidden = relatedFilms.length > 0;

  if (relatedFilms.length === 0) {
    filmStatus.textContent = "";
    filmStatus.hidden = true;
  }
}

function findRelatedFilms(sourceFilms, candidates, relationships) {
  const sourceIds = new Set(sourceFilms.map(film => film.id));

  return candidates
    .filter(candidate => !sourceIds.has(candidate.id))
    .map(film => {
      const reasons = new Set();
      let score = 0;

      sourceFilms.forEach(source => {
        const sourceReasons = getMatchReasons(source, film, relationships);
        score += sourceReasons.length;
        sourceReasons.forEach(reason => reasons.add(reason));
      });

      return {
        film,
        score,
        reasons: [...reasons].sort((first, second) => {
          return getReasonPriority(first) - getReasonPriority(second);
        })
      };
    })
    .filter(match => match.score > 0)
    .sort((first, second) => {
      return second.score - first.score
        || (second.film.published || "").localeCompare(first.film.published || "");
    });
}

async function loadRelationships() {
  const paths = [
    "film-taxonomy.json",
    "credits.json",
    "people.json",
    "companies.json",
    "honours.json",
    "festivals.json",
    "awards.json"
  ];
  const records = await Promise.all(
    paths.map(path => loadArray(`${stageThreeDirectory}${path}`, path))
  );

  return {
    taxonomyByFilm: groupBy(records[0], "filmId"),
    creditsByFilm: groupBy(records[1], "filmId"),
    peopleById: new Map(records[2].map(person => [person.id, person])),
    companiesById: new Map(records[3].map(company => [company.id, company])),
    honoursByFilm: groupBy(records[4], "filmId"),
    festivalsById: new Map(records[5].map(festival => [festival.id, festival])),
    awardsById: new Map(records[6].map(award => [award.id, award]))
  };
}

function groupBy(records, key) {
  return records.reduce((groups, record) => {
    const recordsForKey = groups.get(record[key]) || [];
    recordsForKey.push(record);
    groups.set(record[key], recordsForKey);
    return groups;
  }, new Map());
}

function getMatchReasons(currentFilm, candidate, relationships) {
  const reasons = new Set();
  const currentTaxonomy = relationships.taxonomyByFilm.get(currentFilm.id) || [];
  const candidateTaxonomy = relationships.taxonomyByFilm.get(candidate.id) || [];
  const candidateTerms = new Set(
    candidateTaxonomy.map(item => `${item.taxonomy}:${item.term}`)
  );

  currentTaxonomy.forEach(item => {
    if (candidateTerms.has(`${item.taxonomy}:${item.term}`)) {
      reasons.add(`Shared ${humanize(item.taxonomy)}: ${item.term}`);
    }
  });

  const currentCredits = relationships.creditsByFilm.get(currentFilm.id) || [];
  const candidatePeople = new Set(
    (relationships.creditsByFilm.get(candidate.id) || []).map(credit => credit.personId)
  );

  currentCredits.forEach(credit => {
    if (!candidatePeople.has(credit.personId)) {
      return;
    }

    const person = relationships.peopleById.get(credit.personId);
    if (person) {
      reasons.add(`Shared collaborator: ${person.name}`);
    }
  });

  const candidateCompanies = new Set(candidate.companyIds || []);
  (currentFilm.companyIds || []).forEach(companyId => {
    if (candidateCompanies.has(companyId)) {
      const company = relationships.companiesById.get(companyId);
      if (company) {
        reasons.add(`Same company: ${company.name}`);
      }
    }
  });

  const candidateHonours = relationships.honoursByFilm.get(candidate.id) || [];
  const candidateBodies = new Set(
    candidateHonours.map(honour => `${honour.bodyType}:${honour.bodyId}`)
  );

  (relationships.honoursByFilm.get(currentFilm.id) || []).forEach(honour => {
    if (!candidateBodies.has(`${honour.bodyType}:${honour.bodyId}`)) {
      return;
    }

    const bodyMap = honour.bodyType === "Festival"
      ? relationships.festivalsById
      : relationships.awardsById;
    const body = bodyMap.get(honour.bodyId);

    if (body) {
      reasons.add(`Same ${honour.bodyType.toLocaleLowerCase()}: ${body.name}`);
    }
  });

  return [...reasons]
    .sort((first, second) => getReasonPriority(first) - getReasonPriority(second));
}

function getReasonPriority(reason) {
  if (reason.startsWith("Shared collaborator:")) return 0;
  if (reason.startsWith("Shared theme:")) return 1;
  if (reason.startsWith("Shared genre:")) return 2;
  if (reason.startsWith("Shared technique:")) return 3;
  if (reason.startsWith("Shared form:")) return 4;
  if (reason.startsWith("Same company:")) return 5;
  if (reason.startsWith("Same festival:") || reason.startsWith("Same award:")) return 6;
  return 7;
}

function humanize(value) {
  return value.replace(/([a-z])([A-Z])/g, "$1 $2").toLocaleLowerCase();
}

function renderCards(filmsOrCards, context = "default", targetGrid = filmGrid) {
  const fragment = document.createDocumentFragment();

  filmsOrCards.forEach(item => {
    const film = item.film || item;
    const options = item.options || { context };
    fragment.appendChild(createFilmCard(film, options));
  });

  targetGrid.replaceChildren(fragment);
}

function setFilmCount(message) {
  const filmCount = document.querySelector("[data-film-count]");
  if (filmCount) {
    filmCount.textContent = message;
  }
}

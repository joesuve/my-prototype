import { useState } from 'react';
import { FilmGrid } from '../components/FilmCard.jsx';
import PaginationControls from '../components/PaginationControls.jsx';
import { Breadcrumbs, Layout } from '../components/SiteLayout.jsx';
import { findRelatedFilms, films } from '../archive-data.js';
import { useWatchHistory } from '../hooks/useWatchHistory.js';

const searchPageSize = 10;

function SearchPage() {
  const query = new URLSearchParams(window.location.search).get('q')?.trim() || '';
  const [exactPage, setExactPage] = useState(1);
  const [relatedPage, setRelatedPage] = useState(1);
  const { history, loadError } = useWatchHistory();
  const normalizedQuery = query.toLocaleLowerCase();
  const exactMatches = normalizedQuery
    ? films.filter(film => film.title.toLocaleLowerCase().includes(normalizedQuery))
    : [];
  const allRelatedFilms = exactMatches.length > 0
    ? findRelatedFilms(exactMatches)
    : [];
  const exactPageCount = Math.ceil(exactMatches.length / searchPageSize);
  const relatedPageCount = Math.ceil(allRelatedFilms.length / searchPageSize);
  const exactPageMatches = exactMatches.slice(
    (exactPage - 1) * searchPageSize,
    exactPage * searchPageSize
  );
  const relatedFilms = allRelatedFilms.slice(
    (relatedPage - 1) * searchPageSize,
    relatedPage * searchPageSize
  );
  const watchedFilmIds = new Set(history.map(record => record.filmId));
  const exactCards = exactPageMatches.map(film => ({
    film,
    watched: watchedFilmIds.has(film.id)
  }));
  const relatedCards = relatedFilms.map(({ film, reasons }) => ({
    film,
    reasons,
    watched: watchedFilmIds.has(film.id)
  }));
  const exactCountLabel = `${exactMatches.length} exact ${
    exactMatches.length === 1 ? 'match' : 'matches'
  }`;
  const exactPageLabel = exactMatches.length > searchPageSize
    ? `Showing ${(exactPage - 1) * searchPageSize + 1}-${Math.min(exactPage * searchPageSize, exactMatches.length)} of ${exactCountLabel}`
    : exactCountLabel;
  const relatedCountLabel = `${allRelatedFilms.length} related ${
      allRelatedFilms.length === 1 ? 'film' : 'films'
    }`;
  const relatedPageLabel = allRelatedFilms.length > searchPageSize
    ? `Showing ${(relatedPage - 1) * searchPageSize + 1}-${Math.min(relatedPage * searchPageSize, allRelatedFilms.length)} of ${relatedCountLabel}`
    : relatedCountLabel;

  return (
    <Layout>
      <main>
        <section className="film-collection" aria-labelledby="page-title">
          <Breadcrumbs items={[
            { label: 'Home', href: 'index.html' },
            { label: 'Search', current: true }
          ]} />
          <p className="page-eyebrow">FIND A FILM</p>
          <h1 id="page-title">
            {query ? `Results for "${query}"` : 'Search the archive'}
          </h1>
          <form className="search-form" action="search.html" method="get">
            <label htmlFor="film-search">Search by film title</label>
            <div className="search-controls">
              <input
                id="film-search"
                name="q"
                type="search"
                placeholder="Try a film title"
                defaultValue={query}
              />
              <button type="submit">Search</button>
            </div>
          </form>

          <section className="search-results" aria-labelledby="results-title">
            <h2 id="results-title">Search results</h2>
            <p className="archive-count" aria-live="polite">
              {exactMatches.length > 0
                ? `${exactCountLabel}; ${relatedCountLabel}`
                : query ? 'No title matches' : 'Enter a film title'}
            </p>
            {loadError && <p className="collection-status" role="status">{loadError}</p>}
            {exactMatches.length === 0 ? (
              <div className="search-empty-state">
                <p>
                  {query
                    ? `No exact title matches for "${query}". Did you mean to browse the full Films catalogue?`
                    : 'Enter a film title above, or browse the full Films catalogue.'}
                </p>
                <a className="browse-films-link" href="films.html">Browse all films</a>
              </div>
            ) : (
              <div className="search-result-groups">
                <section className="search-match-group" aria-labelledby="exact-title">
                  <h3 id="exact-title">Exact matches</h3>
                  <p className="search-match-count">{exactPageLabel}</p>
                  <FilmGrid cards={exactCards} context="search" className="film-grid--archive" />
                  <PaginationControls
                    page={exactPage}
                    pageCount={exactPageCount}
                    onPageChange={setExactPage}
                    ariaLabel="Exact match pages"
                  />
                </section>
                <section className="search-match-group" aria-labelledby="related-title">
                  <h3 id="related-title">Close / related names</h3>
                  <p className="search-match-count">{relatedPageLabel}</p>
                  {relatedFilms.length === 0 ? (
                    <p className="search-related-empty" role="status">
                      No films share archive relationships with these title matches.
                    </p>
                  ) : (
                    <FilmGrid
                      cards={relatedCards}
                      context="search"
                      className="film-grid--archive"
                    />
                  )}
                  <PaginationControls
                    page={relatedPage}
                    pageCount={relatedPageCount}
                    onPageChange={setRelatedPage}
                    ariaLabel="Related film pages"
                  />
                </section>
              </div>
            )}
          </section>
        </section>
      </main>
    </Layout>
  );
}

export default SearchPage;

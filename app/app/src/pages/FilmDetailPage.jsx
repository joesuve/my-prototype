import { useEffect } from 'react';
import { FilmGrid } from '../components/FilmCard.jsx';
import Poster from '../components/Poster.jsx';
import { Breadcrumbs, Layout } from '../components/SiteLayout.jsx';
import {
  films,
  findRelatedFilms,
  formatRuntime,
  getTopicsForFilm
} from '../archive-data.js';
import {
  formatWatchDate,
  getLatestWatch,
  useWatchHistory
} from '../hooks/useWatchHistory.js';

function FilmDetailPage() {
  const filmId = new URLSearchParams(window.location.search).get('filmId') || 'film-001';
  const film = films.find(record => record.id === filmId);
  const { history, loadError, actionError, recordWatch } = useWatchHistory();

  useEffect(() => {
    document.title = film
      ? `${film.title} | Short Film Archive`
      : 'Film not found | Short Film Archive';
  }, [film]);

  if (!film) {
    return (
      <Layout>
        <main>
          <section className="film-collection">
            <p className="collection-status" role="status">
              The requested film was not found in the archive.
            </p>
          </section>
        </main>
      </Layout>
    );
  }

  const latestWatch = getLatestWatch(film.id, history);
  const topics = getTopicsForFilm(film.id);
  const relatedFilms = findRelatedFilms([film]).slice(0, 4);
  const relatedCards = relatedFilms.map(({ film: relatedFilm, reasons }) => ({
    film: relatedFilm,
    reasons,
    watched: history.some(record => record.filmId === relatedFilm.id)
  }));

  return (
    <Layout>
      <main>
        <article className="film-detail" aria-labelledby="page-title">
          <Breadcrumbs items={[
            { label: 'Home', href: 'index.html' },
            { label: 'Films', href: 'films.html' },
            { label: film.title, current: true }
          ]} />
          {(loadError || actionError) && (
            <p className="collection-status" role="status">{actionError || loadError}</p>
          )}
          <div className="film-detail-layout">
            <Poster
              className="film-detail-poster"
              poster={film.poster}
              alt={film.posterAlt || `Poster artwork for ${film.title}`}
            />
            <div className="film-detail-copy">
              <p className="page-eyebrow">
                {[film.year, film.form].filter(Boolean).join(' · ').toLocaleUpperCase()}
              </p>
              <h1 id="page-title">{film.title}</h1>
              <p className="film-summary">{film.synopsis || 'Synopsis unavailable.'}</p>
              <dl className="film-facts">
                <div><dt>Form</dt><dd>{film.form || 'Not listed'}</dd></div>
                <div><dt>Genres</dt><dd>{film.genres?.join(', ') || 'Not listed'}</dd></div>
                <div><dt>Year</dt><dd>{film.year?.toString() || 'Not listed'}</dd></div>
                <div><dt>Runtime</dt><dd>{formatRuntime(film.runtimeSeconds)}</dd></div>
              </dl>
              <section className="film-topics" aria-labelledby="topics-title">
                <h2 id="topics-title">Topics</h2>
                <ul className="film-topic-list">
                  {topics.length > 0
                    ? topics.map(topic => <li key={topic.term}>{topic.term}</li>)
                    : <li>No topics listed.</li>}
                </ul>
              </section>
              <div className="film-watch">
                <button
                  className="watch-button"
                  type="button"
                  disabled={Boolean(loadError)}
                  onClick={() => recordWatch(film.id)}
                >
                  {latestWatch ? 'Watch again' : 'Watch film'}
                </button>
                {latestWatch && (
                  <p className="watched-indicator film-watch-status" aria-live="polite">
                    Watched on {formatWatchDate(latestWatch.watchedAt)}
                  </p>
                )}
              </div>
            </div>
          </div>
        </article>

        <section className="related-section" aria-labelledby="related-title">
          <h2 id="related-title">Related films</h2>
          {relatedFilms.length === 0 ? (
            <div className="related-empty-state" role="status">
              <p>No related films yet.</p>
              <a className="browse-films-link" href="films.html">Browse all films</a>
            </div>
          ) : (
            <FilmGrid
              cards={relatedCards}
              context="related"
              className="film-grid--archive"
            />
          )}
        </section>
      </main>
    </Layout>
  );
}

export default FilmDetailPage;

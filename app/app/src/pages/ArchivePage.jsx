import { useState } from 'react';
import { FilmGrid } from '../components/FilmCard.jsx';
import PaginationControls from '../components/PaginationControls.jsx';
import { Breadcrumbs, Layout } from '../components/SiteLayout.jsx';
import { films } from '../archive-data.js';
import { useWatchHistory } from '../hooks/useWatchHistory.js';

function ArchivePage() {
  const [genre, setGenre] = useState(null);
  const [page, setPage] = useState(1);
  const { history, loadError } = useWatchHistory();
  const pageSize = 12;
  const genres = [...new Set(films.flatMap(film => film.genres || []))]
    .sort((first, second) => first.localeCompare(second));
  const visibleFilms = genre
    ? films.filter(film => (film.genres || []).includes(genre))
    : films;
  const pageCount = Math.ceil(visibleFilms.length / pageSize);
  const firstFilmIndex = (page - 1) * pageSize;
  const pagedFilms = visibleFilms.slice(firstFilmIndex, firstFilmIndex + pageSize);
  const watchedFilmIds = new Set(history.map(record => record.filmId));
  const cards = pagedFilms.map(film => ({
    film,
    watched: watchedFilmIds.has(film.id)
  }));
  const countLabel = visibleFilms.length === 0
    ? `0${genre ? ` ${genre}` : ''} films`
    : `Showing ${firstFilmIndex + 1}-${Math.min(firstFilmIndex + pageSize, visibleFilms.length)} of ${visibleFilms.length}${genre ? ` ${genre}` : ''} films`;

  return (
    <Layout>
      <main>
        <section className="film-collection" aria-labelledby="page-title">
          <Breadcrumbs items={[
            { label: 'Home', href: 'index.html' },
            { label: 'Films', current: true }
          ]} />
          <p className="page-eyebrow">THE ARCHIVE</p>
          <h1 id="page-title">Films</h1>
          <div className="genre-filters" role="group" aria-label="Filter films by genre">
            {[null, ...genres].map(item => (
              <button
                key={item || 'all'}
                className="filter-chip"
                type="button"
                aria-pressed={genre === item}
                onClick={() => {
                  setGenre(item);
                  setPage(1);
                }}
              >
                {item || 'All'}
              </button>
            ))}
          </div>
          <p className="archive-count" aria-live="polite">
            {countLabel}
          </p>
          {loadError && <p className="collection-status" role="status">{loadError}</p>}
          {visibleFilms.length === 0 && (
            <p className="collection-status" role="status">
              No films in this topic. Choose All to browse the full catalogue.
            </p>
          )}
          <FilmGrid cards={cards} className="film-grid--archive" />
          <PaginationControls
            page={page}
            pageCount={pageCount}
            onPageChange={setPage}
            ariaLabel="Film pages"
          />
        </section>
      </main>
    </Layout>
  );
}

export default ArchivePage;

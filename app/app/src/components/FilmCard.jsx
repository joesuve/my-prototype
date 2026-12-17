import {
  formatPublishedDate,
  formatRuntime
} from '../archive-data.js';
import Poster from './Poster.jsx';

function FilmCard({ film, context = 'archive', matchReasons = [], watched = false }) {
  const isArrival = context === 'arrival';
  const reasons = matchReasons.slice(0, 3);

  return (
    <article className={`film-card${isArrival ? ' arrival-card' : ''}`}>
      <a
        className={isArrival ? 'arrival-card-link' : 'film-card-link'}
        href={`film-detail.html?filmId=${encodeURIComponent(film.id)}`}
        aria-label={`View details for ${film.title}`}
      >
        <Poster
          className={`film-poster${isArrival ? ' arrival-poster' : ''}`}
          poster={film.poster}
          alt={film.posterAlt || `Poster artwork for ${film.title}`}
        />
        <div className={isArrival ? 'arrival-copy' : 'film-copy'}>
          <h2>{film.title}</h2>
          <p>
            {[
              formatRuntime(film.runtimeSeconds),
              film.year,
              film.form,
              ...(film.genres || [])
            ].filter(Boolean).join(' · ')}
          </p>
          {film.published && (
            <p className="film-published">
              Published {formatPublishedDate(film.published)}
            </p>
          )}
          {reasons.length > 0 && (
            <ul className="film-match-reasons">
              {reasons.map(reason => <li key={reason}>{reason}</li>)}
            </ul>
          )}
          {watched && <span className="watched-indicator">Watched</span>}
        </div>
      </a>
    </article>
  );
}

function FilmGrid({ cards, context = 'archive', className = '' }) {
  return (
    <div className={`film-grid ${className}`.trim()}>
      {cards.map(({ film, reasons = [], watched = false }) => (
        <FilmCard
          key={film.id}
          film={film}
          context={context}
          matchReasons={reasons}
          watched={watched}
        />
      ))}
    </div>
  );
}

export { FilmCard, FilmGrid };

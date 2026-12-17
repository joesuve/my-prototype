import { FilmCard } from '../components/FilmCard.jsx';
import { Layout } from '../components/SiteLayout.jsx';
import { films } from '../archive-data.js';

function NewArrivalsPage() {
  const arrivals = films
    .filter(film => typeof film.poster === 'string' && film.poster.trim())
    .slice(0, 2);

  return (
    <Layout>
      <main>
        <section className="film-collection" aria-labelledby="page-title">
          <h1 id="page-title">New Arrivals</h1>
          {arrivals.length === 0 && (
            <p className="collection-status" role="status">
              No new arrivals with poster artwork are available.
            </p>
          )}
          <div className="arrival-grid">
            {arrivals.map(film => (
              <FilmCard key={film.id} film={film} context="arrival" />
            ))}
          </div>
        </section>
      </main>
    </Layout>
  );
}

export default NewArrivalsPage;

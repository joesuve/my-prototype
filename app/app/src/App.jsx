import ArchivePage from './pages/ArchivePage.jsx';
import FilmDetailPage from './pages/FilmDetailPage.jsx';
import NewArrivalsPage from './pages/NewArrivalsPage.jsx';
import SearchPage from './pages/SearchPage.jsx';

function App() {
  const path = window.location.pathname;

  if (path.endsWith('/films.html')) return <ArchivePage />;
  if (path.endsWith('/search.html')) return <SearchPage />;
  if (path.endsWith('/film-detail.html')) return <FilmDetailPage />;
  return <NewArrivalsPage />;
}

export default App;

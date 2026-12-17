function Breadcrumbs({ items }) {
  return (
    <nav className="breadcrumbs" aria-label="Breadcrumb">
      <ol>
        {items.map(item => (
          <li key={item.label} aria-current={item.current ? 'page' : undefined}>
            {item.current ? item.label : <a href={item.href}>{item.label}</a>}
          </li>
        ))}
      </ol>
    </nav>
  );
}

function Header() {
  return (
    <header className="site-header">
      <div className="header-inner">
        <a className="wordmark" href="index.html">SHORT FILM ARCHIVE</a>
        <nav className="site-nav" aria-label="Main navigation">
          <a href="films.html">Films</a>
          <a href="search.html">Search</a>
        </nav>
      </div>
    </header>
  );
}

function Footer() {
  return (
    <footer className="site-footer">
      <div className="footer-inner">
        <span>Short Film Archive</span>
        <span>Fictional archive for learning purposes</span>
      </div>
    </footer>
  );
}

function Layout({ children }) {
  return (
    <>
      <Header />
      {children}
      <Footer />
    </>
  );
}

export { Breadcrumbs, Layout };

# Short Film Archive Showcase

The homepage shows the two most recently published archive films with poster
artwork. The Films page lists every archive film that has poster artwork,
ordered newest first.

New Arrival cards link to `film-detail.html` with the selected film ID. The
detail page loads that film's archive data and related-film rail; opening the
detail page without an ID continues to show The Quiet Cartographer.

The Films page has a Home › Films breadcrumb, genre filters, and catalogue
cards that link to the selected film's detail page.

Both pages load Stage 3 film data from
`datasets/fictional-film-archive/stage-3-connected-archive/films.json` using
`js/archive-pages.js`. Film cards are rendered by the shared
`js/film-card.js` component on the Films, Search, and Film Detail pages.

The related-films rail uses shared taxonomy terms, credits, companies, and
festival or award honours from Stage 3. Run the site through a local web server
so the browser can fetch the JSON and poster images. Persistent watched-state
integration is handled by the Film Detail issue.

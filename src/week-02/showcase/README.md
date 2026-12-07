# Short Film Archive Showcase

The homepage shows the two most recently published archive films with poster
artwork. The Films page lists every archive film that has poster artwork,
ordered newest first.

Both pages load Stage 3 film data from
`datasets/fictional-film-archive/stage-3-connected-archive/films.json` using
`js/archive-pages.js`. Film cards are rendered by the shared
`js/film-card.js` component on the Films, Search, and Film Detail pages.

The related-films rail uses shared taxonomy terms, credits, companies, and
festival or award honours from Stage 3. Run the site through a local web server
so the browser can fetch the JSON and poster images. Persistent watched-state
integration is handled by the Film Detail issue.

# Short Film Archive Showcase

The homepage shows the two most recently published archive films with poster
artwork. The Films page lists every archive film, ordered newest first, and
uses a placeholder cover when poster artwork is missing.

Posterless films also use the placeholder in Search, related cards, and detail
pages; New Arrivals remain limited to films with artwork. An empty genre filter
directs visitors to All, and an empty related-films rail links back to Films.

New Arrival cards link to `film-detail.html` with the selected film ID. The
detail page loads that film's archive data and related-film rail; opening the
detail page without an ID continues to show The Quiet Cartographer.

The Films page has a Home › Films breadcrumb, genre filters, and catalogue
cards that link to the selected film's detail page.

The Search page groups title matches separately from films related through
Stage 3 archive taxonomy and relationships. It shows up to ten related films
and reports the total number of related matches. Both groups link to the
selected film's detail page, and the empty state links to the Films catalogue.

The homepage, Films, Search, and Film Detail pages load Stage 3 film data from
`datasets/fictional-film-archive/stage-3-connected-archive/films.json` using
`js/archive-pages.js`. Film cards are rendered by the shared
`js/film-card.js` component on the homepage, Films, Search, and Film Detail
pages.

The related-films rail uses shared taxonomy terms, credits, companies, and
festival or award honours from Stage 3. Run the site through a local web server
so the browser can fetch the JSON and poster images. Persistent watched-state
is stored in browser local storage. Each watch is retained, and the latest
watch appears on the film detail page and as an indicator on Films, Search, and
related-film cards.

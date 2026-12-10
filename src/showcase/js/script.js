
const films = [
  {
    id: 1,
    title: "The Last Light",
    description: "A fictional short film about memory and changing relationships.",
    camera: "ARRI Alexa Mini",
    actor: "Alex Morgan",
    genre: "Drama",
    director: "Jamie Ellis",
    cinematographer: "Sam Taylor",
    format: "Digital",
    editor: "Robin Lee",
    composer: "Chris James",
    image: "",
    youtube: ""
  },
  {
    id: 2,
    title: "After the Rain",
    description: "A story about two people reconnecting after many years.",
    camera: "ARRI Alexa Mini",
    actor: "Alex Morgan",
    genre: "Drama",
    director: "Taylor Reed",
    cinematographer: "Sam Taylor",
    format: "Digital",
    editor: "Morgan Blake",
    composer: "Jordan Smith",
    image: "",
    youtube: ""
  },
  {
    id: 3,
    title: "Blue Hour",
    description: "A visual story exploring isolation and city life.",
    camera: "RED Komodo",
    actor: "Jamie Park",
    genre: "Drama",
    director: "Jamie Ellis",
    cinematographer: "Casey Brown",
    format: "Digital",
    editor: "Robin Lee",
    composer: "Alex Green",
    image: "",
    youtube: ""
  },
  {
    id: 4,
    title: "Small Worlds",
    description: "A light-hearted story about friendship and unexpected encounters.",
    camera: "16mm Film",
    actor: "Morgan Blake",
    genre: "Comedy",
    director: "Taylor Reed",
    cinematographer: "Sam Taylor",
    format: "16mm",
    editor: "Robin Lee",
    composer: "Chris James",
    image: "",
    youtube: ""
  },
  {
    id: 5,
    title: "The Quiet Room",
    description: "A psychological short film about memory and identity.",
    camera: "RED Komodo",
    actor: "Alex Morgan",
    genre: "Thriller",
    director: "Jamie Ellis",
    cinematographer: "Casey Brown",
    format: "Digital",
    editor: "Morgan Blake",
    composer: "Jordan Smith",
    image: "",
    youtube: ""
  }
];

const relationshipLabels = {
  camera: "Same camera",
  actor: "Same actor",
  genre: "Same genre",
  director: "Same director",
  cinematographer: "Same cinematographer",
  format: "Same film format",
  editor: "Same editor",
  composer: "Same composer"
};

let currentFilm = films[0];
let selectedFilter = "all";
let visitedFilms = [currentFilm.id];

const title = document.getElementById("film-title");
const description = document.getElementById("film-description");
const details = document.getElementById("film-details");
const watchLink = document.getElementById("watch-link");
const recommendations = document.getElementById("recommendations");
const history = document.getElementById("history");

function getConnections(filmA, filmB) {
  return Object.keys(relationshipLabels).filter(key =>
    filmA[key] && filmA[key] === filmB[key]
  );
}

function displayFilm(film) {
  currentFilm = film;

  title.textContent = film.title;
  description.textContent = film.description;

  details.innerHTML = "";

  Object.keys(relationshipLabels).forEach(key => {
    const line = document.createElement("div");
    line.textContent = `${relationshipLabels[key]}: ${film[key]}`;
    details.appendChild(line);
  });

  const featuredImage = document.getElementById("featured-image");
  featuredImage.replaceChildren();

  if (film.image) {
    const img = document.createElement("img");
    img.src = film.image;
    img.alt = film.title;
    img.style.width = "100%";
    img.style.height = "300px";
    img.style.objectFit = "cover";
    featuredImage.appendChild(img);
  } else {
    featuredImage.textContent = "FILM IMAGE";
  }

  if (film.youtube) {
    watchLink.href = film.youtube;
    watchLink.style.display = "inline-block";
  } else {
    watchLink.removeAttribute("href");
    watchLink.style.display = "none";
  }

  displayRecommendations();
  displayHistory();
}

function displayRecommendations() {
  recommendations.replaceChildren();

  const relatedFilms = films.filter(film => {
    if (film.id === currentFilm.id) return false;
    if (visitedFilms.includes(film.id)) return false;

    const connections = getConnections(currentFilm, film);

    if (selectedFilter === "all") {
      return connections.length > 0;
    }

    return connections.includes(selectedFilter);
  });

  if (relatedFilms.length === 0) {
    const message = document.createElement("p");
    message.textContent = "No more films match this connection.";
    recommendations.appendChild(message);
    return;
  }

  relatedFilms.forEach(film => {
    const connections = getConnections(currentFilm, film);

    const card = document.createElement("article");
    card.className = "film-card";
    card.tabIndex = 0;

    const thumbnail = document.createElement("div");
    thumbnail.className = "thumbnail";

    if (film.image) {
      const img = document.createElement("img");
      img.src = film.image;
      img.alt = film.title;
      thumbnail.appendChild(img);
    } else {
      thumbnail.textContent = "FILM IMAGE";
    }

    const filmTitle = document.createElement("h3");
    filmTitle.textContent = film.title;

    const connectionText = document.createElement("p");
    connectionText.textContent = connections
      .map(key => `${relationshipLabels[key]}: ${film[key]}`)
      .join(" · ");

    card.append(thumbnail, filmTitle, connectionText);

    card.addEventListener("click", () => selectFilm(film));
    card.addEventListener("keydown", event => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        selectFilm(film);
      }
    });

    recommendations.appendChild(card);
  });
}

function selectFilm(film) {
  currentFilm = film;
  visitedFilms.push(film.id);
  displayFilm(film);
}

function displayHistory() {
  const journey = visitedFilms
    .map(id => films.find(film => film.id === id).title);

  history.textContent = journey.join(" → ");
}

document.getElementById("filters").addEventListener("click", event => {
  const button = event.target.closest("button[data-filter]");
  if (!button) return;

  selectedFilter = button.dataset.filter;

  document.querySelectorAll(".filters button").forEach(item => {
    item.classList.remove("active");
  });

  button.classList.add("active");
  displayRecommendations();
});

document.getElementById("reset-button").addEventListener("click", () => {
  visitedFilms = [films[0].id];
  selectedFilter = "all";

  document.querySelectorAll(".filters button").forEach(button => {
    button.classList.toggle("active", button.dataset.filter === "all");
  });

  displayFilm(films[0]);
});

displayFilm(currentFilm);

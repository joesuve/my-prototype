/* =========================================================
   SHORT FILM JOURNEY
   Directors Notes — Proof of Concept

   Automatically discovers short films in:
   resources/video/

   No manually maintained filename list.
   No videos.json.
   No folder picker.

   IMPORTANT:
   This requires the web server to expose a directory listing
   for resources/video/. Browser JavaScript cannot directly
   inspect a server folder.
   ========================================================= */


/* =========================================================
   CONFIGURATION
   ========================================================= */

const CONFIG = {
  videoFolder: "resources/video/",

  supportedExtensions: [
    ".mp4",
    ".webm",
    ".mov",
    ".m4v",
    ".ogv"
  ],

  frameSamples: 8,

  creditStart: 0.72,
  creditEnd: 0.98,

  maxRecommendations: 3
};


/* =========================================================
   APPLICATION STATE
   ========================================================= */

const state = {
  films: [],
  currentFilm: null,
  visitedFilms: [],
  ocrWorker: null,
  loading: false
};


/* =========================================================
   METADATA RELATIONSHIPS
   ========================================================= */

const relationshipFields = {
  director: {
    label: "Same director",
    weight: 5
  },

  cinematographer: {
    label: "Same cinematographer",
    weight: 5
  },

  camera: {
    label: "Same camera",
    weight: 4
  },

  actor: {
    label: "Same actor",
    weight: 4
  },

  editor: {
    label: "Same editor",
    weight: 4
  },

  composer: {
    label: "Same composer",
    weight: 3
  },

  soundDesigner: {
    label: "Same sound designer",
    weight: 3
  },

  productionDesigner: {
    label: "Same production designer",
    weight: 3
  },

  producer: {
    label: "Same producer",
    weight: 3
  },

  screenwriter: {
    label: "Same screenwriter",
    weight: 3
  },

  filmFormat: {
    label: "Same film format",
    weight: 2
  },

  genre: {
    label: "Same genre",
    weight: 2
  }
};


/* =========================================================
   START APPLICATION
   ========================================================= */

document.addEventListener("DOMContentLoaded", startApp);

async function startApp() {
  if (state.loading) return;

  state.loading = true;

  try {
    setStatus("Discovering short films...");

    await discoverShortFilms();

    if (state.films.length === 0) {
      setStatus(
        "No short films found. Check that resources/video/ contains video files and that the server allows directory listings."
      );
      return;
    }

    updateFilmCount();

    setStatus(
      `Found ${state.films.length} short films. Analysing available credits...`
    );

    await analyseAllFilms();

    if (state.films.length > 0) {
      selectFilm(state.films[0].id, false);
    }

    setStatus(
      `Ready. ${state.films.length} short films discovered.`
    );

  } catch (error) {
    console.error("Short Film Journey error:", error);

    setStatus(
      error.message || "Something went wrong loading the short films."
    );

  } finally {
    state.loading = false;
  }
}


/* =========================================================
   AUTOMATIC SHORT-FILM DISCOVERY
   ========================================================= */

/*
   Requests the video folder itself.

   If the server returns an HTML directory listing,
   the links are inspected and video filenames extracted.

   This means adding a new video to the folder does not
   require editing a separate filename list.
*/

async function discoverShortFilms() {
  const response = await fetch(CONFIG.videoFolder, {
    method: "GET",
    cache: "no-store"
  });

  if (!response.ok) {
    throw new Error(
      `Cannot access ${CONFIG.videoFolder}. Server returned ${response.status}.`
    );
  }

  const html = await response.text();

  const documentContent = new DOMParser().parseFromString(
    html,
    "text/html"
  );

  const links = Array.from(
    documentContent.querySelectorAll("a[href]")
  );

  const discoveredFiles = links
    .map(link => link.getAttribute("href"))
    .filter(Boolean)
    .map(href => {
      try {
        return new URL(href, window.location.origin + "/" + CONFIG.videoFolder).href;
      } catch {
        return null;
      }
    })
    .filter(Boolean)
    .filter(url => {
      const pathname = new URL(url).pathname.toLowerCase();

      return CONFIG.supportedExtensions.some(extension =>
        pathname.endsWith(extension)
      );
    })
    .filter(url => {
      const parsed = new URL(url);

      return parsed.origin === window.location.origin;
    });

  const uniqueFiles = [...new Set(discoveredFiles)];

  state.films = uniqueFiles.map((url, index) => {
    const filename = decodeURIComponent(
      new URL(url).pathname.split("/").pop()
    );

    return {
      id: `short-film-${index + 1}`,
      filename,
      title: filenameToTitle(filename),
      url,

      metadata: createEmptyMetadata(),

      ocrText: "",
      analysisComplete: false,
      analysisError: null
    };
  });

  console.log(
    "Automatically discovered short films:",
    state.films.map(film => film.filename)
  );
}


/* =========================================================
   EMPTY METADATA STRUCTURE
   ========================================================= */

function createEmptyMetadata() {
  return {
    director: [],
    cinematographer: [],
    camera: [],
    actor: [],
    editor: [],
    composer: [],
    soundDesigner: [],
    productionDesigner: [],
    producer: [],
    screenwriter: [],
    filmFormat: [],
    genre: []
  };
}


/* =========================================================
   CONVERT FILENAME TO DISPLAY TITLE
   ========================================================= */

function filenameToTitle(filename) {
  return filename
    .replace(/\.[^/.]+$/, "")
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/\b\w/g, letter => letter.toUpperCase());
}


/* =========================================================
   ANALYSE ALL SHORT FILMS
   ========================================================= */

async function analyseAllFilms() {
  for (let index = 0; index < state.films.length; index++) {
    const film = state.films[index];

    setStatus(
      `Analysing short film ${index + 1} of ${state.films.length}: ${film.title}`
    );

    try {
      await analyseFilm(film);

    } catch (error) {
      film.analysisError = error.message;

      console.warn(
        `Could not analyse ${film.title}:`,
        error
      );
    }
  }
}


/* =========================================================
   ANALYSE INDIVIDUAL SHORT FILM
   ========================================================= */

async function analyseFilm(film) {
  const video = document.createElement("video");

  video.preload = "auto";
  video.muted = true;
  video.playsInline = true;
  video.crossOrigin = "anonymous";
  video.src = film.url;

  try {
    await waitForVideoMetadata(video);

    const frames = await captureCreditFrames(video);

    const text = await recogniseFrames(frames);

    film.ocrText = text;

    film.metadata = extractMetadata(text);

    film.analysisComplete = true;

    console.log(
      `Short film analysed: ${film.title}`,
      film.metadata
    );

  } finally {
    video.removeAttribute("src");
    video.load();
  }
}


/* =========================================================
   WAIT FOR VIDEO TO LOAD
   ========================================================= */

function waitForVideoMetadata(video) {
  return new Promise((resolve, reject) => {
    const timeout = setTimeout(() => {
      cleanup();

      reject(
        new Error("Timed out while loading the short film.")
      );
    }, 30000);

    function cleanup() {
      clearTimeout(timeout);

      video.removeEventListener(
        "loadedmetadata",
        onLoaded
      );

      video.removeEventListener(
        "error",
        onError
      );
    }

    function onLoaded() {
      cleanup();
      resolve();
    }

    function onError() {
      cleanup();

      reject(
        new Error("The short film could not be loaded.")
      );
    }

    video.addEventListener(
      "loadedmetadata",
      onLoaded,
      { once: true }
    );

    video.addEventListener(
      "error",
      onError,
      { once: true }
    );

    video.load();
  });
}


/* =========================================================
   CAPTURE FRAMES FROM THE END OF THE SHORT FILM
   ========================================================= */

async function captureCreditFrames(video) {
  const canvas = document.createElement("canvas");

  const context = canvas.getContext("2d");

  canvas.width = 1280;
  canvas.height = 720;

  const frames = [];

  const start = video.duration * CONFIG.creditStart;
  const end = video.duration * CONFIG.creditEnd;

  for (let i = 0; i < CONFIG.frameSamples; i++) {
    const progress =
      i / Math.max(CONFIG.frameSamples - 1, 1);

    const timestamp =
      start + (end - start) * progress;

    try {
      await seekVideo(video, timestamp);

      context.drawImage(
        video,
        0,
        0,
        canvas.width,
        canvas.height
      );

      frames.push(canvas.toDataURL("image/png"));

    } catch (error) {
      console.warn(
        "Could not capture frame:",
        timestamp,
        error
      );
    }
  }

  return frames;
}


/* =========================================================
   SEEK TO A VIDEO TIMESTAMP
   ========================================================= */

function seekVideo(video, timestamp) {
  return new Promise((resolve, reject) => {
    const safeTime = Math.min(
      Math.max(timestamp, 0),
      Math.max(video.duration - 0.1, 0)
    );

    const timeout = setTimeout(() => {
      cleanup();

      reject(
        new Error("Timed out seeking through video.")
      );
    }, 10000);

    function cleanup() {
      clearTimeout(timeout);

      video.removeEventListener(
        "seeked",
        onSeeked
      );

      video.removeEventListener(
        "error",
        onError
      );
    }

    function onSeeked() {
      cleanup();
      resolve();
    }

    function onError() {
      cleanup();

      reject(
        new Error("Video seeking failed.")
      );
    }

    video.addEventListener(
      "seeked",
      onSeeked,
      { once: true }
    );

    video.addEventListener(
      "error",
      onError,
      { once: true }
    );

    video.currentTime = safeTime;
  });
}


/* =========================================================
   OCR — READ VISIBLE END CREDITS
   ========================================================= */

async function getOCRWorker() {
  if (state.ocrWorker) {
    return state.ocrWorker;
  }

  if (typeof Tesseract === "undefined") {
    throw new Error(
      "Tesseract OCR has not loaded. Check your internet connection."
    );
  }

  state.ocrWorker = await Tesseract.createWorker("eng");

  return state.ocrWorker;
}


async function recogniseFrames(frames) {
  if (!frames.length) return "";

  const worker = await getOCRWorker();

  let combinedText = "";

  for (let index = 0; index < frames.length; index++) {
    setStatus(
      `Reading short-film credits: frame ${index + 1} of ${frames.length}`
    );

    try {
      const result = await worker.recognize(frames[index]);

      const recognisedText = result?.data?.text || "";

      combinedText += "\n" + recognisedText;

    } catch (error) {
      console.warn("OCR frame failed:", error);
    }
  }

  return combinedText;
}


/* =========================================================
   EXTRACT PRODUCTION METADATA
   ========================================================= */

function extractMetadata(text) {
  const metadata = createEmptyMetadata();

  if (!text || !text.trim()) {
    return metadata;
  }

  const patterns = {
    director: [
      /(?:directed by|director)\s*[:\-]?\s*([^\n]+)/gi
    ],

    cinematographer: [
      /(?:cinematography by|cinematographer|director of photography|d\.?o\.?p\.?)\s*[:\-]?\s*([^\n]+)/gi
    ],

    actor: [
      /(?:starring|cast|featuring|with)\s*[:\-]?\s*([^\n]+)/gi
    ],

    editor: [
      /(?:edited by|editor|editing)\s*[:\-]?\s*([^\n]+)/gi
    ],

    composer: [
      /(?:music by|original score by|composer)\s*[:\-]?\s*([^\n]+)/gi
    ],

    soundDesigner: [
      /(?:sound design by|sound designer|sound by)\s*[:\-]?\s*([^\n]+)/gi
    ],

    productionDesigner: [
      /(?:production design by|production designer)\s*[:\-]?\s*([^\n]+)/gi
    ],

    producer: [
      /(?:produced by|producer)\s*[:\-]?\s*([^\n]+)/gi
    ],

    screenwriter: [
      /(?:written by|screenplay by|screenwriter|writer)\s*[:\-]?\s*([^\n]+)/gi
    ]
  };

  for (const [field, fieldPatterns] of Object.entries(patterns)) {
    for (const pattern of fieldPatterns) {
      let match;

      while ((match = pattern.exec(text)) !== null) {
        const value = cleanValue(match[1]);

        if (isUsefulValue(value)) {
          metadata[field].push(value);
        }
      }
    }
  }

  extractCamera(text, metadata);

  extractFilmFormat(text, metadata);

  extractGenre(text, metadata);

  for (const field of Object.keys(metadata)) {
    metadata[field] = removeDuplicates(metadata[field]);
  }

  return metadata;
}


/* =========================================================
   CAMERA RECOGNITION
   ========================================================= */

function extractCamera(text, metadata) {
  const cameraNames = [
    "ARRI Alexa Mini",
    "ARRI Alexa 35",
    "ARRI Alexa LF",
    "ARRI Alexa",
    "RED Komodo",
    "RED Raptor",
    "RED Dragon",
    "RED Epic",
    "Sony FX6",
    "Sony FX9",
    "Sony Venice",
    "Blackmagic Pocket Cinema Camera",
    "Blackmagic URSA",
    "Canon C300",
    "Canon C500",
    "Panavision"
  ];

  for (const camera of cameraNames) {
    const escaped = camera.replace(
      /[.*+?^${}()|[\]\\]/g,
      "\\$&"
    );

    const expression = new RegExp(
      escaped,
      "gi"
    );

    const matches = text.match(expression) || [];

    metadata.camera.push(...matches);
  }
}


/* =========================================================
   FILM FORMAT RECOGNITION
   ========================================================= */

function extractFilmFormat(text, metadata) {
  const formats = [
    { pattern: /\bsuper\s?16\b/gi, value: "Super 16mm" },
    { pattern: /\b16\s?mm\b/gi, value: "16mm" },
    { pattern: /\bsuper\s?8\b/gi, value: "Super 8mm" },
    { pattern: /\b8\s?mm\b/gi, value: "8mm" },
    { pattern: /\b35\s?mm\b/gi, value: "35mm" },
    { pattern: /\b65\s?mm\b/gi, value: "65mm" },
    { pattern: /\bdigital\b/gi, value: "Digital" }
  ];

  for (const format of formats) {
    if (format.pattern.test(text)) {
      metadata.filmFormat.push(format.value);
    }

    format.pattern.lastIndex = 0;
  }
}


/* =========================================================
   GENRE RECOGNITION
   ========================================================= */

function extractGenre(text, metadata) {
  const genrePattern =
    /(?:genre|film genre|category)\s*[:\-]?\s*([^\n]+)/gi;

  let match;

  while ((match = genrePattern.exec(text)) !== null) {
    const value = cleanValue(match[1]);

    if (isUsefulValue(value)) {
      metadata.genre.push(value);
    }
  }
}


/* =========================================================
   CLEAN OCR VALUES
   ========================================================= */

function cleanValue(value) {
  return String(value || "")
    .replace(/[|]/g, " ")
    .replace(/[^a-zA-Z0-9\s&'.\-]/g, "")
    .replace(/\s+/g, " ")
    .replace(/^(by|the)\s+/i, "")
    .replace(/[.,:;]+$/, "")
    .trim();
}


function isUsefulValue(value) {
  if (!value) return false;

  if (value.length < 2 || value.length > 100) {
    return false;
  }

  const ignored = [
    "a film by",
    "directed by",
    "produced by",
    "written by",
    "music by",
    "thank you",
    "special thanks",
    "all rights reserved"
  ];

  return !ignored.includes(value.toLowerCase());
}


function removeDuplicates(values) {
  const unique = new Map();

  for (const value of values) {
    const key = normalise(value);

    if (key && !unique.has(key)) {
      unique.set(key, value);
    }
  }

  return [...unique.values()];
}


function normalise(value) {
  return String(value)
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "")
    .trim();
}


/* =========================================================
   FIND SHARED PRODUCTION AND CREATIVE CONNECTIONS
   ========================================================= */

function findConnections(filmA, filmB) {
  const connections = [];

  for (const [field, settings] of Object.entries(relationshipFields)) {
    const valuesA = filmA.metadata[field] || [];
    const valuesB = filmB.metadata[field] || [];

    for (const valueA of valuesA) {
      const matchingValue = valuesB.find(valueB => {
        return normalise(valueA) === normalise(valueB);
      });

      if (matchingValue) {
        connections.push({
          field,
          label: settings.label,
          value: matchingValue,
          weight: settings.weight,

          explanation:
            `${settings.label}: ${matchingValue}`
        });
      }
    }
  }

  return connections;
}


/* =========================================================
   RANK RELATED SHORT FILMS
   ========================================================= */

function findRelatedFilms(currentFilm) {
  const candidates = state.films.filter(film => {
    return (
      film.id !== currentFilm.id &&
      !state.visitedFilms.includes(film.id)
    );
  });

  const ranked = candidates.map(film => {
    const connections = findConnections(
      currentFilm,
      film
    );

    const score = connections.reduce(
      (total, connection) => total + connection.weight,
      0
    );

    return {
      film,
      connections,
      score
    };
  });

  return ranked
    .filter(result => result.connections.length > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, CONFIG.maxRecommendations);
}


/* =========================================================
   SELECT A SHORT FILM
   ========================================================= */

function selectFilm(filmId, rememberPrevious = true) {
  const film = state.films.find(
    item => item.id === filmId
  );

  if (!film) return;

  if (
    rememberPrevious &&
    state.currentFilm &&
    !state.visitedFilms.includes(state.currentFilm.id)
  ) {
    state.visitedFilms.push(state.currentFilm.id);
  }

  state.currentFilm = film;

  if (!state.visitedFilms.includes(film.id)) {
    state.visitedFilms.push(film.id);
  }

  renderFeaturedFilm(film);

  renderRecommendations(film);

  renderVisitedFilms();

  window.scrollTo({
    top: 0,
    behavior: "smooth"
  });
}


/* =========================================================
   DISPLAY FEATURED SHORT FILM
   ========================================================= */

function renderFeaturedFilm(film) {
  const title = document.querySelector("#featured-title");

  const video = document.querySelector("#featured-video");

  const description = document.querySelector(
    "#featured-description"
  );

  if (title) {
    title.textContent = film.title;
  }

  if (video) {
    if (video.src !== film.url) {
      video.src = film.url;
      video.load();
    }
  }

  if (description) {
    const metadataCount = Object.values(film.metadata)
      .reduce((total, values) => total + values.length, 0);

    description.textContent = metadataCount
      ? `This short film has ${metadataCount} possible creative and production details identified from its visible credits. Explore the related films below to follow those connections.`
      : "Explore this short film and discover other films connected through their creative teams and production details.";
  }
}


/* =========================================================
   DISPLAY RELATED SHORT FILMS
   ========================================================= */

function renderRecommendations(currentFilm) {
  const container = document.querySelector(
    "#recommendations"
  );

  if (!container) return;

  container.innerHTML = "";

  const recommendations = findRelatedFilms(currentFilm);

  if (recommendations.length === 0) {
    container.innerHTML = `
      <p class="empty-message">
        No related short films have been identified yet.
        This may be because the credits were not readable or
        no shared production details were found.
      </p>
    `;

    return;
  }

  for (const result of recommendations) {
    const film = result.film;

    const item = document.createElement("article");

    item.className = "recommendation-item";

    const thumbnail = document.createElement("video");

    thumbnail.className = "recommendation-thumbnail";

    thumbnail.src = film.url;
    thumbnail.muted = true;
    thumbnail.preload = "metadata";
    thumbnail.playsInline = true;

    thumbnail.addEventListener("loadedmetadata", () => {
      thumbnail.currentTime = Math.min(
        3,
        Math.max(0, thumbnail.duration / 4)
      );
    }, { once: true });

    const content = document.createElement("div");

    content.className = "recommendation-content";

    const title = document.createElement("h3");

    title.textContent = film.title;

    const explanations = document.createElement("div");

    explanations.className = "relationship-explanations";

    for (const connection of result.connections) {
      const explanation = document.createElement("p");

      explanation.className = "relationship-line";

      explanation.textContent = connection.explanation;

      explanations.appendChild(explanation);
    }

    const button = document.createElement("button");

    button.className = "choose-film-button";

    button.type = "button";

    button.textContent = "Explore this short film";

    button.addEventListener("click", () => {
      selectFilm(film.id);
    });

    content.appendChild(title);
    content.appendChild(explanations);
    content.appendChild(button);

    item.appendChild(thumbnail);
    item.appendChild(content);

    container.appendChild(item);
  }
}


/* =========================================================
   DISPLAY VISITED SHORT FILMS
   ========================================================= */

function renderVisitedFilms() {
  const container = document.querySelector(
    "#visited-films"
  );

  if (!container) return;

  container.innerHTML = "";

  if (state.visitedFilms.length === 0) {
    container.innerHTML = `
      <span class="empty-message">
        No films explored yet.
      </span>
    `;

    return;
  }

  for (const filmId of state.visitedFilms) {
    const film = state.films.find(
      item => item.id === filmId
    );

    if (!film) continue;

    const label = document.createElement("span");

    label.className = "visited-film";

    label.textContent = film.title;

    container.appendChild(label);
  }
}


/* =========================================================
   UPDATE COLLECTION COUNT
   ========================================================= */

function updateFilmCount() {
  const element = document.querySelector("#film-count");

  if (element) {
    element.textContent = state.films.length;
  }
}


/* =========================================================
   STATUS MESSAGE
   ========================================================= */

function setStatus(message) {
  const element = document.querySelector(
    "#status-message"
  );

  if (!element) return;

  element.textContent = message;

  element.hidden = !message;
}


/* =========================================================
   DEBUGGING HELPERS
   Available in browser console:

   ShortFilmJourney.getFilms()
   ShortFilmJourney.getCurrentFilm()
   ShortFilmJourney.getVisitedFilms()
   ShortFilmJourney.getConnections("short-film-1", "short-film-2")
   ========================================================= */

window.ShortFilmJourney = {
  getFilms() {
    return state.films;
  },

  getCurrentFilm() {
    return state.currentFilm;
  },

  getVisitedFilms() {
    return state.visitedFilms
      .map(id => state.films.find(film => film.id === id))
      .filter(Boolean);
  },

  getConnections(filmIdA, filmIdB) {
    const filmA = state.films.find(
      film => film.id === filmIdA
    );

    const filmB = state.films.find(
      film => film.id === filmIdB
    );

    if (!filmA || !filmB) return [];

    return findConnections(filmA, filmB);
  }
};


/* =========================================================
   CLEAN UP OCR WORKER WHEN PAGE CLOSES
   ========================================================= */

window.addEventListener("beforeunload", () => {
  if (state.ocrWorker) {
    state.ocrWorker.terminate();
  }
});
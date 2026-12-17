import awards from './data/film-archive/stage-3-connected-archive/awards.json';
import companies from './data/film-archive/stage-3-connected-archive/companies.json';
import credits from './data/film-archive/stage-3-connected-archive/credits.json';
import festivals from './data/film-archive/stage-3-connected-archive/festivals.json';
import filmTaxonomy from './data/film-archive/stage-3-connected-archive/film-taxonomy.json';
import filmRecords from './data/film-archive/stage-3-connected-archive/films.json';
import honours from './data/film-archive/stage-3-connected-archive/honours.json';
import people from './data/film-archive/stage-3-connected-archive/people.json';
import placeholderPoster from './assets/placeholder-poster.svg?url';

const posterUrls = import.meta.glob(
  './data/film-archive/images/*.svg',
  { eager: true, import: 'default', query: '?url' }
);

export const films = [...filmRecords].sort((first, second) => {
  return (second.published || '').localeCompare(first.published || '');
});

function groupBy(records, key) {
  return records.reduce((groups, record) => {
    const recordsForKey = groups.get(record[key]) || [];
    recordsForKey.push(record);
    groups.set(record[key], recordsForKey);
    return groups;
  }, new Map());
}

const relationships = {
  taxonomyByFilm: groupBy(filmTaxonomy, 'filmId'),
  creditsByFilm: groupBy(credits, 'filmId'),
  peopleById: new Map(people.map(person => [person.id, person])),
  companiesById: new Map(companies.map(company => [company.id, company])),
  honoursByFilm: groupBy(honours, 'filmId'),
  festivalsById: new Map(festivals.map(festival => [festival.id, festival])),
  awardsById: new Map(awards.map(award => [award.id, award]))
};

function getReasonPriority(reason) {
  if (reason.startsWith('Shared collaborator:')) return 0;
  if (reason.startsWith('Shared theme:')) return 1;
  if (reason.startsWith('Shared genre:')) return 2;
  if (reason.startsWith('Shared technique:')) return 3;
  if (reason.startsWith('Shared form:')) return 4;
  if (reason.startsWith('Same company:')) return 5;
  if (reason.startsWith('Same festival:') || reason.startsWith('Same award:')) return 6;
  return 7;
}

function humanize(value) {
  return value.replace(/([a-z])([A-Z])/g, '$1 $2').toLocaleLowerCase();
}

function getMatchReasons(currentFilm, candidate) {
  const reasons = new Set();
  const currentTaxonomy = relationships.taxonomyByFilm.get(currentFilm.id) || [];
  const candidateTaxonomy = relationships.taxonomyByFilm.get(candidate.id) || [];
  const candidateTerms = new Set(
    candidateTaxonomy.map(item => `${item.taxonomy}:${item.term}`)
  );

  currentTaxonomy.forEach(item => {
    if (candidateTerms.has(`${item.taxonomy}:${item.term}`)) {
      reasons.add(`Shared ${humanize(item.taxonomy)}: ${item.term}`);
    }
  });

  const currentCredits = relationships.creditsByFilm.get(currentFilm.id) || [];
  const candidatePeople = new Set(
    (relationships.creditsByFilm.get(candidate.id) || []).map(credit => credit.personId)
  );

  currentCredits.forEach(credit => {
    if (!candidatePeople.has(credit.personId)) {
      return;
    }

    const person = relationships.peopleById.get(credit.personId);
    if (person) {
      reasons.add(`Shared collaborator: ${person.name}`);
    }
  });

  const candidateCompanies = new Set(candidate.companyIds || []);
  (currentFilm.companyIds || []).forEach(companyId => {
    if (candidateCompanies.has(companyId)) {
      const company = relationships.companiesById.get(companyId);
      if (company) {
        reasons.add(`Same company: ${company.name}`);
      }
    }
  });

  const candidateHonours = relationships.honoursByFilm.get(candidate.id) || [];
  const candidateBodies = new Set(
    candidateHonours.map(honour => `${honour.bodyType}:${honour.bodyId}`)
  );

  (relationships.honoursByFilm.get(currentFilm.id) || []).forEach(honour => {
    if (!candidateBodies.has(`${honour.bodyType}:${honour.bodyId}`)) {
      return;
    }

    const bodyMap = honour.bodyType === 'Festival'
      ? relationships.festivalsById
      : relationships.awardsById;
    const body = bodyMap.get(honour.bodyId);

    if (body) {
      reasons.add(`Same ${honour.bodyType.toLocaleLowerCase()}: ${body.name}`);
    }
  });

  return [...reasons].sort((first, second) => {
    return getReasonPriority(first) - getReasonPriority(second);
  });
}

export function findRelatedFilms(sourceFilms, candidates = films) {
  const sourceIds = new Set(sourceFilms.map(film => film.id));

  return candidates
    .filter(candidate => !sourceIds.has(candidate.id))
    .map(film => {
      const reasons = new Set();
      let score = 0;

      sourceFilms.forEach(source => {
        const sourceReasons = getMatchReasons(source, film);
        score += sourceReasons.length;
        sourceReasons.forEach(reason => reasons.add(reason));
      });

      return {
        film,
        score,
        reasons: [...reasons].sort((first, second) => {
          return getReasonPriority(first) - getReasonPriority(second);
        })
      };
    })
    .filter(match => match.score > 0)
    .sort((first, second) => {
      return second.score - first.score
        || (second.film.published || '').localeCompare(first.film.published || '');
    });
}

export function getPosterUrl(poster) {
  if (typeof poster !== 'string' || !poster.trim()) {
    return placeholderPoster;
  }

  return posterUrls[`./data/film-archive/${poster}`]
    || placeholderPoster;
}

export function getTopicsForFilm(filmId) {
  return (relationships.taxonomyByFilm.get(filmId) || [])
    .filter(item => item.taxonomy === 'theme');
}

export function formatRuntime(runtimeSeconds) {
  if (!Number.isFinite(runtimeSeconds)) {
    return 'Runtime unavailable';
  }

  const minutes = Math.floor(runtimeSeconds / 60);
  const seconds = runtimeSeconds % 60;
  return `${minutes} min ${seconds} sec`;
}

export function formatPublishedDate(published) {
  const date = new Date(`${published}T00:00:00`);

  if (Number.isNaN(date.getTime())) {
    return published;
  }

  return new Intl.DateTimeFormat('en', {
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  }).format(date);
}

export { placeholderPoster };

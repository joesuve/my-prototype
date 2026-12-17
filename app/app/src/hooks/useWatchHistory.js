import { useState } from 'react';

const watchHistoryKey = 'short-film-archive-watch-history';

function readWatchHistory() {
  let savedHistory;

  try {
    savedHistory = window.localStorage.getItem(watchHistoryKey);
  } catch (error) {
    throw new Error(`Browser storage is unavailable. ${error.message}`, { cause: error });
  }

  if (savedHistory === null) {
    return [];
  }

  let history;
  try {
    history = JSON.parse(savedHistory);
  } catch {
    throw new Error('Saved watch history is not valid JSON.');
  }

  const hasInvalidRecord = !Array.isArray(history) || history.some(record => {
    return !record
      || typeof record.filmId !== 'string'
      || record.filmId.length === 0
      || typeof record.watchedAt !== 'string'
      || Number.isNaN(Date.parse(record.watchedAt));
  });

  if (hasInvalidRecord) {
    throw new Error('Saved watch history has an unexpected format.');
  }

  return history;
}

function useWatchHistory() {
  const [initialState] = useState(() => {
    try {
      return { history: readWatchHistory(), error: '' };
    } catch (error) {
      return { history: [], error: `Unable to load watch history. ${error.message}` };
    }
  });
  const [history, setHistory] = useState(initialState.history);
  const [loadError] = useState(initialState.error);
  const [actionError, setActionError] = useState('');

  function recordWatch(filmId) {
    try {
      const nextHistory = readWatchHistory();
      nextHistory.push({ filmId, watchedAt: new Date().toISOString() });
      window.localStorage.setItem(watchHistoryKey, JSON.stringify(nextHistory));
      setHistory(nextHistory);
      setActionError('');
    } catch (error) {
      setActionError(`Unable to save watch history. ${error.message}`);
    }
  }

  return { history, loadError, actionError, recordWatch };
}

function getLatestWatch(filmId, history) {
  let latestWatch = null;

  history.forEach(record => {
    if (record.filmId === filmId) {
      latestWatch = record;
    }
  });

  return latestWatch;
}

function formatWatchDate(watchedAt) {
  return new Intl.DateTimeFormat('en', {
    dateStyle: 'medium',
    timeStyle: 'short'
  }).format(new Date(watchedAt));
}

export { formatWatchDate, getLatestWatch, useWatchHistory };

const BASE_URL = 'https://api.themoviedb.org/3';
const IMAGE_BASE = 'https://image.tmdb.org/t/p';

const CACHE = new Map();

function buildUrl(path, params = {}) {
  const url = new URL(`${BASE_URL}${path}`);
  url.searchParams.set('api_key', import.meta.env.VITE_TMDB_API_KEY || '');
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      url.searchParams.set(key, String(value));
    }
  });
  return url.toString();
}

export function isTmdbConfigured() {
  const key = (import.meta.env.VITE_TMDB_API_KEY || '').trim();
  return Boolean(key) && key !== 'PASTE_YOUR_TMDB_API_KEY_HERE';
}

export function getImageUrl(path, size = 'w500') {
  if (!path) return '';
  return `${IMAGE_BASE}/${size}${path}`;
}

export async function fetchTmdb(path, params = {}, options = {}) {
  const key = import.meta.env.VITE_TMDB_API_KEY || '';
  if (!key || key === 'PASTE_YOUR_TMDB_API_KEY_HERE') {
    throw new Error('TMDB API key is not configured. Add VITE_TMDB_API_KEY to your .env file.');
  }

  const cacheKey = JSON.stringify({ path, params, options });
  if (CACHE.has(cacheKey)) {
    return CACHE.get(cacheKey);
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12000);

  try {
    const response = await fetch(buildUrl(path, params), {
      signal: controller.signal,
      ...options,
      headers: {
        Accept: 'application/json',
        ...(options.headers || {}),
      },
    });

    if (!response.ok) {
      throw new Error(`TMDB request failed with status ${response.status}`);
    }

    const data = await response.json();
    CACHE.set(cacheKey, data);
    return data;
  } catch (error) {
    if (error.name === 'AbortError') {
      throw new Error('TMDB request timed out. Please try again.');
    }
    if (error instanceof TypeError && /failed to fetch|networkerror|network request failed/i.test(error.message)) {
      throw new Error('TMDB could not be reached. Check your internet connection and try again.');
    }
    throw error;
  } finally {
    clearTimeout(timeout);
  }
}

export async function getTrendingSeries(timeWindow = 'week', page = 1) {
  const data = await fetchTmdb('/trending/tv/' + timeWindow, { page });
  return data.results || [];
}

export async function getPopularSeries(page = 1) {
  const data = await fetchTmdb('/tv/popular', { page });
  return data.results || [];
}

export async function getTopRatedSeries(page = 1) {
  const data = await fetchTmdb('/tv/top_rated', { page });
  return data.results || [];
}

export async function getAiringToday(page = 1) {
  const data = await fetchTmdb('/tv/airing_today', { page });
  return data.results || [];
}

export async function getCurrentlyAiring(page = 1) {
  const data = await fetchTmdb('/tv/on_the_air', { page });
  return data.results || [];
}

export async function getGenres() {
  const data = await fetchTmdb('/genre/tv/list');
  return data.genres || [];
}

export async function searchSeries(query, page = 1) {
  if (!query || !query.trim()) return { results: [], total_pages: 0 };
  const data = await fetchTmdb('/search/tv', { query: query.trim(), page });
  return data;
}

export async function discoverSeries(filters = {}) {
  const params = {
    page: filters.page || 1,
    sort_by: filters.sortBy || 'popularity.desc',
    with_genres: filters.genre || '',
    first_air_date_year: filters.year || '',
    language: filters.language || '',
    'vote_average.gte': filters.minRating || '',
  };
  const data = await fetchTmdb('/discover/tv', params);
  return data;
}

export async function getSeriesDetail(id) {
  return fetchTmdb(`/tv/${id}`, {
    append_to_response: 'credits,similar,recommendations,external_ids,videos',
  });
}

export async function getSeriesCredits(id) {
  const data = await fetchTmdb(`/tv/${id}/credits`);
  return data.cast || [];
}

export async function getSeriesSeason(id, seasonNumber) {
  return fetchTmdb(`/tv/${id}/season/${seasonNumber}`);
}

export async function getSeriesSimilar(id) {
  const data = await fetchTmdb(`/tv/${id}/similar`);
  return data.results || [];
}

export async function getSeriesRecommendations(id) {
  const data = await fetchTmdb(`/tv/${id}/recommendations`);
  return data.results || [];
}

export async function getSeriesExternalIds(id) {
  return fetchTmdb(`/tv/${id}/external_ids`);
}

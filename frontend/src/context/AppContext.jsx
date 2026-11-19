import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api } from '../services/api';

const AppContext = createContext(null);
let initialAccountRequest;

function getInitialAccount() {
  if (!initialAccountRequest) {
    initialAccountRequest = api.get('/auth/me').finally(() => {
      initialAccountRequest = undefined;
    });
  }
  return initialAccountRequest;
}

function mediaSnapshot(seriesId, series = {}) {
  return {
    seriesId: Number(seriesId),
    title: series.name || series.title || String(seriesId),
    posterPath: series.poster_path || series.posterPath || '',
  };
}

export function AppProvider({ children }) {
  const [currentAccount, setCurrentAccount] = useState(null);
  const [authReady, setAuthReady] = useState(false);
  const [actionError, setActionError] = useState('');

  const refreshAccount = useCallback(async () => {
    const account = await api.get('/auth/me');
    setCurrentAccount(account);
    return account;
  }, []);

  useEffect(() => {
    let active = true;
    getInitialAccount()
      .then((account) => {
        if (active) setCurrentAccount(account);
      })
      .catch((error) => {
        if (active && error.status !== 401) setActionError(error.message);
      })
      .finally(() => {
        if (active) setAuthReady(true);
      });
    return () => {
      active = false;
    };
  }, []);

  const runMutation = useCallback(async (action) => {
    setActionError('');
    try {
      const result = await action();
      await refreshAccount();
      return result;
    } catch (error) {
      setActionError(error.message);
      return null;
    }
  }, [refreshAccount]);

  const login = useCallback(async (username, password) => {
    setActionError('');
    await api.post('/auth/login', { username, password });
    return refreshAccount();
  }, [refreshAccount]);

  const signup = useCallback(async (user) => {
    setActionError('');
    await api.post('/auth/signup', {
      username: user.username,
      displayName: user.displayName,
      password: user.password,
    });
    return refreshAccount();
  }, [refreshAccount]);

  const logout = useCallback(async () => {
    setActionError('');
    try {
      await api.post('/auth/logout');
      setCurrentAccount(null);
      return true;
    } catch (error) {
      setActionError(error.message);
      return false;
    }
  }, []);

  const toggleFavorite = useCallback((seriesId, series) => {
    const active = currentAccount?.data?.favorites?.includes(String(seriesId));
    const path = `/library/${seriesId}/favorite`;
    return runMutation(() => active
      ? api.delete(path)
      : api.put(path, mediaSnapshot(seriesId, series)));
  }, [currentAccount, runMutation]);

  const toggleWatchlist = useCallback((seriesId, series) => {
    const active = currentAccount?.data?.watchlist?.includes(String(seriesId));
    const path = `/library/${seriesId}/watchlist`;
    return runMutation(() => active
      ? api.delete(path)
      : api.put(path, mediaSnapshot(seriesId, series)));
  }, [currentAccount, runMutation]);

  const addTrackerEntry = useCallback((series) => runMutation(
    () => api.post('/library', mediaSnapshot(series.id, series)),
  ), [runMutation]);

  const updateTrackerEntry = useCallback((seriesId, changes) => runMutation(
    () => api.patch(`/library/${seriesId}`, changes),
  ), [runMutation]);

  const setTrackerStatus = useCallback((series, status) => {
    const tracked = currentAccount?.data?.tracker?.some((entry) => String(entry.id) === String(series.id));
    return tracked
      ? updateTrackerEntry(series.id, { status })
      : runMutation(() => api.post('/library', { ...mediaSnapshot(series.id, series), status }));
  }, [currentAccount, runMutation, updateTrackerEntry]);

  const removeTrackerEntry = useCallback((seriesId) => runMutation(
    () => api.delete(`/library/${seriesId}`),
  ), [runMutation]);

  const logEpisode = useCallback((series, episode, seasonNumber, details = {}) => runMutation(
    () => api.post('/diary', {
      ...mediaSnapshot(series.id, series),
      seasonNumber: Number(seasonNumber),
      episodeNumber: Number(episode.episode_number),
      episodeName: episode.name || '',
      loggedAt: details.loggedAt,
      rewatch: Boolean(details.rewatch),
    }),
  ), [runMutation]);

  const updateDiaryEntry = useCallback((entryId, changes) => runMutation(
    () => api.patch(`/diary/${entryId}`, changes),
  ), [runMutation]);

  const removeDiaryEntry = useCallback((entryId) => runMutation(
    () => api.delete(`/diary/${entryId}`),
  ), [runMutation]);

  const addReview = useCallback((series, review) => runMutation(
    () => api.post('/reviews', {
      ...mediaSnapshot(series.id, series),
      text: review.text,
      spoilerWarning: Boolean(review.spoilerWarning),
    }),
  ), [runMutation]);

  const setPersonalRating = useCallback((series, rating) => runMutation(() => {
    const path = `/library/${series.id}/rating`;
    return rating > 0
      ? api.put(path, { ...mediaSnapshot(series.id, series), rating: Number(rating) })
      : api.delete(path);
  }), [runMutation]);

  const updateReview = useCallback((reviewId, changes) => runMutation(
    () => api.patch(`/reviews/${reviewId}`, changes),
  ), [runMutation]);

  const deleteReview = useCallback((reviewId) => runMutation(
    () => api.delete(`/reviews/${reviewId}`),
  ), [runMutation]);

  const createList = useCallback((list) => runMutation(
    () => api.post('/lists', list),
  ), [runMutation]);

  const updateList = useCallback((listId, changes) => runMutation(
    () => api.patch(`/lists/${listId}`, changes),
  ), [runMutation]);

  const deleteList = useCallback((listId) => runMutation(
    () => api.delete(`/lists/${listId}`),
  ), [runMutation]);

  const addSeriesToList = useCallback((listId, seriesId) => runMutation(
    () => api.put(`/lists/${listId}/items`, { seriesId }),
  ), [runMutation]);

  const removeSeriesFromList = useCallback((listId, seriesId) => runMutation(
    () => api.delete(`/lists/${listId}/items/${seriesId}`),
  ), [runMutation]);

  const followUser = useCallback((userId) => runMutation(
    () => api.post(`/social/follows/${userId}`),
  ), [runMutation]);

  const unfollowUser = useCallback((userId) => runMutation(
    () => api.delete(`/social/follows/${userId}`),
  ), [runMutation]);

  const acceptFollowRequest = useCallback((userId) => runMutation(
    () => api.patch(`/social/follows/${userId}/accept`, {}),
  ), [runMutation]);

  const markNotificationRead = useCallback((notificationId) => runMutation(
    () => api.patch(`/users/me/notifications/${notificationId}/read`, {}),
  ), [runMutation]);

  const deleteNotification = useCallback((notificationId) => runMutation(
    () => api.delete(`/users/me/notifications/${notificationId}`),
  ), [runMutation]);

  const updateProfile = useCallback((changes) => runMutation(
    () => api.patch('/users/me', changes),
  ), [runMutation]);

  const getStatistics = useCallback(() => api.get('/users/me/statistics'), []);
  const getExportData = useCallback(() => api.get('/users/me/export'), []);
  const getDiary = useCallback((query = {}) => {
    const params = new URLSearchParams();
    Object.entries(query).forEach(([key, value]) => {
      if (value !== undefined && value !== null) params.set(key, String(value));
    });
    return api.get(`/diary?${params.toString()}`);
  }, []);
  const searchPeople = useCallback((query) => api.get(`/social/people?q=${encodeURIComponent(query)}`), []);
  const getPublicProfile = useCallback((username) => api.get(`/social/people/${encodeURIComponent(username)}`), []);
  const getActivity = useCallback(() => api.get('/users/me/activity'), []);
  const getNotifications = useCallback(() => api.get('/users/me/notifications'), []);

  const value = useMemo(() => ({
    currentAccount,
    isLoggedIn: Boolean(currentAccount),
    authReady,
    actionError,
    clearActionError: () => setActionError(''),
    login,
    signup,
    logout,
    refreshAccount,
    toggleFavorite,
    toggleWatchlist,
    addTrackerEntry,
    updateTrackerEntry,
    setTrackerStatus,
    removeTrackerEntry,
    logEpisode,
    updateDiaryEntry,
    removeDiaryEntry,
    addReview,
    setPersonalRating,
    updateReview,
    deleteReview,
    createList,
    updateList,
    deleteList,
    addSeriesToList,
    removeSeriesFromList,
    followUser,
    unfollowUser,
    acceptFollowRequest,
    markNotificationRead,
    deleteNotification,
    updateProfile,
    getStatistics,
    getExportData,
    getDiary,
    searchPeople,
    getPublicProfile,
    getActivity,
    getNotifications,
  }), [
    actionError,
    addReview,
    acceptFollowRequest,
    addSeriesToList,
    addTrackerEntry,
    authReady,
    createList,
    currentAccount,
    deleteList,
    deleteNotification,
    deleteReview,
    followUser,
    getActivity,
    getExportData,
    getDiary,
    getNotifications,
    getPublicProfile,
    getStatistics,
    searchPeople,
    login,
    logout,
    markNotificationRead,
    refreshAccount,
    removeDiaryEntry,
    removeSeriesFromList,
    removeTrackerEntry,
    signup,
    toggleFavorite,
    toggleWatchlist,
    unfollowUser,
    updateDiaryEntry,
    updateList,
    updateProfile,
    updateReview,
    updateTrackerEntry,
    setTrackerStatus,
    setPersonalRating,
  ]);

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) throw new Error('useApp must be used inside AppProvider');
  return context;
}

export function getCurrentAccountData(account) {
  return account?.data || {
    tracker: [],
    diary: [],
    ratings: [],
    watchlist: [],
    favorites: [],
    reviews: [],
    lists: [],
    follows: [],
    notifications: [],
    activity: [],
    stats: {},
  };
}

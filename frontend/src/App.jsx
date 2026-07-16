import { useEffect, useState } from 'react';
import {
  BrowserRouter,
  Link,
  NavLink,
  Navigate,
  Route,
  Routes,
  useLocation,
  useNavigate,
  useParams,
} from 'react-router-dom';
import {
  ArrowRight,
  Bookmark,
  CalendarDays,
  CheckCircle2,
  Clapperboard,
  Search,
  Star,
  Users,
} from 'lucide-react';
import AppLayout from './components/layout/AppLayout';
import SeriesCard from './components/series/SeriesCard';
import { useApp } from './context/AppContext';
import { useDebounce } from './hooks/useDebounce';
import {
  discoverSeries,
  getAiringToday,
  getCurrentlyAiring,
  getGenres,
  getPopularSeries,
  getSeriesDetail,
  getSeriesRecommendations,
  getSeriesSeason,
  getSeriesSimilar,
  getTopRatedSeries,
  getTrendingSeries,
  getImageUrl,
  isTmdbConfigured,
  searchSeries,
} from './services/tmdb';

const tabOptions = ['Watching', 'Completed', 'On Hold', 'Dropped', 'Plan to Watch'];

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/welcome" element={<WelcomePage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/signup" element={<SignupPage />} />
        <Route element={<AppLayout />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/discover" element={<DiscoverPage />} />
          <Route path="/search" element={<SearchPage />} />
          <Route path="/series/:id" element={<SeriesDetailPage />} />
          <Route path="/series/:id/season/:seasonNumber" element={<SeasonPage />} />
          <Route path="/library" element={<ProtectedRoute><LibraryPage /></ProtectedRoute>} />
          <Route path="/library/:status" element={<ProtectedRoute><LibraryPage /></ProtectedRoute>} />
          <Route path="/diary" element={<ProtectedRoute><DiaryPage /></ProtectedRoute>} />
          <Route path="/watchlist" element={<ProtectedRoute><WatchlistPage /></ProtectedRoute>} />
          <Route path="/favorites" element={<ProtectedRoute><FavoritesPage /></ProtectedRoute>} />
          <Route path="/ratings" element={<ProtectedRoute><RatingsPage /></ProtectedRoute>} />
          <Route path="/reviews" element={<ProtectedRoute><ReviewsPage /></ProtectedRoute>} />
          <Route path="/lists" element={<ProtectedRoute><ListsPage /></ProtectedRoute>} />
          <Route path="/lists/:listId" element={<ProtectedRoute><ListDetailPage /></ProtectedRoute>} />
          <Route path="/profile" element={<ProtectedRoute><ProfilePage /></ProtectedRoute>} />
          <Route path="/profile/:username" element={<ProtectedRoute><ProfilePage /></ProtectedRoute>} />
          <Route path="/activity" element={<ProtectedRoute><ActivityPage /></ProtectedRoute>} />
          <Route path="/people" element={<ProtectedRoute><PeoplePage /></ProtectedRoute>} />
          <Route path="/statistics" element={<ProtectedRoute><StatisticsPage /></ProtectedRoute>} />
          <Route path="/notifications" element={<ProtectedRoute><NotificationsPage /></ProtectedRoute>} />
          <Route path="/settings" element={<ProtectedRoute><SettingsPage /></ProtectedRoute>} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

function ProtectedRoute({ children }) {
  const { isLoggedIn, authReady } = useApp();
  if (!authReady) return <LoadingGrid />;
  return isLoggedIn ? children : <Navigate to="/welcome" replace />;
}

function SectionHeader({ title, subtitle, action }) {
  return (
    <div className="section-header">
      <div>
        <p className="section-kicker">BingeMate</p>
        <h2>{title}</h2>
        {subtitle ? <p className="muted-text">{subtitle}</p> : null}
      </div>
      {action ? <div>{action}</div> : null}
    </div>
  );
}

function StarRating({ value = 0, onChange, label = 'Rating', readOnly = false }) {
  const stars = Array.from({ length: 5 }, (_, index) => index + 1);
  return (
    <span className={readOnly ? 'star-rating-display' : 'star-rating'} role={readOnly ? 'img' : 'group'} aria-label={`${label}${readOnly ? `: ${value} out of 5` : ''}`}>
      {stars.map((star) => {
        const fill = value >= star ? 1 : value >= star - 0.5 ? 0.5 : 0;
        return (
          <span className="star-rating-cell" key={star} style={{ '--star-fill': `${fill * 100}%` }}>
            <Star className="star-rating-base" size={24} aria-hidden="true" />
            <Star className="star-rating-filled" size={24} aria-hidden="true" />
            {!readOnly ? (
              <>
                <button type="button" className="star-rating-hit star-rating-hit-half" aria-label={`Rate ${star - 0.5} stars`} aria-pressed={value === star - 0.5} onClick={() => onChange(star - 0.5)} />
                <button type="button" className="star-rating-hit star-rating-hit-full" aria-label={`Rate ${star} ${star === 1 ? 'star' : 'stars'}`} aria-pressed={value === star} onClick={() => onChange(star)} />
              </>
            ) : null}
          </span>
        );
      })}
      {!readOnly && value > 0 ? <button type="button" className="rating-clear" onClick={() => onChange(0)}>Clear</button> : null}
    </span>
  );
}

function localDateInput(date = new Date()) {
  const localDate = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return localDate.toISOString().slice(0, 10);
}

function dateAtNoon(date) {
  return new Date(`${date}T12:00:00.000Z`).toISOString();
}

function InfoCard({ icon: Icon, title, text }) {
  return (
    <div className="info-card">
      <div className="icon-bubble"><Icon size={18} /></div>
      <div>
        <h3>{title}</h3>
        <p>{text}</p>
      </div>
    </div>
  );
}

function SeriesGrid({ items, account, toggleFavorite, toggleWatchlist, addTrackerEntry }) {
  return (
    <div className="series-grid">
      {items.map((item) => (
        <SeriesCard
          key={item.id}
          series={item}
          account={account}
          onToggleFavorite={toggleFavorite}
          onToggleWatchlist={toggleWatchlist}
          onAddTracker={addTrackerEntry}
        />
      ))}
    </div>
  );
}

function normalizeSeriesItem(item) {
  if (!item) return null;
  const title = item.name || item.title || 'Untitled series';
  return {
    ...item,
    id: item.id,
    title,
    name: title,
    poster_path: item.poster_path || item.poster || '',
    backdrop_path: item.backdrop_path || item.backdrop || '',
    first_air_date: item.first_air_date || item.release_date || '',
    overview: item.overview || 'This watchlist favorite comes with no extra synopsis yet.',
    vote_average: item.vote_average ?? item.rating ?? 0,
  };
}

function useSeriesCollection(seriesIds) {
  const idKey = [...new Set(seriesIds.map(String))].join(',');
  const [collection, setCollection] = useState({ items: [], loading: Boolean(idKey), error: '' });

  useEffect(() => {
    const ids = idKey ? idKey.split(',') : [];
    if (!ids.length) {
      setCollection({ items: [], loading: false, error: '' });
      return undefined;
    }
    if (!isTmdbConfigured()) {
      setCollection({ items: [], loading: false, error: 'Add a TMDB API key to load saved series details.' });
      return undefined;
    }

    let cancelled = false;
    setCollection((current) => ({ ...current, loading: true, error: '' }));
    Promise.allSettled(ids.map((id) => getSeriesDetail(id)))
      .then((results) => {
        if (cancelled) return;
        const items = results
          .filter((result) => result.status === 'fulfilled')
          .map((result) => normalizeSeriesItem(result.value));
        const failedCount = results.length - items.length;
        setCollection({
          items,
          loading: false,
          error: failedCount ? `${failedCount} saved ${failedCount === 1 ? 'series could' : 'series could'} not be loaded from TMDB.` : '',
        });
      });

    return () => {
      cancelled = true;
    };
  }, [idKey]);

  return collection;
}

function WelcomePage() {
  const navigate = useNavigate();
  const { isLoggedIn } = useApp();

  useEffect(() => {
    if (isLoggedIn) navigate('/');
  }, [isLoggedIn, navigate]);

  return (
    <div className="auth-shell auth-landing">
      <section className="auth-editorial">
        <Link to="/" className="auth-brand"><span className="brand-mark"><Clapperboard size={18} /></span><span>BingeMate</span></Link>
        <div className="auth-editorial-copy">
          <span className="auth-eyebrow">A diary for the series you love</span>
          <h1>Every season leaves a story.</h1>
          <p>Keep a thoughtful record of what you watch. Discover your next obsession. Share the moments that stay with you.</p>
          <div className="auth-feature-list">
            <div><Star size={17} /><span>Rate, review, and remember every series</span></div>
            <div><CalendarDays size={17} /><span>Keep your own episode-by-episode diary</span></div>
            <div><Users size={17} /><span>Build a personal library at your pace</span></div>
          </div>
          <div className="auth-cta">
            <button type="button" className="primary-button" onClick={() => navigate('/signup')}>Join BingeMate <ArrowRight size={16} /></button>
            <button type="button" className="secondary-button" onClick={() => navigate('/login')}>I have an account</button>
          </div>
        </div>
        <div className="auth-footnote">A home for your TV taste. Made for every season.</div>
      </section>
      <aside className="auth-poster-stage" aria-label="BingeMate series diary">
        <div className="poster-stack poster-stack-back"><span>SEASON</span><strong>AFTER<br />SEASON</strong><i>✳</i></div>
        <div className="poster-stack poster-stack-mid"><span>THE ART OF</span><strong>ONE MORE<br />EPISODE</strong><i>◌</i></div>
        <div className="poster-stack poster-stack-front"><span>YOUR TV DIARY</span><strong>WHAT<br />STAYS<br />WITH YOU</strong><i>✦</i></div>
        <div className="auth-stage-caption"><span>01 — KEEP WATCH</span><span>Notes, ratings, seasons and stories.</span></div>
      </aside>
    </div>
  );
}

function LoginPage() {
  const navigate = useNavigate();
  const { login, isLoggedIn } = useApp();
  const [form, setForm] = useState({ username: '', password: '' });
  const [error, setError] = useState('');

  useEffect(() => {
    if (isLoggedIn) navigate('/');
  }, [isLoggedIn, navigate]);

  const handleChange = (event) => {
    setForm((prev) => ({ ...prev, [event.target.name]: event.target.value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    try {
      await login(form.username, form.password);
      navigate('/');
    } catch (loginError) {
      setError(loginError.message);
    }
  };

  return (
    <div className="auth-shell auth-account-shell">
      <section className="auth-editorial auth-account-editorial">
        <Link to="/" className="auth-brand"><span className="brand-mark"><Clapperboard size={18} /></span><span>BingeMate</span></Link>
        <div className="auth-editorial-copy">
          <span className="auth-eyebrow">Your next episode can wait</span>
          <h1>Good to have you back.</h1>
          <p>Pick up where your watchlist left off, revisit a review, or add another chapter to your diary.</p>
        </div>
      </section>
      <section className="auth-form-side">
        <div className="auth-form-card">
          <span className="auth-eyebrow">Sign in</span>
          <h2>Welcome back</h2>
          <p className="auth-form-intro">Enter your BingeMate account details to continue.</p>
          <form onSubmit={handleSubmit} className="auth-form">
            <label>
              Username
              <input name="username" autoComplete="username" value={form.username} onChange={handleChange} placeholder="Your username" required />
            </label>
            <label>
              Password
              <input type="password" name="password" autoComplete="current-password" value={form.password} onChange={handleChange} placeholder="Your password" required />
            </label>
            {error ? <p className="error-text" role="alert">{error}</p> : null}
            <button type="submit" className="primary-button auth-submit">Sign in <ArrowRight size={16} /></button>
            <p className="auth-switch">New to BingeMate? <Link to="/signup" className="inline-link">Create a profile</Link></p>
          </form>
        </div>
      </section>
    </div>
  );
}

function SignupPage() {
  const navigate = useNavigate();
  const { signup, isLoggedIn } = useApp();
  const [form, setForm] = useState({ username: '', displayName: '', password: '', confirmPassword: '' });
  const [error, setError] = useState('');

  useEffect(() => {
    if (isLoggedIn) navigate('/');
  }, [isLoggedIn, navigate]);

  const handleChange = (event) => {
    setForm((prev) => ({ ...prev, [event.target.name]: event.target.value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!form.username || !form.displayName || !form.password) {
      setError('Please complete all required fields.');
      return;
    }
    if (!/^[a-zA-Z0-9_]{3,20}$/.test(form.username)) {
      setError('Use 3–20 letters, numbers, or underscores for your username.');
      return;
    }
    if (form.password.length < 8) {
      setError('Choose a password with at least 8 characters.');
      return;
    }
    if (form.password !== form.confirmPassword) {
      setError('Your passwords do not match.');
      return;
    }
    setError('');
    try {
      await signup(form);
      navigate('/');
    } catch (signupError) {
      setError(signupError.message);
    }
  };

  return (
    <div className="auth-shell auth-account-shell">
      <section className="auth-editorial auth-account-editorial">
        <Link to="/" className="auth-brand"><span className="brand-mark"><Clapperboard size={18} /></span><span>BingeMate</span></Link>
        <div className="auth-editorial-copy">
          <span className="auth-eyebrow">Your taste, in seasons</span>
          <h1>Start your own TV diary.</h1>
          <p>Make a space for the series you love, the episodes that hit, and the words you want to keep.</p>
        </div>
        <div className="auth-footnote">Your story starts with the first episode you log.</div>
      </section>
      <section className="auth-form-side">
        <div className="auth-form-card">
          <span className="auth-eyebrow">Create profile</span>
          <h2>Make it yours</h2>
          <p className="auth-form-intro">A place for your series life.</p>
          <form onSubmit={handleSubmit} className="auth-form">
            <label>
              Display name
              <input name="displayName" autoComplete="name" value={form.displayName} onChange={handleChange} placeholder="How should we call you?" maxLength={40} required />
            </label>
            <label>
              Username
              <input name="username" autoComplete="username" value={form.username} onChange={handleChange} placeholder="Choose a unique handle" minLength={3} maxLength={20} required />
              <span className="field-hint">3–20 characters · letters, numbers, underscores</span>
            </label>
            <label>
              Password
              <input type="password" name="password" autoComplete="new-password" value={form.password} onChange={handleChange} placeholder="At least 8 characters" minLength={8} required />
            </label>
            <label>
              Confirm password
              <input type="password" name="confirmPassword" autoComplete="new-password" value={form.confirmPassword} onChange={handleChange} placeholder="Enter it once more" minLength={8} required />
            </label>
            {error ? <p className="error-text" role="alert">{error}</p> : null}
            <button type="submit" className="primary-button auth-submit">Create my profile <ArrowRight size={16} /></button>
            <p className="auth-switch">Already have a profile? <Link to="/login" className="inline-link">Sign in</Link></p>
          </form>
        </div>
      </section>
    </div>
  );
}

function HomePage() {
  const { currentAccount, toggleFavorite, toggleWatchlist, addTrackerEntry } = useApp();
  const [data, setData] = useState({ trending: [], popular: [], topRated: [], airingToday: [], airingNow: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isTmdbConfigured()) {
      setLoading(false);
      setError('Live series discovery needs a TMDB API key. Add VITE_TMDB_API_KEY in your local .env file.');
      return;
    }

    let cancelled = false;
    Promise.all([
      getTrendingSeries('week'),
      getPopularSeries(),
      getTopRatedSeries(),
      getAiringToday(),
      getCurrentlyAiring(),
    ])
      .then(([trending, popular, topRated, airingToday, airingNow]) => {
        if (!cancelled) {
          setData({ trending, popular, topRated, airingToday, airingNow });
          setLoading(false);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err.message || 'Unable to load live series data from TMDB.');
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const spotlight = data.trending[0] || data.popular[0] || null;
  const tracked = currentAccount?.data?.tracker || [];
  const accountStats = currentAccount?.data?.stats || {};
  const completedCount = accountStats.completedCount ?? tracked.filter((entry) => entry.status === 'Completed').length;
  const reviewCount = accountStats.reviewCount ?? currentAccount?.data?.reviews?.length ?? 0;
  const listCount = accountStats.listCount ?? currentAccount?.data?.lists?.length ?? 0;

  return (
    <div className="page-stack">
      {spotlight ? (
        <div className="hero-banner" style={{ backgroundImage: `linear-gradient(135deg, rgba(13, 18, 22, 0.9), rgba(13,18,22,0.48)), url(${getImageUrl(spotlight.backdrop_path, 'w1280')})` }}>
          <div className="hero-copy">
            <p className="section-kicker">In the conversation</p>
            <h1>{spotlight.name || spotlight.title}</h1>
            <p className="hero-summary">{spotlight.overview}</p>
            <div className="hero-meta-row">
              {spotlight.first_air_date ? <span>{spotlight.first_air_date.slice(0, 4)}</span> : null}
              <span>{Number(spotlight.vote_average || 0).toFixed(1)} TMDB</span>
              {(spotlight.genres || []).slice(0, 2).map((genre) => <span key={genre.id}>{genre.name}</span>)}
            </div>
          </div>
          <div className="hero-actions">
            <Link to={`/series/${spotlight.id}`} className="primary-button inverse-button">Explore series <ArrowRight size={16} /></Link>
            <Link to="/discover" className="secondary-button">Browse TV</Link>
          </div>
        </div>
      ) : (
        <div className="editorial-welcome">
          <span className="section-kicker">The series diary</span>
          <h1>What have you been watching?</h1>
          <p>Search the television catalog, keep a diary of episodes, and leave a record of the stories that stayed with you.</p>
          <Link to="/discover" className="primary-button">Explore series <ArrowRight size={16} /></Link>
        </div>
      )}

      {error ? <div className="notice-box">{error}</div> : null}

      <div className="showcase-grid">
        <div className="feature-spotlight">
          <div className="feature-copy">
            <p className="section-kicker">Your TV diary</p>
            <h3>A little more than a watchlist.</h3>
            <p>Track a series, mark episodes as watched, rate what you loved, and keep every thought in one place.</p>
            <Link to="/library" className="inline-link">Open your library <ArrowRight size={14} /></Link>
          </div>
        </div>
        <div className="mini-stat-grid">
          <div className="stat-box">
            <strong>{tracked.length}</strong>
            <span>In your diary</span>
          </div>
          <div className="stat-box">
            <strong>{completedCount}</strong>
            <span>Completed</span>
          </div>
          <div className="stat-box">
            <strong>{reviewCount}</strong>
            <span>Reviews written</span>
          </div>
          <div className="stat-box">
            <strong>{listCount}</strong>
            <span>Lists made</span>
          </div>
        </div>
      </div>

      <SectionHeader title="Trending this week" subtitle="Popular stories with fresh momentum." />
      {loading ? <LoadingGrid /> : data.trending.length ? <SeriesGrid items={data.trending.slice(0, 6)} account={currentAccount} toggleFavorite={toggleFavorite} toggleWatchlist={toggleWatchlist} addTrackerEntry={addTrackerEntry} /> : null}

      <SectionHeader title="Popular series" subtitle="Big crowd picks and high-visibility titles." />
      {loading ? <LoadingGrid /> : data.popular.length ? <SeriesGrid items={data.popular.slice(0, 6)} account={currentAccount} toggleFavorite={toggleFavorite} toggleWatchlist={toggleWatchlist} addTrackerEntry={addTrackerEntry} /> : null}

      <SectionHeader title="Top-rated" subtitle="Critically acclaimed and highly rated TV." />
      {loading ? <LoadingGrid /> : data.topRated.length ? <SeriesGrid items={data.topRated.slice(0, 6)} account={currentAccount} toggleFavorite={toggleFavorite} toggleWatchlist={toggleWatchlist} addTrackerEntry={addTrackerEntry} /> : null}
    </div>
  );
}

function DiscoverPage() {
  const { currentAccount, toggleFavorite, toggleWatchlist, addTrackerEntry } = useApp();
  const [genreList, setGenreList] = useState([]);
  const [items, setItems] = useState([]);
  const [activeGenre, setActiveGenre] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isTmdbConfigured()) {
      setLoading(false);
      setError('Discovery is unavailable until a TMDB API key is configured.');
      return;
    }

    Promise.all([getGenres(), discoverSeries({ page: 1 })])
      .then(([genres, result]) => {
        setGenreList(genres);
        setItems(result.results || []);
        setLoading(false);
      })
      .catch((err) => {
        setError(err.message || 'Could not load discover results.');
        setLoading(false);
      });
  }, []);

  const handleGenreClick = (genre) => {
    setActiveGenre(genre);
    if (!isTmdbConfigured()) {
      setError('Discovery is unavailable until a TMDB API key is configured.');
      return;
    }

    setLoading(true);
    discoverSeries({ page: 1, genre })
      .then((result) => {
        setItems(result.results || []);
        setLoading(false);
      })
      .catch((err) => {
        setError(err.message || 'Unable to filter by genre.');
        setLoading(false);
      });
  };

  return (
    <div className="page-stack">
      <SectionHeader title="Discover" subtitle="Filter by genre and explore the next best find." />
      {error ? <div className="notice-box">{error}</div> : null}
      <div className="chip-row">
        {genreList.map((genre) => (
          <button type="button" className={`chip-button ${activeGenre === genre.id ? 'selected' : ''}`} key={genre.id} onClick={() => handleGenreClick(genre.id)}>
            {genre.name}
          </button>
        ))}
      </div>
      {loading ? <LoadingGrid /> : items.length ? <SeriesGrid items={items} account={currentAccount} toggleFavorite={toggleFavorite} toggleWatchlist={toggleWatchlist} addTrackerEntry={addTrackerEntry} /> : error ? null : <EmptyState title="No series found" text="Try a different genre or come back later." />}
    </div>
  );
}

function SearchPage() {
  const location = useLocation();
  const { currentAccount, toggleFavorite, toggleWatchlist, addTrackerEntry } = useApp();
  const params = new URLSearchParams(location.search);
  const query = params.get('q') || '';
  const debouncedQuery = useDebounce(query, 400);
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(Boolean(query));
  const [error, setError] = useState('');

  useEffect(() => {
    if (!debouncedQuery) {
      setResults([]);
      setLoading(false);
      setError('');
      return;
    }
    if (!isTmdbConfigured()) {
      setResults([]);
      setError('Search is unavailable until a TMDB API key is configured.');
      setLoading(false);
      return;
    }

    setLoading(true);
    searchSeries(debouncedQuery)
      .then((response) => {
        setResults(response.results || []);
        setLoading(false);
      })
      .catch((err) => {
        setResults([]);
        setError(err.message || 'Search failed.');
        setLoading(false);
      });
  }, [debouncedQuery]);

  return (
    <div className="page-stack">
      <SectionHeader title="Search results" subtitle={query ? `Results for “${query}”` : 'Search across the television universe.'} />
      {error ? <div className="notice-box">{error}</div> : null}
      {loading ? <LoadingGrid /> : results.length ? <SeriesGrid items={results} account={currentAccount} toggleFavorite={toggleFavorite} toggleWatchlist={toggleWatchlist} addTrackerEntry={addTrackerEntry} /> : <EmptyState title={error ? 'Search unavailable' : query ? 'No matches found' : 'Search series'} text={error || (query ? 'Try another series title.' : 'Search across the television catalog using the search field above.')} />}
    </div>
  );
}

function SeriesDetailPage() {
  const { id } = useParams();
  const { currentAccount, toggleFavorite, toggleWatchlist, addTrackerEntry, setTrackerStatus, addReview, setPersonalRating, addSeriesToList } = useApp();
  const [series, setSeries] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reviewText, setReviewText] = useState('');
  const [reviewSpoiler, setReviewSpoiler] = useState(false);

  useEffect(() => {
    if (!isTmdbConfigured()) {
      setError('Add your TMDB API key to view full series detail data.');
      setLoading(false);
      return;
    }

    getSeriesDetail(id)
      .then((data) => {
        setSeries(data);
        setLoading(false);
      })
      .catch((err) => {
        setError(err.message || 'Unable to load this series.');
        setLoading(false);
      });
  }, [id]);

  const handleReviewSubmit = async (event) => {
    event.preventDefault();
    if (!reviewText.trim()) return;
    const saved = await addReview(series, { text: reviewText, spoilerWarning: reviewSpoiler });
    if (saved) {
      setReviewText('');
      setReviewSpoiler(false);
    }
  };

  if (loading) return <LoadingGrid />;
  if (error) return <div className="notice-box">{error}</div>;
  if (!series) return <EmptyState title="Series not found" text="This title could not be loaded." />;

  const title = series.name || series.title;
  const backdrop = getImageUrl(series.backdrop_path, 'w1280');
  const poster = getImageUrl(series.poster_path, 'w500');
  const cast = series.credits?.cast?.slice(0, 6) || [];
  const trackerEntry = currentAccount?.data?.tracker?.find((entry) => String(entry.id) === String(series.id));
  const isTracked = Boolean(trackerEntry);
  const isWatchlisted = currentAccount?.data?.watchlist?.includes(String(series.id));
  const isFavorite = currentAccount?.data?.favorites?.includes(String(series.id));
  const personalRating = currentAccount?.data?.ratings?.find((entry) => String(entry.seriesId) === String(series.id))?.rating || 0;

  return (
    <div className="detail-page">
      <div className="detail-hero" style={backdrop ? { backgroundImage: `linear-gradient(90deg, rgba(10,11,15,0.9), rgba(10,11,15,0.35)), url(${backdrop})` } : undefined}>
        <div className="detail-hero-content">
          {poster ? <img src={poster} alt={title} className="detail-poster" /> : null}
          <div>
            <div className="badge-line">{series.first_air_date ? series.first_air_date.slice(0, 4) : 'TV Series'}</div>
            <h1>{title}</h1>
            <p>{series.overview || 'No overview available yet.'}</p>
            <div className="action-row">
              {currentAccount ? (
                <>
                  <button type="button" className="primary-button" disabled={isTracked} onClick={() => addTrackerEntry(series)}>{isTracked ? 'In your library' : 'Add to library'}</button>
                  <label className="series-status-control">
                    <span>Watch status</span>
                    <select value={trackerEntry?.status || ''} onChange={(event) => setTrackerStatus(series, event.target.value)}>
                      <option value="" disabled>Choose status</option>
                      {tabOptions.map((option) => <option key={option} value={option}>{option}</option>)}
                    </select>
                  </label>
                  <button type="button" className="secondary-button" onClick={() => toggleWatchlist(series.id, series)}>{isWatchlisted ? 'Remove from watchlist' : 'Save for later'}</button>
                  <button type="button" className="secondary-button" onClick={() => toggleFavorite(series.id, series)}>{isFavorite ? 'Unfavorite' : 'Favorite'}</button>
                  {currentAccount.data?.lists?.length ? (
                    <label className="add-to-list-control">
                      <span>Add to list</span>
                      <select defaultValue="" onChange={(event) => { if (event.target.value) addSeriesToList(event.target.value, series.id); event.target.value = ''; }}>
                        <option value="" disabled>Choose a list</option>
                        {currentAccount.data.lists.map((list) => <option key={list.id} value={list.id}>{list.name}</option>)}
                      </select>
                    </label>
                  ) : <Link to="/lists" className="secondary-button">Create a list</Link>}
                </>
              ) : <Link to="/signup" className="primary-button">Create a profile to log this</Link>}
            </div>
          </div>
        </div>
      </div>

      <div className="detail-grid">
        <div className="detail-main">
          <div className="detail-info-card">
            <div className="detail-metadata">
              <span><CalendarDays size={14} /> {series.first_air_date || 'TBA'}</span>
              <span><Star size={14} /> {Number(series.vote_average || 0).toFixed(1)}</span>
              <span><Bookmark size={14} /> {series.number_of_episodes || 0} episodes</span>
            </div>
            <div className="tag-row">
              {(series.genres || []).map((genre) => <span key={genre.id} className="inline-tag">{genre.name}</span>)}
            </div>
          </div>

          <div className="detail-info-card">
            <div className="personal-rating-heading">
              <div>
                <h3>Your rating</h3>
                <p className="muted-text">Rate the series separately from your written review.</p>
              </div>
              {personalRating ? <span className="rating-value">{personalRating} / 5</span> : null}
            </div>
            {currentAccount ? (
              <StarRating value={personalRating} onChange={(value) => setPersonalRating(series, value)} label={`Your rating for ${title}`} />
            ) : <Link to="/login" className="inline-link">Sign in to rate this series</Link>}
          </div>

          <div className="detail-info-card">
            <h3>Cast</h3>
            <div className="person-row">
              {cast.length ? cast.map((person) => (
                <div key={person.id} className="person-pill">
                  <strong>{person.name}</strong>
                  <span>{person.character}</span>
                </div>
              )) : <p className="muted-text">No cast information available.</p>}
            </div>
          </div>

          <div className="detail-info-card">
            <h3>Write a review</h3>
            {currentAccount ? (
              <form onSubmit={handleReviewSubmit} className="review-form">
                <textarea value={reviewText} onChange={(event) => setReviewText(event.target.value)} placeholder="What did this series make you feel?" maxLength={4000} required />
                <label className="spoiler-toggle"><input type="checkbox" checked={reviewSpoiler} onChange={(event) => setReviewSpoiler(event.target.checked)} /> Contains spoilers</label>
                <button type="submit" className="primary-button">Publish review</button>
                <Link to="/reviews" className="inline-link">Manage your written reviews</Link>
              </form>
            ) : (
              <div className="review-sign-in">
                <p>Sign in to write and save a review for this series.</p>
                <Link to="/signup" className="inline-link">Create a profile <ArrowRight size={14} /></Link>
              </div>
            )}
          </div>
        </div>

        <aside className="detail-side">
          <div className="detail-info-card">
            <h3>Overview</h3>
            <ul className="summary-list">
              <li><strong>Status:</strong> {series.status || 'Unknown'}</li>
              <li><strong>Runtime:</strong> {(series.episode_run_time || [0])[0] ? `${(series.episode_run_time || [0])[0]} min` : 'N/A'}</li>
              <li><strong>Original language:</strong> {series.original_language || 'N/A'}</li>
              <li><strong>Seasons:</strong> {series.number_of_seasons || 0}</li>
              <li><strong>Episodes:</strong> {series.number_of_episodes || 0}</li>
            </ul>
          </div>
          <div className="detail-info-card">
            <h3>Seasons</h3>
            <div className="season-link-list">
              {(series.seasons || []).filter((season) => season.season_number > 0).map((season) => (
                <Link key={season.id} to={`/series/${series.id}/season/${season.season_number}`} className="season-link">
                  <span>{season.name || `Season ${season.season_number}`}</span>
                  <span>{season.episode_count} episodes <ArrowRight size={14} /></span>
                </Link>
              ))}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}

function SeasonPage() {
  const { id, seasonNumber } = useParams();
  const { currentAccount, getDiary, logEpisode } = useApp();
  const [season, setSeason] = useState(null);
  const [series, setSeries] = useState(null);
  const [diary, setDiary] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeEpisode, setActiveEpisode] = useState('');
  const [logDate, setLogDate] = useState(localDateInput());
  const [rewatch, setRewatch] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const diaryRequest = currentAccount
      ? getDiary({ seriesId: Number(id), seasonNumber: Number(seasonNumber), page: 1, limit: 100 })
      : Promise.resolve({ items: [] });
    Promise.all([getSeriesSeason(id, seasonNumber), getSeriesDetail(id), diaryRequest])
      .then(([seasonData, seriesData, diaryData]) => {
        if (cancelled) return;
        setSeason(seasonData);
        setSeries(seriesData);
        setDiary(diaryData.items || []);
        setLoading(false);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err.message || 'Unable to load episode details from TMDB.');
        setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [currentAccount, getDiary, id, seasonNumber]);

  if (loading) return <LoadingGrid />;
  if (error) return <div className="notice-box">{error}</div>;
  if (!season) return <EmptyState title="No season data" text="This season is not available right now." />;

  const handleLog = async (event, episode) => {
    event.preventDefault();
    const saved = await logEpisode(series, episode, seasonNumber, {
      loggedAt: dateAtNoon(logDate),
      rewatch,
    });
    if (saved) setActiveEpisode('');
  };

  return (
    <div className="page-stack">
      <SectionHeader title={`${series?.name || 'Series'} · ${season.name || `Season ${seasonNumber}`}`} subtitle="Log what you watched and keep your diary up to date." />
      <div className="episode-list">
        {(season.episodes || []).map((episode) => {
          const episodeKey = `${seasonNumber}:${episode.episode_number}`;
          const episodeLogs = diary.filter((entry) => (
            String(entry.seriesId) === String(series.id)
            && Number(entry.seasonNumber) === Number(seasonNumber)
            && Number(entry.episodeNumber) === Number(episode.episode_number)
          ));
          const isOpen = activeEpisode === episodeKey;
          return (
            <article className={`episode-item ${episodeLogs.length ? 'episode-item-watched' : ''}`} key={episode.id}>
              <div className="episode-image-wrap">
                {episode.still_path ? <img src={getImageUrl(episode.still_path, 'w300')} alt={episode.name} /> : <div className="episode-empty">EP {episode.episode_number}</div>}
              </div>
              <div className="episode-body">
                <div className="episode-head">
                  <strong>E{episode.episode_number}</strong>
                  <span>{episode.name}</span>
                </div>
                <p>{episode.overview || 'No episode overview available.'}</p>
                <div className="episode-actions">
                  {episodeLogs.length ? <span className="watched-tag"><CheckCircle2 size={14} /> Watched{episodeLogs.length > 1 ? ` · ${episodeLogs.length} logs` : ''}</span> : null}
                  {currentAccount ? (
                    <button
                      type="button"
                      className="secondary-button episode-log-button"
                      aria-expanded={isOpen}
                      onClick={() => {
                        setActiveEpisode(isOpen ? '' : episodeKey);
                        setLogDate(localDateInput());
                        setRewatch(Boolean(episodeLogs.length));
                      }}
                    >
                      {isOpen ? 'Cancel' : episodeLogs.length ? 'Log another watch' : 'Log to diary'}
                    </button>
                  ) : <Link to="/login" className="secondary-button episode-log-button">Sign in to log</Link>}
                </div>
                {isOpen ? (
                  <form className="episode-log-form" onSubmit={(event) => handleLog(event, episode)}>
                    <label>Watched on<input type="date" value={logDate} onChange={(event) => setLogDate(event.target.value)} required /></label>
                    <label className="spoiler-toggle"><input type="checkbox" checked={rewatch} onChange={(event) => setRewatch(event.target.checked)} /> Rewatch</label>
                    <button type="submit" className="primary-button">Save to diary</button>
                  </form>
                ) : null}
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}

function DiaryPage() {
  const { currentAccount, getDiary, updateDiaryEntry, removeDiaryEntry } = useApp();
  const [diaryPage, setDiaryPage] = useState({ items: [], page: 1, pages: 0, total: 0 });
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editingId, setEditingId] = useState('');
  const [editDate, setEditDate] = useState('');
  const [editRewatch, setEditRewatch] = useState(false);
  const diary = diaryPage.items;

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    getDiary({ page, limit: 30 })
      .then((response) => {
        if (active) setDiaryPage(response);
      })
      .catch((loadError) => {
        if (active) setError(loadError.message || 'Unable to load your diary.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [currentAccount, getDiary, page]);

  const groups = diary.reduce((result, entry) => {
    const date = entry.date || entry.loggedAt?.slice(0, 10) || 'Unknown date';
    result[date] = [...(result[date] || []), entry];
    return result;
  }, {});
  const saveEdit = async (event, entry) => {
    event.preventDefault();
    const saved = await updateDiaryEntry(entry.id, { loggedAt: dateAtNoon(editDate), rewatch: editRewatch });
    if (saved) setEditingId('');
  };

  return (
    <div className="page-stack diary-page">
      <SectionHeader title="Your diary" subtitle="A dated record of the episodes you have watched." action={<span className="diary-count">{diaryPage.total} {diaryPage.total === 1 ? 'log' : 'logs'}</span>} />
      {error ? <div className="notice-box" role="alert">{error}</div> : null}
      {loading ? <p className="muted-text">Loading your diary…</p> : null}
      {diary.length ? Object.entries(groups).map(([date, entries]) => (
        <section className="diary-day" key={date}>
          <div className="diary-date"><span>{new Date(`${date}T12:00:00`).toLocaleDateString(undefined, { weekday: 'short' })}</span><strong>{new Date(`${date}T12:00:00`).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}</strong></div>
          <div className="diary-entries">
            {entries.map((entry) => (
              <article className="diary-entry" key={entry.id}>
                <div className="diary-entry-mark"><CheckCircle2 size={17} /></div>
                <div className="diary-entry-copy">
                  <Link to={`/series/${entry.seriesId}`}><strong>{entry.title}</strong></Link>
                  <span>Season {entry.seasonNumber}, episode {entry.episodeNumber}{entry.episodeName ? ` · ${entry.episodeName}` : ''}</span>
                </div>
                {entry.rewatch ? <span className="rewatch-tag">Rewatch</span> : null}
                {editingId === entry.id ? (
                  <form className="diary-edit-form" onSubmit={(event) => saveEdit(event, entry)}>
                    <label>Watched on<input type="date" value={editDate} onChange={(event) => setEditDate(event.target.value)} required /></label>
                    <label className="spoiler-toggle"><input type="checkbox" checked={editRewatch} onChange={(event) => setEditRewatch(event.target.checked)} /> Rewatch</label>
                    <button type="submit" className="text-button">Save</button>
                    <button type="button" className="text-button" onClick={() => setEditingId('')}>Cancel</button>
                  </form>
                ) : (
                  <div className="diary-entry-actions">
                    <button type="button" className="text-button" onClick={() => {
                      setEditingId(entry.id);
                      setEditDate(entry.date || localDateInput());
                      setEditRewatch(Boolean(entry.rewatch));
                    }}>Edit</button>
                    <button type="button" className="text-button" onClick={() => removeDiaryEntry(entry.id)} aria-label={`Remove ${entry.title} diary entry`}>Remove</button>
                  </div>
                )}
              </article>
            ))}
          </div>
        </section>
      )) : !loading && !error ? <EmptyState title="Your diary is waiting" text="Open any series season and log an episode when you finish watching it." /> : null}
      {diaryPage.pages > 1 ? (
        <nav className="diary-pagination" aria-label="Diary pages">
          <button type="button" className="secondary-button" disabled={page <= 1} onClick={() => setPage((value) => value - 1)}>Newer</button>
          <span>Page {page} of {diaryPage.pages}</span>
          <button type="button" className="secondary-button" disabled={page >= diaryPage.pages} onClick={() => setPage((value) => value + 1)}>Older</button>
        </nav>
      ) : null}
    </div>
  );
}

function LibraryPage() {
  const { currentAccount, updateTrackerEntry, setTrackerStatus, removeTrackerEntry, logEpisode } = useApp();
  const { status } = useParams();
  const [entries, setEntries] = useState([]);
  const trackerEntries = currentAccount?.data?.tracker || [];
  const catalog = useSeriesCollection(trackerEntries.map((entry) => entry.id));
  const catalogById = Object.fromEntries(catalog.items.map((show) => [String(show.id), show]));

  const logNextEpisode = (entry, show) => {
    const seasons = (show?.seasons || []).filter((season) => season.season_number > 0);
    if (!seasons.length) return;
    let seasonNumber = entry.currentSeason || 1;
    let episodeNumber = (entry.currentEpisode || 0) + 1;
    let season = seasons.find((item) => item.season_number === seasonNumber);

    while (season && episodeNumber > season.episode_count) {
      season = seasons.find((item) => item.season_number > seasonNumber);
      if (!season) break;
      seasonNumber = season.season_number;
      episodeNumber = 1;
    }

    if (!season) {
      updateTrackerEntry(entry.id, { status: 'Completed' });
      return;
    }

    const completesSeries = season === seasons[seasons.length - 1] && episodeNumber === season.episode_count;
    logEpisode(show, { episode_number: episodeNumber }, seasonNumber).then((saved) => {
      if (saved && completesSeries) updateTrackerEntry(entry.id, { status: 'Completed' });
    });
  };

  useEffect(() => {
    if (!currentAccount) return;
    const statusMap = {
      'on-hold': 'On Hold',
      'plan-to-watch': 'Plan to Watch',
      'dropped': 'Dropped',
      'completed': 'Completed',
      'watching': 'Watching',
    };
    const filtered = (currentAccount.data?.tracker || []).filter((entry) => {
      if (!status) return true;
      return entry.status === (statusMap[status] || status);
    });
    setEntries(filtered);
  }, [currentAccount, status]);

  if (!currentAccount) return <EmptyState title="Sign in to view your library" text="Sign in to see the series you track." />;

  return (
    <div className="page-stack">
      <SectionHeader title="Your library" subtitle="Track all your current, finished, and planned series." action={<div className="chip-row compact">{tabOptions.map((option) => <NavLink key={option} to={`/library/${option.toLowerCase().replace(/\s+/g, '-')}`} className={({ isActive }) => `chip-button ${isActive ? 'selected' : ''}`}>{option}</NavLink>)}</div>} />
      {catalog.error ? <div className="notice-box">{catalog.error}</div> : null}
      <div className="tracker-grid">
        {entries.length ? entries.map((entry) => {
          const show = catalogById[String(entry.id)];
          const title = show?.name || entry.title;
          return (
            <div key={entry.id} className="tracker-card">
              <div className="tracker-top">
                <Link to={`/series/${entry.id}`}><strong>{title}</strong></Link>
                <select className="tracker-status-select" aria-label={`Set ${title} status`} value={entry.status} onChange={(event) => setTrackerStatus(show || { id: Number(entry.id), name: title }, event.target.value)}>
                  {tabOptions.map((option) => <option key={option} value={option}>{option}</option>)}
                </select>
              </div>
              <div className="tracker-spotlight">
                {show?.poster_path || entry.posterPath ? <img src={getImageUrl(show?.poster_path || entry.posterPath, 'w200')} alt={title} /> : <div className="episode-empty">{title}</div>}
              </div>
              <p>Season {entry.currentSeason || 1} • Episode {entry.currentEpisode || 0}</p>
              <div className="progress-bar"><span style={{ width: `${show?.number_of_episodes ? Math.min(100, ((entry.watched || 0) / show.number_of_episodes) * 100) : 0}%` }} /></div>
              {entry.personalRating > 0 ? (
                <div className="tracker-personal-rating">
                  <span>Your rating</span>
                  <StarRating value={entry.personalRating} readOnly label={`${title} rating`} />
                </div>
              ) : null}
              {entry.status === 'Completed' ? (
                <Link to={`/series/${entry.id}/season/${entry.currentSeason || 1}`} className="secondary-button">Log a rewatch</Link>
              ) : (
                <button
                  type="button"
                  className="secondary-button"
                  disabled={!show || !show.seasons?.length}
                  onClick={() => logNextEpisode(entry, show)}
                >
                  {show?.seasons?.length ? 'Log next episode' : 'Series details unavailable'}
                </button>
              )}
              <button type="button" className="text-button" onClick={() => removeTrackerEntry(entry.id)}>Remove from library</button>
            </div>
          );
        }) : <EmptyState title="Your library is empty" text="Add a series from the home or discover pages to begin tracking." /> }
      </div>
      {catalog.loading ? <p className="muted-text">Loading your series details…</p> : null}
    </div>
  );
}

function WatchlistPage() {
  const { currentAccount } = useApp();
  const collection = useSeriesCollection(currentAccount?.data?.watchlist || []);

  if (!currentAccount) return <EmptyState title="No watchlist yet" text="Sign in to save series to your personal watchlist." />;

  return (
    <div className="page-stack">
      <SectionHeader title="Watchlist" subtitle="The next wave of that perfect evening." />
      {collection.error ? <div className="notice-box">{collection.error}</div> : null}
      {collection.loading ? <LoadingGrid /> : collection.items.length ? <div className="list-stack">{collection.items.map((show) => (
        <Link key={show.id} to={`/series/${show.id}`} className="list-row media-row">
          {show.poster_path ? <img src={getImageUrl(show.poster_path, 'w200')} alt={show.title} /> : null}
          <div>
            <strong>{show.title}</strong>
            <span>{show.overview}</span>
          </div>
        </Link>
      ))}</div> : <EmptyState title="No saved titles" text={collection.error || 'Add a series from a poster card or detail page.'} />} 
    </div>
  );
}

function FavoritesPage() {
  const { currentAccount } = useApp();
  const collection = useSeriesCollection(currentAccount?.data?.favorites || []);

  if (!currentAccount) return <EmptyState title="No favorite shows yet" text="Browse and favorite the shows you love." />;

  return (
    <div className="page-stack">
      <SectionHeader title="Favorites" subtitle="Your most-loved series." />
      {collection.error ? <div className="notice-box">{collection.error}</div> : null}
      {collection.loading ? <LoadingGrid /> : collection.items.length ? <div className="list-stack">{collection.items.map((show) => (
        <Link key={show.id} to={`/series/${show.id}`} className="list-row media-row">
          {show.poster_path ? <img src={getImageUrl(show.poster_path, 'w200')} alt={show.title} /> : null}
          <div>
            <strong>{show.title}</strong>
            <span>{show.overview}</span>
          </div>
        </Link>
      ))}</div> : <EmptyState title="No favorites yet" text={collection.error || 'Tap the heart on any title to save it here.'} />} 
    </div>
  );
}

function ReviewsPage() {
  const { currentAccount, updateReview, deleteReview } = useApp();
  const reviews = currentAccount?.data?.reviews || [];
  const collection = useSeriesCollection(reviews.map((review) => review.seriesId));
  const [editingId, setEditingId] = useState('');
  const [editText, setEditText] = useState('');
  const [editSpoiler, setEditSpoiler] = useState(false);
  if (!currentAccount) return <EmptyState title="No reviews yet" text="Log in to save and revisit your watch opinions." />;
  const titlesById = Object.fromEntries(collection.items.map((show) => [String(show.id), show.name || show.title]));

  const saveReview = async (event, review) => {
    event.preventDefault();
    const saved = await updateReview(review.id, { text: editText, spoilerWarning: editSpoiler });
    if (saved) setEditingId('');
  };

  return (
    <div className="page-stack">
      <SectionHeader title="Your reviews" subtitle="Written reviews stay separate from your star ratings." />
      {collection.error ? <div className="notice-box">{collection.error}</div> : null}
      {reviews.length ? <div className="list-stack">{reviews.map((review) => {
        return (
          <div key={review.id} className="review-card review-featured">
            <div className="review-header">
              <h3>{titlesById[String(review.seriesId)] || review.title}</h3>
              <div className="action-row">
                <Link to={`/series/${review.seriesId}`} className="inline-link">Open title</Link>
                {editingId !== review.id ? <button type="button" className="text-button" onClick={() => {
                  setEditingId(review.id);
                  setEditText(review.text);
                  setEditSpoiler(Boolean(review.spoilerWarning));
                }}>Edit</button> : null}
                <button type="button" className="text-button" onClick={() => deleteReview(review.id)}>Delete</button>
              </div>
            </div>
            {editingId === review.id ? (
              <form className="review-form" onSubmit={(event) => saveReview(event, review)}>
                <textarea value={editText} onChange={(event) => setEditText(event.target.value)} maxLength={4000} required />
                <label className="spoiler-toggle"><input type="checkbox" checked={editSpoiler} onChange={(event) => setEditSpoiler(event.target.checked)} /> Contains spoilers</label>
                <div className="action-row">
                  <button type="submit" className="primary-button">Save changes</button>
                  <button type="button" className="secondary-button" onClick={() => setEditingId('')}>Cancel</button>
                </div>
              </form>
            ) : review.spoilerWarning ? (
              <details className="spoiler-review" defaultOpen={currentAccount.settings?.spoilerMode === 'show'}>
                <summary>Contains spoilers · reveal review</summary>
                <p>{review.text}</p>
              </details>
            ) : <p>{review.text}</p>}
          </div>
        );
      })}</div> : <EmptyState title="No published reviews" text="Review a series to document what worked and what did not." />} 
    </div>
  );
}

function RatingsPage() {
  const { currentAccount, setPersonalRating } = useApp();
  const ratings = currentAccount?.data?.ratings || [];
  const collection = useSeriesCollection(ratings.map((rating) => rating.seriesId));
  const titlesById = Object.fromEntries(collection.items.map((show) => [String(show.id), show]));

  if (!currentAccount) return <EmptyState title="Your ratings" text="Sign in to rate and revisit series." />;

  return (
    <div className="page-stack">
      <SectionHeader title="Your ratings" subtitle="Your star ratings, kept separate from your written reviews." />
      {collection.error ? <div className="notice-box">{collection.error}</div> : null}
      {collection.loading ? <p className="muted-text">Loading your rated series…</p> : null}
      {ratings.length ? (
        <div className="list-stack">{ratings.map((rating) => {
          const show = titlesById[String(rating.seriesId)];
          const title = show?.name || show?.title || rating.title;
          const series = show || { id: Number(rating.seriesId), name: rating.title, poster_path: rating.posterPath };
          return (
            <article key={rating.seriesId} className="list-row media-row rating-list-row">
              {show?.poster_path || rating.posterPath ? <img src={getImageUrl(show?.poster_path || rating.posterPath, 'w200')} alt={title} /> : null}
              <div className="rating-list-copy">
                <Link to={`/series/${rating.seriesId}`}><strong>{title}</strong></Link>
                <div className="rating-list-controls">
                  <StarRating value={rating.rating} onChange={(value) => setPersonalRating(series, value)} label={`Your rating for ${title}`} />
                  <span>{rating.rating} / 5</span>
                </div>
              </div>
            </article>
          );
        })}</div>
      ) : !collection.loading ? <EmptyState title="No ratings yet" text="Open any series and tap a star to add your first rating." /> : null}
    </div>
  );
}

function ListsPage() {
  const { currentAccount, createList, deleteList } = useApp();
  const [form, setForm] = useState({ name: '', description: '' });
  const [error, setError] = useState('');
  if (!currentAccount) return <EmptyState title="No lists yet" text="Create custom TV collections to keep track of your favorites." />;

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!form.name.trim()) {
      setError('Give your list a name before saving.');
      return;
    }
    const created = await createList({ name: form.name.trim(), description: form.description.trim() });
    if (created) {
      setForm({ name: '', description: '' });
      setError('');
    }
  };

  return (
    <div className="page-stack">
      <SectionHeader title="Your lists" subtitle="Make collections around a mood, a creator, or a particular kind of night." />
      <form className="list-create-form" onSubmit={handleSubmit}>
        <label>List name<input value={form.name} onChange={(event) => setForm((prev) => ({ ...prev, name: event.target.value }))} maxLength={60} placeholder="e.g. Slow-burn mysteries" required /></label>
        <label>Description<input value={form.description} onChange={(event) => setForm((prev) => ({ ...prev, description: event.target.value }))} maxLength={180} placeholder="What connects these series?" /></label>
        {error ? <p className="error-text" role="alert">{error}</p> : null}
        <button type="submit" className="primary-button">Create list</button>
      </form>
      {currentAccount.data?.lists?.length ? <div className="list-stack">{currentAccount.data.lists.map((list) => (
        <div key={list.id} className="list-row list-row-actions">
          <Link to={`/lists/${list.id}`} className="inline-link">{list.name}</Link>
          <button type="button" className="text-button" onClick={() => deleteList(list.id)}>Delete</button>
        </div>
      ))}</div> : <EmptyState title="No lists yet" text="Make your first list and keep the binge plan together." />} 
    </div>
  );
}

function ListDetailPage() {
  const { listId } = useParams();
  const { currentAccount, removeSeriesFromList } = useApp();
  const list = currentAccount?.data?.lists?.find((item) => item.id === listId);
  const collection = useSeriesCollection(list?.series || []);

  if (!list) return <EmptyState title="List not found" text="This collection is unavailable or has been removed." />;

  return (
    <div className="page-stack">
      <SectionHeader title={list.name} subtitle={list.description || 'This list has no description yet.'} />
      {collection.error ? <div className="notice-box">{collection.error}</div> : null}
      {collection.loading ? <LoadingGrid /> : collection.items.length ? <div className="list-stack">{collection.items.map((show) => (
        <div key={show.id} className="list-row list-row-actions">
          <Link to={`/series/${show.id}`} className="media-row">
            {show.poster_path ? <img src={getImageUrl(show.poster_path, 'w200')} alt={show.name} /> : null}
            <div><strong>{show.name}</strong><span>{show.overview}</span></div>
          </Link>
          <button type="button" className="text-button" onClick={() => removeSeriesFromList(listId, show.id)}>Remove</button>
        </div>
      ))}</div> : <EmptyState title="This list is empty" text="Add series to this collection from their detail pages." />}
    </div>
  );
}

function ProfilePage() {
  const { currentAccount, getPublicProfile, followUser, unfollowUser } = useApp();
  const { username } = useParams();
  const isOwnProfile = !username || username.toLowerCase() === currentAccount?.username?.toLowerCase();
  const [profile, setProfile] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!currentAccount || isOwnProfile) {
      setProfile(null);
      setError('');
      return undefined;
    }

    let active = true;
    getPublicProfile(username)
      .then((result) => {
        if (active) setProfile(result);
      })
      .catch((profileError) => {
        if (active) setError(profileError.message);
      });
    return () => {
      active = false;
    };
  }, [currentAccount, getPublicProfile, isOwnProfile, username]);

  if (!currentAccount) return <EmptyState title="No profile" text="Sign in to build your BingeMate profile." />;
  if (username && !isOwnProfile && error) return <div className="notice-box">{error}</div>;
  if (username && !isOwnProfile && !profile) return <LoadingGrid />;

  const account = isOwnProfile ? currentAccount : profile;
  const toggleFollow = async () => {
    const removing = profile.followed || profile.followPending;
    const result = removing ? await unfollowUser(profile.id) : await followUser(profile.id);
    if (result) {
      setProfile((previous) => ({
        ...previous,
        followed: Boolean(result.followed),
        followPending: Boolean(result.pending),
        private: previous.private && !result.followed,
      }));
    }
  };

  return (
    <div className="page-stack">
      <div className="profile-header">
        <div className="profile-avatar large">{account.avatar}</div>
        <div>
          <h2>{account.displayName}</h2>
          <p>@{account.username}</p>
          <p>{account.bio}</p>
        </div>
      </div>
      {!isOwnProfile && profile.private ? <EmptyState title="Private profile" text="Follow this member to connect with them." /> : null}
      {!isOwnProfile ? (
        <div className="metric-row">
          {!profile.private ? <div className="metric-box"><strong>{profile.followers}</strong><span>Followers</span></div> : null}
          {!profile.private ? <div className="metric-box"><strong>{profile.following}</strong><span>Following</span></div> : null}
          <button type="button" className="secondary-button" onClick={toggleFollow}>
            {profile.followPending ? 'Requested' : profile.followed ? 'Unfollow' : 'Follow'}
          </button>
        </div>
      ) : null}
      {isOwnProfile ? (
        <div className="metric-row">
          <div className="metric-box"><strong>{currentAccount.data?.stats?.trackerCount ?? currentAccount.data?.tracker?.length ?? 0}</strong><span>Tracked</span></div>
          <div className="metric-box"><strong>{currentAccount.data?.stats?.favoriteCount ?? currentAccount.data?.favorites?.length ?? 0}</strong><span>Favorites</span></div>
          <div className="metric-box"><strong>{currentAccount.data?.stats?.reviewCount ?? currentAccount.data?.reviews?.length ?? 0}</strong><span>Reviews</span></div>
        </div>
      ) : null}
    </div>
  );
}

function ActivityPage() {
  const { currentAccount, getActivity } = useApp();
  const [activity, setActivity] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    getActivity()
      .then((result) => {
        if (active) setActivity(result.items || []);
      })
      .catch((activityError) => {
        if (active) setError(activityError.message);
      });
    return () => {
      active = false;
    };
  }, [getActivity]);

  if (!currentAccount) return <EmptyState title="No activity" text="Create a profile and begin tracking to fill your feed." />;

  return (
    <div className="page-stack">
      <SectionHeader title="Activity feed" subtitle="Your watch history and activity from people you follow." />
      {error ? <div className="notice-box" role="alert">{error}</div> : null}
      {activity.length ? <div className="list-stack">{activity.map((item) => <div key={item.id} className="list-row">{item.text}</div>)}</div> : <EmptyState title="No activity yet" text="Log episodes or follow people to bring your feed to life." />}
    </div>
  );
}

function PeoplePage() {
  const { searchPeople, followUser, unfollowUser } = useApp();
  const [query, setQuery] = useState('');
  const debouncedQuery = useDebounce(query, 250);
  const [people, setPeople] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const search = debouncedQuery.trim();
    if (!search) {
      setPeople([]);
      setError('');
      setLoading(false);
      return undefined;
    }

    let active = true;
    setLoading(true);
    setError('');
    searchPeople(search)
      .then((result) => {
        if (active) setPeople(result.items || []);
      })
      .catch((searchError) => {
        if (active) {
          setPeople([]);
          setError(searchError.message);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [debouncedQuery, searchPeople]);

  const toggleFollow = async (person) => {
    const removing = person.followed || person.followPending;
    const result = removing ? await unfollowUser(person.id) : await followUser(person.id);
    if (result) {
      setPeople((previous) => previous.map((item) => item.id === person.id
        ? { ...item, followed: Boolean(result.followed), followPending: Boolean(result.pending) }
        : item));
    }
  };

  return (
    <div className="page-stack">
      <SectionHeader title="People" subtitle="Find the people whose TV taste you trust." />
      <div className="people-search">
        <Search size={17} />
        <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search usernames or display names" aria-label="Search people" maxLength={40} />
      </div>
      {error ? <div className="notice-box" role="alert">{error}</div> : null}
      {loading ? <p className="muted-text">Searching members…</p> : null}
      {people.length ? (
        <div className="list-stack people-results">{people.map((person) => (
          <div className="list-row people-result" key={person.id}>
            <Link to={`/profile/${person.username}`} className="people-identity">
              <span className="profile-avatar">{person.avatar || '👤'}</span>
              <span><strong>{person.displayName}</strong><small>@{person.username}</small></span>
            </Link>
            <button type="button" className="secondary-button" onClick={() => toggleFollow(person)}>
              {person.followPending ? 'Requested' : person.followed ? 'Following' : 'Follow'}
            </button>
          </div>
        ))}</div>
      ) : !loading && !error ? (
        <EmptyState title={query ? 'No members found' : 'Find your people'} text={query ? 'Try another username or display name.' : 'Search by username or display name to find other BingeMate members.'} />
      ) : null}
    </div>
  );
}

function StatisticsPage() {
  const { currentAccount, getStatistics } = useApp();
  const [statistics, setStatistics] = useState({});
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    getStatistics()
      .then((result) => {
        if (active) setStatistics(result);
      })
      .catch((statisticsError) => {
        if (active) setError(statisticsError.message);
      });
    return () => {
      active = false;
    };
  }, [getStatistics]);

  if (!currentAccount) return <EmptyState title="Statistics" text="Sign in to see your personal watch patterns." />;

  return (
    <div className="page-stack">
      <SectionHeader title="Statistics" subtitle="Your watch patterns and progress snapshots." />
      {error ? <div className="notice-box" role="alert">{error}</div> : null}
      <div className="metric-row">
        <div className="metric-box"><strong>{statistics.tracked ?? currentAccount.data?.stats?.trackerCount ?? 0}</strong><span>Tracked</span></div>
        <div className="metric-box"><strong>{statistics.completed ?? currentAccount.data?.stats?.completedCount ?? 0}</strong><span>Completed</span></div>
        <div className="metric-box"><strong>{statistics.watching ?? currentAccount.data?.stats?.watchingCount ?? 0}</strong><span>Watching</span></div>
        <div className="metric-box"><strong>{statistics.diaryEntries ?? currentAccount.data?.stats?.diaryCount ?? 0}</strong><span>Episodes logged</span></div>
        <div className="metric-box"><strong>{statistics.ratings ?? currentAccount.data?.stats?.ratingCount ?? 0}</strong><span>Series rated</span></div>
        <div className="metric-box"><strong>{statistics.reviews ?? currentAccount.data?.stats?.reviewCount ?? 0}</strong><span>Reviews</span></div>
      </div>
    </div>
  );
}

function NotificationsPage() {
  const { currentAccount, getNotifications, markNotificationRead, deleteNotification, acceptFollowRequest } = useApp();
  const [notifications, setNotifications] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    getNotifications()
      .then((result) => {
        if (active) setNotifications(result.items || []);
      })
      .catch((notificationError) => {
        if (active) setError(notificationError.message);
      });
    return () => {
      active = false;
    };
  }, [getNotifications]);

  if (!currentAccount) return <EmptyState title="No notifications" text="Sign in to receive updates from your BingeMate network." />;

  return (
    <div className="page-stack">
      <SectionHeader title="Notifications" subtitle="New follows and updates from your BingeMate network." />
      {error ? <div className="notice-box" role="alert">{error}</div> : null}
      {notifications.length ? (
        <div className="list-stack">{notifications.map((item) => (
          <div key={item.id} className={`list-row list-row-actions ${item.read ? '' : 'notification-unread'}`}>
            <span>{item.text}</span>
            <div className="action-row">
              {item.type === 'social.follow_request' ? <button type="button" className="text-button" onClick={async () => {
                const result = await acceptFollowRequest(item.actorId);
                if (result) setNotifications((previous) => previous.map((notification) => notification.id === item.id
                  ? { ...notification, type: 'social.follow_request.accepted', read: true }
                  : notification));
              }}>Accept request</button> : null}
              {!item.read ? <button type="button" className="text-button" onClick={async () => {
                const result = await markNotificationRead(item.id);
                if (result) setNotifications((previous) => previous.map((notification) => notification.id === item.id ? { ...notification, read: true } : notification));
              }}>Mark read</button> : null}
              <button type="button" className="text-button" onClick={async () => {
                const result = await deleteNotification(item.id);
                if (result) setNotifications((previous) => previous.filter((notification) => notification.id !== item.id));
              }}>Delete</button>
            </div>
          </div>
        ))}</div>
      ) : <EmptyState title="You're all caught up" text="New watch activity and updates will show up here." />}
    </div>
  );
}

function SettingsPage() {
  const { currentAccount, updateProfile, getExportData } = useApp();
  const [form, setForm] = useState({ displayName: '', bio: '', profileVisibility: 'public' });
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!currentAccount) return;
    setForm({
      displayName: currentAccount.displayName || '',
      bio: currentAccount.bio || '',
      profileVisibility: currentAccount.profileVisibility || 'public',
    });
  }, [currentAccount]);

  const saveProfile = async (event) => {
    event.preventDefault();
    setError('');
    const result = await updateProfile(form);
    if (result) setMessage('Profile updated.');
  };

  const exportData = async () => {
    setError('');
    try {
      const data = await getExportData();
      const blob = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
      const anchor = document.createElement('a');
      anchor.href = blob;
      anchor.download = `${currentAccount.username}-bingemate-export.json`;
      anchor.click();
      URL.revokeObjectURL(blob);
    } catch (exportError) {
      setError(exportError.message);
    }
  };

  return (
    <div className="page-stack">
      <SectionHeader title="Settings" subtitle="Manage your account profile and data." />
      <div className="settings-panel">
        <form className="settings-form" onSubmit={saveProfile}>
          <label>Display name<input value={form.displayName} onChange={(event) => setForm((previous) => ({ ...previous, displayName: event.target.value }))} maxLength={40} required /></label>
          <label>Bio<textarea value={form.bio} onChange={(event) => setForm((previous) => ({ ...previous, bio: event.target.value }))} maxLength={300} /></label>
          <label>Profile visibility<select value={form.profileVisibility} onChange={(event) => setForm((previous) => ({ ...previous, profileVisibility: event.target.value }))}><option value="public">Public</option><option value="private">Private</option></select></label>
          {message ? <p className="success-text">{message}</p> : null}
          {error ? <p className="error-text" role="alert">{error}</p> : null}
          <button type="submit" className="primary-button">Save profile</button>
        </form>
        <button type="button" className="secondary-button" onClick={exportData}>Export account data</button>
      </div>
    </div>
  );
}

function AboutPage() {
  return (
    <div className="page-stack">
      <SectionHeader title="About BingeMate" subtitle="An independent TV-series diary and discovery experience." />
      <div className="content-sheet">
        <p>BingeMate is a TV diary for tracking episodes, recording rewatches, rating series, and writing spoiler-aware reviews.</p>
        <p>Your profile and watch history are protected by the BingeMate backend and can be accessed across devices.</p>
        <p>TMDB attribution: This project uses live metadata, posters, and backdrops from The Movie Database (TMDB). The TMDB API enables series discovery and detail rendering.</p>
      </div>
    </div>
  );
}

function NotFoundPage() {
  return <EmptyState title="Page not found" text="The route you requested does not exist in this version of BingeMate." />;
}

function LoadingGrid() {
  return (
    <div className="series-grid">
      {Array.from({ length: 6 }).map((_, index) => (
        <div key={index} className="skeleton-card" />
      ))}
    </div>
  );
}

function EmptyState({ title, text }) {
  return (
    <div className="empty-state">
      <div className="icon-bubble"><Clapperboard size={18} /></div>
      <h3>{title}</h3>
      <p>{text}</p>
    </div>
  );
}

export default App;

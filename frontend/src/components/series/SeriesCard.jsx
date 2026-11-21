import { Link, useNavigate } from 'react-router-dom';
import { Heart, Plus, Star } from 'lucide-react';
import { getImageUrl } from '../../services/tmdb';

function SeriesCard({ series, account, onToggleFavorite, onToggleWatchlist, onAddTracker }) {
  const navigate = useNavigate();
  const title = series.name || series.title || 'Untitled series';
  const poster = getImageUrl(series.poster_path, 'w500');
  const isFavorite = account?.data?.favorites?.includes(String(series.id));
  const isWatchlist = account?.data?.watchlist?.includes(String(series.id));
  const isTracked = account?.data?.tracker?.some((entry) => String(entry.id) === String(series.id));
  const handleAction = (action) => {
    if (!account) {
      navigate('/signup');
      return;
    }
    action(series.id, series);
  };

  return (
    <article className="series-card">
      <div className="poster-wrap">
        {poster ? <img src={poster} alt={title} loading="lazy" /> : <div className="poster-placeholder" aria-label={`${title} poster unavailable`}><span>{title}</span></div>}
        <div className="poster-overlay">
          <button type="button" className="mini-button" aria-pressed={Boolean(isWatchlist)} aria-label={account ? (isWatchlist ? `Remove ${title} from watchlist` : `Add ${title} to watchlist`) : 'Create a profile to save to your watchlist'} onClick={() => handleAction(onToggleWatchlist)}>
            <Plus size={14} />
            {isWatchlist ? 'Saved' : 'Watchlist'}
          </button>
          <button type="button" className="mini-button" aria-pressed={Boolean(isFavorite)} aria-label={account ? (isFavorite ? `Remove ${title} from favorites` : `Add ${title} to favorites`) : 'Create a profile to favorite series'} onClick={() => handleAction(onToggleFavorite)}>
            <Heart size={14} fill={isFavorite ? 'currentColor' : 'none'} />
            {isFavorite ? 'Liked' : 'Favorite'}
          </button>
        </div>
      </div>
      <div className="card-body">
        <div className="card-meta-row">
          <span className="year-tag">{(series.first_air_date || series.release_date || '').slice(0, 4) || '—'}</span>
          <span className="rating-chip"><Star size={12} /> {Number(series.vote_average || 0).toFixed(1)}</span>
        </div>
        <Link to={`/series/${series.id}`} className="series-title">{title}</Link>
        <div className="library-row">
          <button type="button" className="secondary-button" disabled={isTracked} onClick={() => account ? onAddTracker(series) : navigate('/signup')}>
            {isTracked ? 'In your library' : account ? 'Add to library' : 'Start your library'}
          </button>
        </div>
      </div>
    </article>
  );
}

export default SeriesCard;

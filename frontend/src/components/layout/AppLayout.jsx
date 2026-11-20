import { useEffect, useState } from 'react';
import { Search, Bell, Sparkles, Home, Compass, Library, Bookmark, Heart, Users, BarChart3, Settings, LogOut, LogIn, UserPlus, Tv2, Download, CalendarDays, Ellipsis, ListFilter, MessageSquareQuote, Star } from 'lucide-react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useApp } from '../../context/AppContext';

const navItems = [
  { to: '/', label: 'Home', icon: Home, requiresAuth: false },
  { to: '/discover', label: 'Discover', icon: Compass, requiresAuth: false },
  { to: '/library', label: 'Library', icon: Library },
  { to: '/diary', label: 'Diary', icon: CalendarDays },
  { to: '/watchlist', label: 'Watchlist', icon: Bookmark },
  { to: '/favorites', label: 'Favorites', icon: Heart },
  { to: '/ratings', label: 'Ratings', icon: Star },
  { to: '/lists', label: 'Lists', icon: ListFilter },
  { to: '/reviews', label: 'Reviews', icon: MessageSquareQuote },
  { to: '/activity', label: 'Activity', icon: Sparkles },
  { to: '/statistics', label: 'Stats', icon: BarChart3 },
  { to: '/people', label: 'People', icon: Users },
  { to: '/settings', label: 'Settings', icon: Settings },
];

const mobilePrimaryRoutes = ['/', '/discover', '/library', '/diary'];

function AppLayout() {
  const { currentAccount, isLoggedIn, logout, actionError, clearActionError } = useApp();
  const navigate = useNavigate();
  const location = useLocation();
  const [query, setQuery] = useState('');
  const [installPrompt, setInstallPrompt] = useState(null);
  const [mobileMoreOpen, setMobileMoreOpen] = useState(false);

  useEffect(() => {
    setMobileMoreOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const handler = (event) => {
      event.preventDefault();
      setInstallPrompt(event);
    };

    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const handleSearch = (event) => {
    if (event.type === 'keydown' && event.key !== 'Enter') return;
    const value = query.trim();
    if (!value) return;
    navigate(`/search?q=${encodeURIComponent(value)}`);
  };

  const handleInstall = async () => {
    if (!installPrompt) return;
    installPrompt.prompt();
    await installPrompt.userChoice;
    setInstallPrompt(null);
  };

  const visibleNavItems = navItems.filter(({ requiresAuth = true }) => !requiresAuth || isLoggedIn);
  const secondaryNavItems = visibleNavItems.filter(({ to }) => !mobilePrimaryRoutes.includes(to));

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand-wrap">
          <div className="brand-mark"><Tv2 size={18} /></div>
          <div>
            <div className="brand-name">BingeMate</div>
            <div className="brand-tag">Your TV universe</div>
          </div>
        </div>

        <nav className="sidebar-nav">
          {visibleNavItems.map(({ to, label, icon: Icon }) => (
            <NavLink key={to} to={to} className={({ isActive }) => `nav-link ${mobilePrimaryRoutes.includes(to) ? 'mobile-primary-nav' : 'mobile-secondary-nav'} ${isActive ? 'active' : ''}`}>
              <Icon size={16} />
              <span>{label}</span>
            </NavLink>
          ))}
          {!isLoggedIn ? (
            <>
              <NavLink to="/login" className="nav-link mobile-auth-nav">
                <LogIn size={16} />
                <span>Login</span>
              </NavLink>
              <NavLink to="/signup" className="nav-link mobile-auth-nav">
                <UserPlus size={16} />
                <span>Sign up</span>
              </NavLink>
            </>
          ) : (
            <>
              <button
                type="button"
                className={`nav-link mobile-more-toggle ${mobileMoreOpen ? 'active' : ''}`}
                aria-expanded={mobileMoreOpen}
                aria-label="More navigation"
                onClick={() => setMobileMoreOpen((open) => !open)}
              >
                <Ellipsis size={18} />
                <span>More</span>
              </button>
              {mobileMoreOpen ? (
                <div className="mobile-more-menu">
                  {secondaryNavItems.map(({ to, label, icon: Icon }) => (
                    <NavLink key={to} to={to} className={({ isActive }) => `mobile-more-link ${isActive ? 'active' : ''}`}>
                      <Icon size={16} />
                      <span>{label}</span>
                    </NavLink>
                  ))}
                  <button type="button" className="mobile-more-link danger" onClick={logout}>
                    <LogOut size={16} />
                    <span>Log out</span>
                  </button>
                </div>
              ) : null}
            </>
          )}
        </nav>

        <div className="nav-footer">
          {installPrompt ? (
            <button type="button" className="chip-button" onClick={handleInstall}>
              <Download size={14} />
              Install app
            </button>
          ) : null}
          {isLoggedIn && currentAccount ? (
            <button type="button" className="chip-button danger" onClick={logout}>
              <LogOut size={14} />
              Logout
            </button>
          ) : (
            <>
              <NavLink to="/login" className="chip-button">
                <LogIn size={14} />
                Login
              </NavLink>
              <NavLink to="/signup" className="chip-button">
                <UserPlus size={14} />
                Sign up
              </NavLink>
            </>
          )}
        </div>
      </aside>

      <div className="main-panel">
        <header className="topbar">
          <div className="topbar-search">
            <Search size={16} />
            <input type="text" value={query} onChange={(event) => setQuery(event.target.value)} onKeyDown={handleSearch} placeholder="Search shows, actors, genres" aria-label="Search" />
          </div>
          <div className="topbar-actions">
            {installPrompt ? (
              <button className="icon-button mobile-install-button" type="button" aria-label="Install BingeMate" onClick={handleInstall}>
                <Download size={17} />
              </button>
            ) : null}
            {isLoggedIn ? (
            <NavLink className="icon-button" to="/notifications" aria-label="Notifications">
              <Bell size={16} />
            </NavLink>
            ) : null}
            <NavLink to={isLoggedIn ? '/profile' : '/login'} className="profile-pill">
              <span className="profile-avatar">{currentAccount?.avatar || '👤'}</span>
              <span>{currentAccount?.displayName || 'Guest'}</span>
            </NavLink>
          </div>
        </header>

        <main className="content-wrap">
          {actionError ? (
            <div className="notice-box app-action-error" role="alert">
              <span>{actionError}</span>
              <button type="button" className="text-button" onClick={clearActionError}>Dismiss</button>
            </div>
          ) : null}
          <Outlet />
        </main>
      </div>
    </div>
  );
}

export default AppLayout;

import { useSearch } from '../context/SearchContext';
import { useAuth } from '../context/AuthContext';
import { isAdminEmail } from '../api/adminData';
import type { PageId } from '../types';

export function Navbar() {
  const { page, setPage, navOpen, setNavOpen } = useSearch();
  const { user, profile, signOut, signInWithGoogle, configured, loading } = useAuth();
  const showAdmin = Boolean(user?.email && isAdminEmail(user.email));

  const go = (target: PageId) => {
    setPage(target);
    setNavOpen(false);
  };

  return (
    <nav className="navbar">
      <div className="nav-container">
        <div
          className="nav-logo"
          onClick={() => go('home')}
          onKeyDown={(e) => e.key === 'Enter' && go('home')}
          role="button"
          tabIndex={0}
        >
          <img
            src="/logo/kogesmart-logo-nav.png"
            srcSet="/logo/kogesmart-logo-nav.png 1x, /logo/kogesmart-logo@2x.png 2x"
            width={44}
            height={44}
            alt="KoGESmart"
            className="nav-logo-img"
            decoding="async"
          />
          <div className="nav-brand">
            <span className="nav-brand-title">KoGESmart</span>
            <span className="nav-brand-sub">코호트 코드북 검색</span>
          </div>
        </div>

        <div className="nav-actions">
          <button
            type="button"
            className={`nav-toggle${navOpen ? ' active' : ''}`}
            aria-label="메뉴"
            onClick={() => setNavOpen(!navOpen)}
          >
            <span />
            <span />
            <span />
          </button>
          <ul className={`nav-menu${navOpen ? ' active' : ''}`}>
            <li>
              <a
                href="#home"
                className={`nav-link${page === 'home' ? ' active' : ''}`}
                onClick={(e) => {
                  e.preventDefault();
                  go('home');
                }}
              >
                홈
              </a>
            </li>
            <li>
              <a
                href="#search"
                className={`nav-link${page === 'search' ? ' active' : ''}`}
                onClick={(e) => {
                  e.preventDefault();
                  go('search');
                }}
              >
                코드북 검색
              </a>
            </li>
            <li>
              <a
                href="#about"
                className={`nav-link${page === 'about' ? ' active' : ''}`}
                onClick={(e) => {
                  e.preventDefault();
                  go('about');
                }}
              >
                소개
              </a>
            </li>
            {showAdmin && (
              <li>
                <a
                  href="#admin"
                  className={`nav-link${page === 'admin' ? ' active' : ''}`}
                  onClick={(e) => {
                    e.preventDefault();
                    go('admin');
                  }}
                >
                  평가DB
                </a>
              </li>
            )}
            {configured && !loading && (
              <li className="nav-auth-item">
                {user ? (
                  <div className="nav-user">
                    <span className="nav-user-name" title={user.email ?? ''}>
                      {profile?.full_name || user.email || '사용자'}
                    </span>
                    <button
                      type="button"
                      className="nav-auth-btn"
                      onClick={() => void signOut()}
                    >
                      로그아웃
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    className="nav-auth-btn nav-auth-btn--primary"
                    onClick={() => void signInWithGoogle()}
                  >
                    Google 로그인
                  </button>
                )}
              </li>
            )}
          </ul>
        </div>
      </div>
    </nav>
  );
}

import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { Sidebar } from './components/Sidebar';
import { HomePage } from './components/HomePage';
import { SearchPage } from './components/SearchPage';
import { AboutPage } from './components/AboutPage';
import { AdminPage } from './components/AdminPage';
import { LoginPanel, ProfileOnboarding } from './components/AuthPanels';
import { AuthProvider, useAuth } from './context/AuthContext';
import { SearchProvider, useSearch } from './context/SearchContext';

function AppContent() {
  const { page } = useSearch();
  const { loading, user, profile, configured } = useAuth();
  const isCenteredPage = page === 'home' || page === 'about';
  const needsLogin = page === 'search' && !loading && (!configured || !user);
  const needsProfile =
    page === 'search' && !loading && Boolean(user) && profile != null && !profile.profile_complete;
  const profileLoading =
    page === 'search' && !loading && Boolean(user) && profile == null;

  return (
    <>
      <div className="background-animation" />
      <Navbar />
      <div className={`container${isCenteredPage ? ' container--centered' : ''}${page === 'search' ? ' container--search' : ''}${page === 'admin' ? ' container--admin' : ''}`}>
        <div
          className={`main-content${page === 'search' ? ' main-content--search' : ' main-content--no-sidebar'}`}
        >
          {page === 'search' && !needsLogin && !needsProfile && !profileLoading && <Sidebar />}
          <div
            className={`content-area${page === 'search' ? ' content-area--search' : ' content-area--full'}${isCenteredPage || needsLogin ? ' content-area--centered' : ''}`}
          >
            {page === 'home' && <HomePage />}
            {page === 'about' && <AboutPage />}
            {page === 'admin' && <AdminPage />}
            {page === 'search' && loading && (
              <div className="auth-panel">
                <p>로그인 상태 확인 중…</p>
              </div>
            )}
            {page === 'search' && needsLogin && <LoginPanel />}
            {page === 'search' && profileLoading && (
              <div className="auth-panel">
                <p>프로필 불러오는 중…</p>
              </div>
            )}
            {page === 'search' && !needsLogin && !needsProfile && !profileLoading && !loading && (
              <SearchPage />
            )}
          </div>
        </div>
      </div>
      <Footer />
      {needsProfile && <ProfileOnboarding />}
    </>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <SearchProvider>
        <AppContent />
      </SearchProvider>
    </AuthProvider>
  );
}

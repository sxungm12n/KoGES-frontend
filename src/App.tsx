import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { Sidebar } from './components/Sidebar';
import { HomePage } from './components/HomePage';
import { SearchPage } from './components/SearchPage';
import { AboutPage } from './components/AboutPage';
import { SearchProvider, useSearch } from './context/SearchContext';

function AppContent() {
  const { page, status } = useSearch();
  const isCenteredPage = page === 'home' || page === 'about';
  const showSidebar = page === 'search' && status !== 'idle';

  return (
    <>
      <div className="background-animation" />
      <Navbar />
      <div className={`container${isCenteredPage ? ' container--centered' : ''}${page === 'search' ? ' container--search' : ''}`}>
        <div
          className={`main-content${page === 'search' ? ' main-content--search' : ' main-content--no-sidebar'}`}
        >
          {showSidebar && <Sidebar />}
          <div
            className={`content-area${page === 'search' ? ' content-area--search' : ' content-area--full'}${isCenteredPage ? ' content-area--centered' : ''}`}
          >
            {page === 'home' && <HomePage />}
            {page === 'search' && <SearchPage />}
            {page === 'about' && <AboutPage />}
          </div>
        </div>
      </div>
      <Footer />
    </>
  );
}

export default function App() {
  return (
    <SearchProvider>
      <AppContent />
    </SearchProvider>
  );
}

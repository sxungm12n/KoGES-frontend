import { SearchBox } from './SearchBox';
import { WeightControls } from './WeightControls';
import { RecommendedQueries } from './RecommendedQueries';
import { SearchResults } from './SearchResults';
import { useSearch } from '../context/SearchContext';

export function SearchPage() {
  const { status, errorMessage } = useSearch();
  const isLanding = status === 'idle';

  return (
    <div className={`search-page${isLanding ? ' search-page--landing' : ''}`}>
      <div className="page-header">
        <h2>데이터 코드북 검색</h2>
        <p>변수명·설명·동의어로 검색하고, 좌측 필터로 코호트·FU 차수를 좁혀 보세요.</p>
      </div>

      <div className="search-section">
        <SearchBox />
        <WeightControls />
        <RecommendedQueries />
      </div>

      {status === 'loading' && (
        <div className="loading">
          <div className="spinner-wrapper">
            <div className="spinner" />
          </div>
          <p>검색 중...</p>
        </div>
      )}

      {status === 'error' && (
        <div className="error">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
            <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="2" />
            <path d="M12 8V12M12 16H12.01" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
          <span>{errorMessage}</span>
        </div>
      )}

      {status === 'results' && <SearchResults />}
    </div>
  );
}

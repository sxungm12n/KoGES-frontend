import { SearchBox } from './SearchBox';
import { WeightControls } from './WeightControls';
import { RecommendedQueries } from './RecommendedQueries';
import { SearchResults } from './SearchResults';
import { useSearch } from '../context/SearchContext';

const EXAMPLE_QUERIES = ['수축기혈압', 'BMI', '당뇨 진단', '수면 시간', '흡연량', '우울증'];

export function SearchPage() {
  const { status, errorMessage, performSearch } = useSearch();
  const isLanding = status === 'idle';

  return (
    <div className={`search-page${isLanding ? ' search-page--landing' : ''}`}>
      <div className="page-header">
        <h2>데이터 코드북 검색</h2>
        <p>변수명·설명·동의어로 검색하고, 필터로 코호트와 FU 차수를 좁혀 보세요.</p>
      </div>

      <div className="search-section">
        <SearchBox />
        <WeightControls />
        <RecommendedQueries />
      </div>

      {isLanding && (
        <div className="search-empty">
          <span className="search-empty-label">이렇게 검색해 보세요</span>
          <div className="search-empty-chips">
            {EXAMPLE_QUERIES.map((q) => (
              <button key={q} type="button" className="chip" onClick={() => void performSearch(q)}>
                {q}
              </button>
            ))}
          </div>
        </div>
      )}

      {status === 'loading' && (
        <div className="loading" role="status">
          <div className="spinner" />
          <p>검색 중…</p>
        </div>
      )}

      {status === 'error' && (
        <div className="error" role="alert">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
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

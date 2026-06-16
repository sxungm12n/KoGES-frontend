import { useSearch } from '../context/SearchContext';

export function RecommendedQueries() {
  const { recommendedQueries, searchFromRecommendation } = useSearch();

  if (!recommendedQueries.length) return null;

  return (
    <div className="recommended-queries">
      <div className="recommended-queries-label">추천 검색어:</div>
      <div className="recommended-queries-list">
        {recommendedQueries.map((q) => (
          <button
            key={q}
            type="button"
            className="recommended-query-btn"
            onClick={() => void searchFromRecommendation(q)}
          >
            {q}
          </button>
        ))}
      </div>
    </div>
  );
}

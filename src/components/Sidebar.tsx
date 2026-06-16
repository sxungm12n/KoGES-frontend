import { useSearch } from '../context/SearchContext';

const AREA_FILTERS = [
  { value: 'as', label: '지역사회(안성/안산)' },
  { value: 'nc', label: '농촌' },
  { value: 'ct', label: '도시' },
];

const FU_FILTERS = [
  { value: '1', label: '기반조사' },
  { value: '2', label: '1차' },
  { value: '3', label: '2차' },
  { value: '4', label: '3차' },
  { value: '5', label: '4차' },
  { value: '6', label: '5차' },
  { value: '7', label: '6차' },
  { value: '8', label: '7차' },
  { value: '9', label: '8차' },
  { value: '10', label: '9차' },
];

export function Sidebar() {
  const { filters, toggleFilter, clearFilters } = useSearch();

  return (
    <aside className="sidebar">
      <div className="sidebar-header">
        <h3>필터</h3>
        <button type="button" className="clear-filters-btn" onClick={clearFilters}>
          초기화
        </button>
      </div>
      <div className="filter-group">
        <div className="filter-label">지역</div>
        <div className="filter-buttons">
          {AREA_FILTERS.map((f) => (
            <button
              key={f.value}
              type="button"
              className={`filter-btn${filters.area.includes(f.value) ? ' active' : ''}`}
              onClick={() => toggleFilter('area', f.value)}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>
      <div className="filter-group">
        <div className="filter-label">FU 차수</div>
        <div className="filter-buttons">
          {FU_FILTERS.map((f) => (
            <button
              key={f.value}
              type="button"
              className={`filter-btn${filters.fu.includes(f.value) ? ' active' : ''}`}
              onClick={() => toggleFilter('fu', f.value)}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>
    </aside>
  );
}

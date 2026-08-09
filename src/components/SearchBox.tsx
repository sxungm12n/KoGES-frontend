import { useEffect, useRef, useState } from 'react';
import { useSearch } from '../context/SearchContext';

const LIMIT_OPTIONS = ['10', '30', '50', '100'];

export function SearchBox() {
  const {
    query,
    setQuery,
    limit,
    setLimit,
    tableNames,
    filters,
    toggleTableName,
    performSearch,
  } = useSearch();

  const [limitOpen, setLimitOpen] = useState(false);
  const [tableOpen, setTableOpen] = useState(false);
  const [tableSearch, setTableSearch] = useState('');
  const limitRef = useRef<HTMLDivElement>(null);
  const tableRef = useRef<HTMLDivElement>(null);

  const filteredTables = tableSearch.trim()
    ? tableNames.filter((t) => t.toLowerCase().includes(tableSearch.toLowerCase()))
    : tableNames;

  const tablePlaceholder =
    filters.tablename.length === 0
      ? '테이블명 선택'
      : filters.tablename.length === 1
        ? filters.tablename[0]
        : `${filters.tablename[0]} 외 ${filters.tablename.length - 1}개`;

  const submit = () => void performSearch();

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (limitRef.current && !limitRef.current.contains(e.target as Node)) {
        setLimitOpen(false);
      }
      if (tableRef.current && !tableRef.current.contains(e.target as Node)) {
        setTableOpen(false);
      }
    };
    document.addEventListener('click', onDocClick);
    return () => document.removeEventListener('click', onDocClick);
  }, []);

  return (
    <div className="search-box">
      <div className="search-query-row">
        <div className="search-input-wrap">
          <span className="search-input-icon" aria-hidden="true">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
              <path
                d="M21 21L15 15M17 10C17 13.866 13.866 17 10 17C6.13401 17 3 13.866 3 10C3 6.13401 6.13401 3 10 3C13.866 3 17 6.13401 17 10Z"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </span>
          <input
            type="text"
            className="search-query-input"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && submit()}
            placeholder="의료 변수명을 검색하세요 (예: 수축기혈압, BMI, 당뇨)"
            autoComplete="off"
          />
        </div>
        <button type="button" className="search-submit-btn" onClick={submit}>
          검색
        </button>
      </div>

      <div className="search-options-row">
        <div className="custom-select search-option-select" ref={limitRef}>
          <div
            className={`select-trigger${limitOpen ? ' active' : ''}`}
            onClick={(e) => {
              e.stopPropagation();
              setLimitOpen(!limitOpen);
              setTableOpen(false);
            }}
          >
            <span className="select-label">결과 수</span>
            <span className="select-value">{limit}개</span>
            <svg className="select-arrow" width="14" height="14" viewBox="0 0 24 24" fill="none">
              <path d="M6 9L12 15L18 9" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
          {limitOpen && (
            <div className="select-dropdown">
              {LIMIT_OPTIONS.map((val) => (
                <div
                  key={val}
                  className={`select-option${limit === val ? ' active' : ''}`}
                  onClick={() => {
                    setLimit(val);
                    setLimitOpen(false);
                    if (query.trim()) void performSearch(undefined, { limit: val, log: 'filter_change' });
                  }}
                >
                  <span>{val}개</span>
                  {limit === val && (
                    <svg className="check-icon" width="14" height="14" viewBox="0 0 24 24" fill="none">
                      <path d="M20 6L9 17L4 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="custom-multiselect search-option-select" ref={tableRef}>
          <div
            className={`multiselect-trigger${tableOpen ? ' active' : ''}`}
            onClick={(e) => {
              e.stopPropagation();
              setTableOpen(!tableOpen);
              setLimitOpen(false);
            }}
          >
            <span className="select-label">테이블</span>
            <span className="multiselect-placeholder">{tablePlaceholder}</span>
            {filters.tablename.length > 0 && (
              <span className="multiselect-count">{filters.tablename.length}</span>
            )}
            <svg className="multiselect-arrow" width="14" height="14" viewBox="0 0 24 24" fill="none">
              <path d="M6 9L12 15L18 9" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
          {tableOpen && (
            <div className="multiselect-dropdown" style={{ display: 'flex' }}>
              <div className="multiselect-search">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
                  <path
                    d="M21 21L15 15M17 10C17 13.866 13.866 17 10 17C6.13401 17 3 13.866 3 10C3 6.13401 6.13401 3 10 3C13.866 3 17 6.13401 17 10Z"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
                <input
                  type="text"
                  value={tableSearch}
                  onChange={(e) => setTableSearch(e.target.value)}
                  placeholder="테이블명 검색..."
                />
              </div>
              <div className="multiselect-options">
                {filteredTables.map((name) => {
                  const checked = filters.tablename.includes(name);
                  const id = `table-${name.replace(/[^a-zA-Z0-9]/g, '-')}`;
                  return (
                    <div key={name} className={`multiselect-option${checked ? ' checked' : ''}`}>
                      <input
                        type="checkbox"
                        id={id}
                        checked={checked}
                        onChange={() => toggleTableName(name)}
                      />
                      <label htmlFor={id}>{name}</label>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

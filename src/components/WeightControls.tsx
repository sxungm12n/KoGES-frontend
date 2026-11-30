import type { CSSProperties } from 'react';
import { useSearch } from '../context/SearchContext';
import { WEIGHT_PRESETS } from '../constants/weightPresets';

export function WeightControls() {
  const {
    keywordWeight,
    setKeywordWeight,
    recommendEnabled,
    setRecommendEnabled,
    query,
    performSearch,
  } = useSearch();

  const semanticWeight = 100 - keywordWeight;
  const activePreset = WEIGHT_PRESETS.find((p) => p.keyword === keywordWeight);

  const applyWeight = (val: number) => {
    setKeywordWeight(val);
    if (query.trim()) {
      void performSearch(undefined, { keywordWeight: val, log: 'filter_change' });
    }
  };

  return (
    <details className="weight-controls">
      <summary className="weight-summary">
        <svg className="weight-summary-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          <circle cx="16" cy="6" r="2" stroke="currentColor" strokeWidth="2" />
          <circle cx="10" cy="12" r="2" stroke="currentColor" strokeWidth="2" />
          <circle cx="18" cy="18" r="2" stroke="currentColor" strokeWidth="2" />
        </svg>
        <span className="weight-title">검색 설정</span>
        <span className="weight-summary-value">
          {activePreset ? activePreset.label : '사용자 지정'} · 키워드 {keywordWeight} : 시맨틱 {semanticWeight}
          {' · '}GPT 추천 {recommendEnabled ? 'ON' : 'OFF'}
        </span>
        <svg className="weight-summary-chevron" width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M6 9l6 6 6-6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </summary>

      <div className="weight-body">
        <div className="weight-row">
          <span className="weight-row-label">
            가중치 프리셋
            <span
              className="weight-help"
              title={'키워드: 정확한 단어 매칭\n시맨틱: 의미적 유사도\n기본 시맨틱 90% (평가 MRR 최적)'}
            >
              ?
            </span>
          </span>
          <div className="weight-presets" role="group" aria-label="가중치 프리셋">
            {WEIGHT_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                className={`weight-preset-btn${keywordWeight === preset.keyword ? ' active' : ''}`}
                title={preset.hint}
                aria-pressed={keywordWeight === preset.keyword}
                onClick={() => applyWeight(preset.keyword)}
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>

        <div className="weight-mix">
          <div className="weight-mix-labels">
            <span className="weight-mix-keyword">
              키워드 <strong>{keywordWeight}%</strong>
            </span>
            <span className="weight-mix-semantic">
              시맨틱 <strong>{semanticWeight}%</strong>
            </span>
          </div>
          <input
            type="range"
            className="weight-slider"
            min={0}
            max={100}
            step={1}
            value={keywordWeight}
            style={{ '--kw': `${keywordWeight}%` } as CSSProperties}
            onChange={(e) => applyWeight(parseInt(e.target.value, 10))}
            aria-label="키워드·시맨틱 가중치"
          />
        </div>

        <label className="recommend-toggle" htmlFor="recommendToggle">
          <span className="recommend-toggle-text">
            <span className="recommend-toggle-label">GPT 추천 검색어</span>
            <span className="recommend-toggle-hint">유사도가 낮을 때 대체 검색어를 제안하고 병합 검색</span>
          </span>
          <input
            type="checkbox"
            id="recommendToggle"
            checked={recommendEnabled}
            onChange={(e) => setRecommendEnabled(e.target.checked)}
          />
          <span className="recommend-toggle-switch" aria-hidden="true" />
        </label>
      </div>
    </details>
  );
}

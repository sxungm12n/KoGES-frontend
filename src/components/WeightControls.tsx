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

  const applyWeight = (val: number) => {
    setKeywordWeight(val);
    if (query.trim()) {
      void performSearch(undefined, { keywordWeight: val, log: 'filter_change' });
    }
  };

  return (
    <div className="weight-controls">
      <div className="weight-header">
        <div className="weight-header-left">
          <span className="weight-title">검색 가중치</span>
          <span
            className="weight-help"
            title={
              '키워드: 정확한 단어 매칭\n시맨틱: 의미적 유사도\n기본 시맨틱 90% (평가 MRR 최적)'
            }
          >
            ?
          </span>
        </div>
        <label
          className="recommend-toggle"
          htmlFor="recommendToggle"
          title="유사도가 낮을 때 GPT 추천 검색어로 병합 검색"
        >
          <span className="recommend-toggle-label">GPT 추천</span>
          <input
            type="checkbox"
            id="recommendToggle"
            checked={recommendEnabled}
            onChange={(e) => setRecommendEnabled(e.target.checked)}
          />
          <span className="recommend-toggle-switch" aria-hidden="true" />
        </label>
      </div>

      <div className="weight-presets">
        {WEIGHT_PRESETS.map((preset) => (
          <button
            key={preset.id}
            type="button"
            className={`weight-preset-btn${keywordWeight === preset.keyword ? ' active' : ''}`}
            title={preset.hint}
            onClick={() => applyWeight(preset.keyword)}
          >
            {preset.label}
          </button>
        ))}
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
        <div className="weight-slider-wrap">
          <input
            type="range"
            className="weight-slider"
            min={0}
            max={100}
            step={1}
            value={keywordWeight}
            style={{
              background: `linear-gradient(to right, var(--primary) 0%, var(--primary) ${keywordWeight}%, var(--secondary) ${keywordWeight}%, var(--secondary) 100%)`,
            }}
            onChange={(e) => applyWeight(parseInt(e.target.value, 10))}
            aria-label="키워드·시맨틱 가중치"
          />
        </div>
        <div className="weight-slider-labels">
          <span>키워드</span>
          <span>균형</span>
          <span>시맨틱</span>
        </div>
      </div>
    </div>
  );
}

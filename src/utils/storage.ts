export const RECOMMEND_STORAGE_KEY = 'koges_recommend_enabled';
export const KEYWORD_WEIGHT_STORAGE_KEY = 'koges_keyword_weight';

export function loadRecommendEnabled(): boolean {
  const saved = localStorage.getItem(RECOMMEND_STORAGE_KEY);
  if (saved === null) return true;
  return saved === 'true';
}

export function saveRecommendEnabled(enabled: boolean) {
  localStorage.setItem(RECOMMEND_STORAGE_KEY, String(enabled));
}

/** 평가 최적: 시맨틱 90% / 키워드 10% */
export const DEFAULT_KEYWORD_WEIGHT = 10;

export function loadKeywordWeight(): number {
  const saved = localStorage.getItem(KEYWORD_WEIGHT_STORAGE_KEY);
  if (saved === null) return DEFAULT_KEYWORD_WEIGHT;
  const n = parseInt(saved, 10);
  if (Number.isNaN(n) || n < 0 || n > 100) return DEFAULT_KEYWORD_WEIGHT;
  return n;
}

export function saveKeywordWeight(weight: number) {
  localStorage.setItem(KEYWORD_WEIGHT_STORAGE_KEY, String(weight));
}

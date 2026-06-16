/** 검색 가중치 프리셋 (키워드 %). 시맨틱 % = 100 - keyword */
export interface WeightPreset {
  id: string;
  label: string;
  keyword: number;
  hint?: string;
}

export const WEIGHT_PRESETS: WeightPreset[] = [
  { id: 'semantic', label: '시맨틱 우선', keyword: 0, hint: '시맨틱 100%' },
  { id: 'eval', label: '평가 최적', keyword: 10, hint: '9:1 · MRR 최적' },
  { id: 'balanced', label: '균형', keyword: 50, hint: '5:5' },
  { id: 'keyword', label: '키워드 우선', keyword: 100, hint: '키워드 100%' },
];

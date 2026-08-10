export interface RegionInfo {
  코드?: string;
}

export interface SearchResultItem {
  integrated_var_name?: string;
  tablename?: string;
  Label?: string;
  Variable?: string;
  Variable_design?: string;
  Type?: string;
  similarity_score?: number;
  keyword_score?: number;
  hybrid_score?: number;
  semantic_score?: number;
  rerank_score?: number;
  FU?: string | number;
  AS?: string | number;
  NC?: string | number;
  CT?: string | number;
  차수별_정보?: Record<string, RegionInfo[][]>;
}

export interface SearchResponse {
  query?: string;
  normalized_query?: string;
  preprocess_steps?: string[];
  results?: SearchResultItem[];
  count?: number;
  response_time_ms?: number;
  error?: string;
  recommended_queries?: string[];
  /** true면 원본+추천 3개 병합 검색 (상위 10건 시맨틱 유사도 < 0.4 존재 시) */
  merge_recommended?: boolean;
  fusion?: string;
  mode?: string;
  source?: string;
  reranked?: boolean;
}

/** 검색 로그를 남길지 / 어떤 trigger 로 남길지 */
export type SearchLogMode = 'submit' | 'recommend_click' | 'filter_change' | false;

export interface ActiveFilters {
  area: string[];
  fu: string[];
  tablename: string[];
}

export interface GroupedResult {
  integrated_var_name: string;
  tablename: string;
  Label: string;
  Variable: string;
  Variable_design: string;
  Type: string;
  items: SearchResultItem[];
  similarity_score?: number;
  keyword_score?: number;
  hybrid_score: number;
}

export type PageId = 'home' | 'search' | 'about' | 'admin';

export type SearchStatus = 'idle' | 'loading' | 'error' | 'results';

export interface SearchParams {
  query: string;
  limit: string;
  keywordWeight: number;
  semanticWeight: number;
  filters: ActiveFilters;
  recommend: boolean;
}

export interface MultiSearchParams extends Omit<SearchParams, 'query' | 'recommend'> {
  originalQuery?: string;
  queries: string[];
}

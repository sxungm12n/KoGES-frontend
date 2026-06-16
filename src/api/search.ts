import type { ActiveFilters, SearchParams, MultiSearchParams } from './types';

const API_BASE = (import.meta.env.VITE_API_URL ?? '').replace(/\/$/, '');

function appendFilters(params: URLSearchParams, filters: ActiveFilters) {
  filters.fu.forEach((fu) => params.append('fu', fu));
  filters.area.forEach((area) => params.append('area', area));
  filters.tablename.forEach((tablename) => params.append('tablename', tablename));
}

function appendWeights(
  params: URLSearchParams,
  keywordWeight: number,
  semanticWeight: number,
) {
  params.set('keyword_weight', String(keywordWeight));
  params.set('semantic_weight', String(semanticWeight));
  params.set('fusion', 'weighted');
}

async function parseResponse(response: Response) {
  if (!response.ok) {
    if (response.status === 503) {
      throw new Error('서버가 아직 준비 중입니다. 1~2분 후 다시 시도해주세요.');
    }
    if (response.status === 502) {
      throw new Error('백엔드에 연결할 수 없습니다. Docker가 실행 중인지 확인해주세요.');
    }
    throw new Error(`HTTP error! status: ${response.status}`);
  }
  return response.json();
}

export async function searchApi({
  query,
  limit,
  keywordWeight,
  semanticWeight,
  filters,
  recommend,
}: SearchParams) {
  const params = new URLSearchParams({
    q: query,
    limit,
    recommend: recommend ? 'true' : 'false',
  });
  appendWeights(params, keywordWeight, semanticWeight);
  appendFilters(params, filters);
  const response = await fetch(`${API_BASE}/api/semantic-search?${params}`);
  return parseResponse(response);
}

export async function multiSearchApi({
  originalQuery,
  queries,
  limit,
  keywordWeight,
  semanticWeight,
  filters,
}: MultiSearchParams) {
  const params = new URLSearchParams({ limit });
  appendWeights(params, keywordWeight, semanticWeight);
  if (originalQuery?.trim()) {
    params.append('q', originalQuery.trim());
  }
  queries.forEach((q) => params.append('queries', q));
  appendFilters(params, filters);
  const response = await fetch(`${API_BASE}/api/semantic-search?${params}`);
  return parseResponse(response);
}

export async function fetchTableNames(): Promise<string[]> {
  const response = await fetch(`${API_BASE}/api/tablenames`);
  if (!response.ok) {
    throw new Error(`HTTP error! status: ${response.status}`);
  }
  const data = await response.json();
  return data.tablenames ?? [];
}

import type { ActiveFilters, GroupedResult, SearchResultItem } from './types';

const FU_MAP: Record<number, string> = {
  1: '기반조사',
  2: '1차',
  3: '2차',
  4: '3차',
  5: '4차',
  6: '5차',
  7: '6차',
  8: '7차',
  9: '8차',
  10: '9차',
};

const CHASU_TO_FU: Record<string, number> = {
  기반: 1,
  '1차': 2,
  '2차': 3,
  '3차': 4,
  '4차': 5,
  '5차': 6,
  '6차': 7,
  '7차': 8,
  '8차': 9,
  '9차': 10,
};

export function getFuLabel(fu: string | number): string {
  if (!fu) return '';
  const fuNum = parseInt(String(fu), 10);
  return FU_MAP[fuNum] || `FU${fuNum}`;
}

export function sortByHybridScore(items: SearchResultItem[]): SearchResultItem[] {
  return [...items].sort((a, b) => {
    const scoreA = Number(a.hybrid_score) || 0;
    const scoreB = Number(b.hybrid_score) || 0;
    return scoreB - scoreA;
  });
}

export function groupResults(
  items: SearchResultItem[],
  filters: ActiveFilters,
): GroupedResult[] {
  const grouped: Record<string, GroupedResult> = {};

  items.forEach((item) => {
    const key = `${item.integrated_var_name || ''}_${item.tablename || ''}`;
    if (!grouped[key]) {
      grouped[key] = {
        integrated_var_name: item.integrated_var_name || '이름 없음',
        tablename: item.tablename || '',
        Label: item.Label || '',
        Variable: item.Variable || '',
        Variable_design: item.Variable_design || '',
        Type: item.Type || '',
        items: [],
        similarity_score: item.similarity_score,
        keyword_score: item.keyword_score,
        hybrid_score: item.hybrid_score || 0,
      };
    }
    grouped[key].items.push(item);
    const currentScore = item.hybrid_score || 0;
    if (currentScore > (grouped[key].hybrid_score || 0)) {
      grouped[key].hybrid_score = currentScore;
    }
  });

  return Object.values(grouped).sort((a, b) => {
    const scoreA = Number(a.hybrid_score) || 0;
    const scoreB = Number(b.hybrid_score) || 0;
    return scoreB - scoreA;
  });
}

export interface CohortDisplay {
  key: 'AS' | 'NC' | 'CT';
  label: string;
  fuLabels: string[];
}

export function buildCohortInfo(
  group: GroupedResult,
  filters: ActiveFilters,
): CohortDisplay[] {
  const cohortInfo: Record<'AS' | 'NC' | 'CT', Set<string>> = {
    AS: new Set(),
    NC: new Set(),
    CT: new Set(),
  };

  const fuFilters = filters.fu;
  const areaFilters: ('AS' | 'NC' | 'CT')[] = [];
  if (filters.area.includes('as')) areaFilters.push('AS');
  if (filters.area.includes('nc')) areaFilters.push('NC');
  if (filters.area.includes('ct')) areaFilters.push('CT');

  group.items.forEach((item) => {
    const info = item.차수별_정보;
    if (!info || typeof info !== 'object') {
      const fu = item.FU;
      if (!fu) return;
      if (fuFilters.length > 0 && !fuFilters.includes(String(fu))) return;
      if (areaFilters.length > 0) {
        const match =
          (areaFilters.includes('AS') && (item.AS === '1' || item.AS === 1)) ||
          (areaFilters.includes('NC') && (item.NC === '1' || item.NC === 1)) ||
          (areaFilters.includes('CT') && (item.CT === '1' || item.CT === 1));
        if (!match) return;
      }
      if (item.AS === '1' || item.AS === 1) cohortInfo.AS.add(String(fu));
      if (item.NC === '1' || item.NC === 1) cohortInfo.NC.add(String(fu));
      if (item.CT === '1' || item.CT === 1) cohortInfo.CT.add(String(fu));
      return;
    }

    Object.keys(info).forEach((chasu) => {
      const fu = CHASU_TO_FU[chasu];
      if (!fu) return;
      if (fuFilters.length > 0 && !fuFilters.includes(String(fu))) return;

      const regions = info[chasu];
      if (!Array.isArray(regions)) return;

      regions.forEach((regionGroup) => {
        if (!Array.isArray(regionGroup)) return;
        regionGroup.forEach((region) => {
          if (!region || typeof region !== 'object') return;
          const code = region.코드 as 'AS' | 'NC' | 'CT' | undefined;
          if (!code) return;
          if (areaFilters.length > 0 && !areaFilters.includes(code)) return;
          cohortInfo[code].add(String(fu));
        });
      });
    });
  });

  const order: { key: 'AS' | 'NC' | 'CT'; label: string }[] = [
    { key: 'AS', label: '지역사회(안성/안산)' },
    { key: 'NC', label: '농촌' },
    { key: 'CT', label: '도시' },
  ];

  return order
    .filter((c) => {
      if (areaFilters.length > 0 && !areaFilters.includes(c.key)) return false;
      return cohortInfo[c.key].size > 0;
    })
    .map((c) => ({
      ...c,
      fuLabels: Array.from(cohortInfo[c.key])
        .sort((a, b) => parseInt(a, 10) - parseInt(b, 10))
        .map(getFuLabel)
        .filter(Boolean),
    }));
}

export function mergeMultiSearchQueries(
  originalQuery: string,
  extraQueries: string[],
): string[] {
  const merged: string[] = [];
  const seen = new Set<string>();
  for (const q of [originalQuery, ...extraQueries]) {
    const text = String(q || '').trim();
    if (!text || seen.has(text)) continue;
    seen.add(text);
    merged.push(text);
  }
  return merged;
}

function normalizeSemanticScore(similarityScore: number): number {
  return Math.max(0, 1 - similarityScore / 2);
}

export function resultSemanticConfidence(result: {
  similarity_score?: number | null;
  semantic_score?: number | null;
}): number {
  const sim = result.similarity_score;
  if (sim !== undefined && sim !== null) {
    return normalizeSemanticScore(Number(sim));
  }
  const sem = result.semantic_score;
  if (sem !== undefined && sem !== null) {
    const semF = Number(sem);
    if (semF >= 0 && semF <= 1) return semF;
    return normalizeSemanticScore(semF);
  }
  return 0;
}

/** 상위 10건 시맨틱 유사도가 모두 threshold 이상이면 GPT 병합 검색 생략 */
export function shouldMergeRecommendations(
  results: {
    similarity_score?: number | null;
    semantic_score?: number | null;
  }[],
  threshold = 0.4,
  topN = 10,
): boolean {
  const top = results.slice(0, topN);
  if (top.length < topN) return true;
  return top.some((r) => resultSemanticConfidence(r) < threshold);
}

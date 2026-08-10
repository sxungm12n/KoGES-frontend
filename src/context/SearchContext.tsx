import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { fetchTableNames, multiSearchApi, searchApi } from '../api/search';
import { logSearchEvent } from '../api/evalLog';
import { useAuth } from './AuthContext';
import type {
  ActiveFilters,
  PageId,
  SearchLogMode,
  SearchResponse,
  SearchStatus,
} from '../types';
import { mergeMultiSearchQueries, sortByHybridScore, shouldMergeRecommendations } from '../utils/search';
import { loadRecommendEnabled, loadKeywordWeight, saveRecommendEnabled, saveKeywordWeight } from '../utils/storage';

interface SearchContextValue {
  page: PageId;
  setPage: (page: PageId) => void;
  query: string;
  setQuery: (q: string) => void;
  limit: string;
  setLimit: (l: string) => void;
  keywordWeight: number;
  setKeywordWeight: (w: number) => void;
  recommendEnabled: boolean;
  setRecommendEnabled: (v: boolean) => void;
  filters: ActiveFilters;
  toggleFilter: (type: keyof ActiveFilters, value: string) => void;
  clearFilters: () => void;
  toggleTableName: (name: string) => void;
  tableNames: string[];
  status: SearchStatus;
  errorMessage: string;
  results: SearchResponse | null;
  gptRefreshing: boolean;
  recommendedQueries: string[];
  lastSearchLogId: string | null;
  performSearch: (
    q?: string,
    overrides?: { keywordWeight?: number; limit?: string; log?: SearchLogMode },
  ) => Promise<void>;
  searchFromRecommendation: (q: string) => Promise<void>;
  navOpen: boolean;
  setNavOpen: (open: boolean) => void;
}

const SearchContext = createContext<SearchContextValue | null>(null);

const EMPTY_FILTERS: ActiveFilters = { area: [], fu: [], tablename: [] };

export function SearchProvider({ children }: { children: ReactNode }) {
  const { user, profile } = useAuth();
  const [page, setPageState] = useState<PageId>('home');
  const [query, setQuery] = useState('');
  const [limit, setLimit] = useState('30');
  const [keywordWeight, setKeywordWeightState] = useState(loadKeywordWeight);
  const [recommendEnabled, setRecommendEnabledState] = useState(loadRecommendEnabled);
  const [filters, setFilters] = useState<ActiveFilters>({ ...EMPTY_FILTERS });
  const [tableNames, setTableNames] = useState<string[]>([]);
  const [status, setStatus] = useState<SearchStatus>('idle');
  const [errorMessage, setErrorMessage] = useState('');
  const [results, setResults] = useState<SearchResponse | null>(null);
  const [gptRefreshing, setGptRefreshing] = useState(false);
  const [recommendedQueries, setRecommendedQueries] = useState<string[]>([]);
  const [lastSearchLogId, setLastSearchLogId] = useState<string | null>(null);
  const [navOpen, setNavOpen] = useState(false);
  const recommendTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const userRef = useRef(user);
  const profileRef = useRef(profile);
  userRef.current = user;
  profileRef.current = profile;

  const semanticWeight = 100 - keywordWeight;

  const maybeLogSearch = useCallback(
    async (
      searchQuery: string,
      activeFilters: ActiveFilters,
      kwPct: number,
      lim: string,
      rec: boolean,
      data: SearchResponse,
      log: SearchLogMode,
    ) => {
      if (!log) return;
      const u = userRef.current;
      const p = profileRef.current;
      if (!u || !p?.profile_complete) return;
      const id = await logSearchEvent({
        userId: u.id,
        query: searchQuery,
        filters: activeFilters,
        limit: lim,
        keywordWeight: kwPct / 100,
        semanticWeight: (100 - kwPct) / 100,
        recommendEnabled: rec,
        triggeredBy: log,
        response: data,
      });
      if (id) setLastSearchLogId(id);
    },
    [],
  );

  const setKeywordWeight = useCallback((w: number) => {
    const clamped = Math.min(100, Math.max(0, w));
    setKeywordWeightState(clamped);
    saveKeywordWeight(clamped);
  }, []);

  const setPage = useCallback((p: PageId) => {
    setPageState(p);
    const hash =
      p === 'home'
        ? '#home'
        : p === 'search'
          ? '#search'
          : p === 'admin'
            ? '#admin'
            : '#about';
    window.location.hash = hash;
  }, []);

  const setRecommendEnabled = useCallback((v: boolean) => {
    setRecommendEnabledState(v);
    saveRecommendEnabled(v);
    if (!v) setRecommendedQueries([]);
  }, []);

  const toggleFilter = useCallback(
    (type: keyof ActiveFilters, value: string) => {
      setFilters((prev) => {
        const list = prev[type];
        const nextList = list.includes(value)
          ? list.filter((v) => v !== value)
          : [...list, value];
        const next = { ...prev, [type]: nextList };
        if (query.trim()) {
          void searchWithFilters(query, next);
        }
        return next;
      });
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [query, limit, keywordWeight, recommendEnabled],
  );

  const toggleTableName = useCallback(
    (name: string) => {
      setFilters((prev) => {
        const list = prev.tablename;
        const nextList = list.includes(name)
          ? list.filter((t) => t !== name)
          : [...list, name];
        const next = { ...prev, tablename: nextList };
        if (query.trim()) {
          void searchWithFilters(query, next);
        }
        return next;
      });
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [query, limit, keywordWeight, recommendEnabled],
  );

  const clearFilters = useCallback(() => {
    const next = { ...EMPTY_FILTERS };
    setFilters(next);
    if (query.trim()) {
      void searchWithFilters(query, next);
    }
  }, [query]);

  const searchWithFilters = async (
    searchQuery: string,
    activeFilters: ActiveFilters,
  ) => {
    if (recommendTimer.current) clearTimeout(recommendTimer.current);
    setStatus('loading');
    setErrorMessage('');
    setRecommendedQueries([]);
    try {
      const data = await searchApi({
        query: searchQuery,
        limit,
        keywordWeight: keywordWeight / 100,
        semanticWeight: (100 - keywordWeight) / 100,
        filters: activeFilters,
        recommend: recommendEnabled,
      });
      applySearchResponse(data, true);
      // 필터 변경 재검색도 스냅샷 기록 (좋아요·평가용). 검색횟수 집계는 submit만.
      if (!data.error && data.results?.length) {
        void maybeLogSearch(
          searchQuery,
          activeFilters,
          keywordWeight,
          limit,
          recommendEnabled,
          data,
          'filter_change',
        );
      }
    } catch (err) {
      setStatus('error');
      setErrorMessage(
        `검색 중 오류가 발생했습니다: ${err instanceof Error ? err.message : String(err)}`,
      );
      setResults(null);
    }
  };

  const applySearchResponse = useCallback(
    (data: SearchResponse, enableRecommendUI: boolean) => {
      if (data.error) {
        setStatus('error');
        setErrorMessage(data.error);
        setResults(null);
        return;
      }
      if (!data.results?.length) {
        setStatus('error');
        setErrorMessage('검색 결과가 없습니다.');
        setResults(null);
        return;
      }

      const sorted = sortByHybridScore(data.results);
      const payload = { ...data, results: sorted };
      setResults(payload);
      setStatus('results');

      if (
        enableRecommendUI &&
        recommendEnabled &&
        data.recommended_queries?.length
      ) {
        const recs = data.recommended_queries.slice(0, 3);
        setRecommendedQueries(recs);

        const doMerge =
          data.merge_recommended ??
          shouldMergeRecommendations(sorted);

        if (doMerge) {
          if (recommendTimer.current) clearTimeout(recommendTimer.current);
          recommendTimer.current = setTimeout(() => {
            void runMultiSearch(recs, data.query || '');
          }, 500);
        }
      } else {
        setRecommendedQueries([]);
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [recommendEnabled],
  );

  const runMultiSearch = async (queries: string[], originalQuery: string) => {
    const merged = mergeMultiSearchQueries(originalQuery, queries);
    if (!merged.length) return;

    setGptRefreshing(true);
    try {
      const data = await multiSearchApi({
        originalQuery,
        queries: merged,
        limit,
        keywordWeight: keywordWeight / 100,
        semanticWeight: semanticWeight / 100,
        filters,
      });
      if (!data.error && data.results?.length) {
        const sorted = sortByHybridScore(data.results);
        setResults({ ...data, results: sorted });
        setStatus('results');
      }
    } catch (err) {
      console.error('추천 검색어 검색 오류:', err);
    } finally {
      setGptRefreshing(false);
    }
  };

  const performSearch = useCallback(
    async (
      q?: string,
      overrides?: { keywordWeight?: number; limit?: string; log?: SearchLogMode },
    ) => {
      const searchQuery = q !== undefined ? q : query;
      if (q !== undefined) setQuery(searchQuery);
      if (recommendTimer.current) clearTimeout(recommendTimer.current);

      const kw = overrides?.keywordWeight ?? keywordWeight;
      const lim = overrides?.limit ?? limit;
      const log: SearchLogMode = overrides?.log === undefined ? 'submit' : overrides.log;

      setStatus('loading');
      setErrorMessage('');
      setRecommendedQueries([]);

      try {
        const data = await searchApi({
          query: searchQuery,
          limit: lim,
          keywordWeight: kw / 100,
          semanticWeight: (100 - kw) / 100,
          filters,
          recommend: recommendEnabled,
        });
        applySearchResponse(data, true);
        if (!data.error && data.results?.length) {
          void maybeLogSearch(
            searchQuery,
            filters,
            kw,
            lim,
            recommendEnabled,
            data,
            log,
          );
        }
      } catch (err) {
        setStatus('error');
        setErrorMessage(
          `검색 중 오류가 발생했습니다: ${err instanceof Error ? err.message : String(err)}`,
        );
        setResults(null);
      }
    },
    [
      query,
      limit,
      keywordWeight,
      filters,
      recommendEnabled,
      applySearchResponse,
      maybeLogSearch,
    ],
  );

  const searchFromRecommendation = useCallback(
    async (q: string) => {
      setQuery(q);
      await performSearch(q, { log: 'recommend_click' });
    },
    [performSearch],
  );

  useEffect(() => {
    void fetchTableNames()
      .then(setTableNames)
      .catch((err) => console.error('테이블명 목록 로드 실패:', err));
  }, []);

  useEffect(() => {
    const syncHash = () => {
      const hash = window.location.hash || '#home';
      if (hash === '#search') setPageState('search');
      else if (hash === '#about') setPageState('about');
      else if (hash === '#admin') setPageState('admin');
      else setPageState('home');
    };
    syncHash();
    window.addEventListener('hashchange', syncHash);
    return () => window.removeEventListener('hashchange', syncHash);
  }, []);

  useEffect(() => {
    return () => {
      if (recommendTimer.current) clearTimeout(recommendTimer.current);
    };
  }, []);

  const value = useMemo<SearchContextValue>(
    () => ({
      page,
      setPage,
      query,
      setQuery,
      limit,
      setLimit,
      keywordWeight,
      setKeywordWeight,
      recommendEnabled,
      setRecommendEnabled,
      filters,
      toggleFilter,
      clearFilters,
      toggleTableName,
      tableNames,
      status,
      errorMessage,
      results,
      gptRefreshing,
      recommendedQueries,
      lastSearchLogId,
      performSearch,
      searchFromRecommendation,
      navOpen,
      setNavOpen,
    }),
    [
      page,
      setPage,
      query,
      limit,
      keywordWeight,
      setKeywordWeight,
      recommendEnabled,
      setRecommendEnabled,
      filters,
      toggleFilter,
      clearFilters,
      toggleTableName,
      tableNames,
      status,
      errorMessage,
      results,
      gptRefreshing,
      recommendedQueries,
      lastSearchLogId,
      performSearch,
      searchFromRecommendation,
      navOpen,
    ],
  );

  return (
    <SearchContext.Provider value={value}>{children}</SearchContext.Provider>
  );
}

export function useSearch() {
  const ctx = useContext(SearchContext);
  if (!ctx) throw new Error('useSearch must be used within SearchProvider');
  return ctx;
}

import { supabase } from '../lib/supabase';
import type { ActiveFilters, SearchResultItem, SearchResponse } from '../types';

export type SearchTriggeredBy =
  | 'submit'
  | 'recommend_click'
  | 'filter_change'
  | 'api';

export interface ProfileRow {
  id: string;
  email: string;
  full_name: string | null;
  avatar_url: string | null;
  org: string | null;
  job_title: string | null;
  profile_complete: boolean;
}

function filtersSnapshot(filters: ActiveFilters) {
  return {
    fu: [...filters.fu],
    area: [...filters.area],
    tablename: [...filters.tablename],
  };
}

export async function fetchProfile(userId: string): Promise<ProfileRow | null> {
  if (!supabase) return null;
  const { data, error } = await supabase
    .from('profiles')
    .select('id, email, full_name, avatar_url, org, job_title, profile_complete')
    .eq('id', userId)
    .maybeSingle();
  if (error) {
    console.error('profiles fetch', error);
    return null;
  }
  return data;
}

export async function updateProfile(
  userId: string,
  patch: { org: string; job_title: string; full_name?: string },
): Promise<{ ok: true } | { ok: false; message: string }> {
  if (!supabase) return { ok: false, message: 'Supabase 미설정' };
  const { error } = await supabase
    .from('profiles')
    .update({
      org: patch.org.trim(),
      job_title: patch.job_title.trim(),
      ...(patch.full_name != null ? { full_name: patch.full_name.trim() } : {}),
      last_seen_at: new Date().toISOString(),
    })
    .eq('id', userId);
  if (error) return { ok: false, message: error.message };
  return { ok: true };
}

export async function logSearchEvent(params: {
  userId: string;
  query: string;
  filters: ActiveFilters;
  limit: string;
  keywordWeight: number; // 0..1
  semanticWeight: number; // 0..1
  recommendEnabled: boolean;
  triggeredBy: SearchTriggeredBy;
  response: SearchResponse;
}): Promise<string | null> {
  if (!supabase) return null;
  const lim = Number(params.limit);
  const limit_n = ([10, 30, 50, 100].includes(lim) ? lim : 30) as 10 | 30 | 50 | 100;
  const client_event_id = crypto.randomUUID();
  const r = params.response;

  const { data, error } = await supabase
    .from('search_logs')
    .insert({
      user_id: params.userId,
      client_event_id,
      query: params.query.trim(),
      normalized_query: (r as { normalized_query?: string }).normalized_query ?? null,
      preprocess_steps: (r as { preprocess_steps?: string[] }).preprocess_steps ?? [],
      filters: filtersSnapshot(params.filters),
      limit_n,
      semantic_weight: params.semanticWeight,
      keyword_weight: params.keywordWeight,
      fusion: (r as { fusion?: string }).fusion ?? 'weighted',
      recommend_enabled: params.recommendEnabled,
      merge_recommended: r.merge_recommended ?? null,
      result_count: r.count ?? r.results?.length ?? null,
      response_time_ms: r.response_time_ms ?? null,
      mode: (r as { mode?: string }).mode ?? null,
      reranked: (r as { reranked?: boolean }).reranked ?? null,
      api_source: (r as { source?: string }).source ?? null,
      triggered_by: params.triggeredBy,
      client_meta: {
        path: typeof window !== 'undefined' ? window.location.href : null,
      },
    })
    .select('id')
    .single();

  if (error) {
    console.error('search_logs insert', error);
    return null;
  }

  const searchLogId = data.id as string;
  const results = r.results ?? [];
  if (results.length) {
    await insertImpressions(searchLogId, results);
  }
  return searchLogId;
}

async function insertImpressions(searchLogId: string, results: SearchResultItem[]) {
  if (!supabase) return;
  const rows = results.slice(0, 100).map((item, i) => ({
    search_log_id: searchLogId,
    rank: i + 1,
    integrated_var_name: item.integrated_var_name ?? '',
    tablename: item.tablename ?? '',
    label: item.Label ?? '',
    hybrid_score: item.hybrid_score ?? null,
    semantic_score: item.similarity_score ?? null,
    keyword_score: item.keyword_score ?? null,
    rerank_score: (item as { rerank_score?: number }).rerank_score ?? null,
  }));
  const { error } = await supabase.from('search_impressions').insert(rows);
  if (error) console.error('search_impressions insert', error);
}

export async function fetchLikedVarKeys(userId: string): Promise<Set<string>> {
  if (!supabase) return new Set();
  const { data, error } = await supabase
    .from('variable_likes')
    .select('var_key, integrated_var_name, tablename, label')
    .eq('user_id', userId);
  if (error) {
    console.error('likes fetch', error);
    return new Set();
  }
  // UI lookup by composite display key (ivn|table|label) — var_key is hash
  const keys = new Set<string>();
  for (const row of data ?? []) {
    keys.add(displayVarKey(row.integrated_var_name, row.tablename, row.label));
  }
  return keys;
}

export function displayVarKey(
  integrated_var_name: string,
  tablename: string,
  label: string,
): string {
  return `${integrated_var_name}\u001f${tablename}\u001f${label}`;
}

export async function likeVariable(params: {
  userId: string;
  integrated_var_name: string;
  tablename: string;
  label: string;
  searchLogId?: string | null;
}): Promise<{ ok: true } | { ok: false; message: string }> {
  if (!supabase) return { ok: false, message: 'Supabase 미설정' };
  const { error } = await supabase.from('variable_likes').insert({
    user_id: params.userId,
    integrated_var_name: params.integrated_var_name,
    tablename: params.tablename,
    label: params.label,
    search_log_id: params.searchLogId ?? null,
  });
  if (error) {
    if (error.code === '23505') return { ok: true }; // already liked
    return { ok: false, message: error.message };
  }
  return { ok: true };
}

export async function unlikeVariable(params: {
  userId: string;
  integrated_var_name: string;
  tablename: string;
  label: string;
}): Promise<{ ok: true } | { ok: false; message: string }> {
  if (!supabase) return { ok: false, message: 'Supabase 미설정' };
  // DB var_key is computed by trigger; delete by natural key columns
  const { error } = await supabase
    .from('variable_likes')
    .delete()
    .eq('user_id', params.userId)
    .eq('integrated_var_name', params.integrated_var_name)
    .eq('tablename', params.tablename)
    .eq('label', params.label);
  if (error) return { ok: false, message: error.message };
  return { ok: true };
}

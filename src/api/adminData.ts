import { supabase } from '../lib/supabase';

export function isAdminEmail(email: string | null | undefined): boolean {
  if (!email) return false;
  const raw = (import.meta.env.VITE_ADMIN_EMAILS ?? 'tjdalsdk56@gmail.com').trim();
  const allow = raw
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  return allow.includes(email.trim().toLowerCase());
}

export async function adminFetchProfiles() {
  if (!supabase) throw new Error('Supabase 미설정');
  const { data, error } = await supabase
    .from('profiles')
    .select(
      'id, email, full_name, org, job_title, profile_complete, created_at, last_seen_at',
    )
    .order('created_at', { ascending: false })
    .limit(500);
  if (error) throw error;
  return data ?? [];
}

export async function adminFetchSearchLogs() {
  if (!supabase) throw new Error('Supabase 미설정');
  const { data, error } = await supabase
    .from('search_logs')
    .select(
      'id, user_id, query, filters, triggered_by, result_count, response_time_ms, semantic_weight, keyword_weight, recommend_enabled, created_at',
    )
    .order('created_at', { ascending: false })
    .limit(500);
  if (error) throw error;
  return data ?? [];
}

export async function adminFetchLikes() {
  if (!supabase) throw new Error('Supabase 미설정');
  const { data, error } = await supabase
    .from('variable_likes')
    .select(
      `
      id,
      user_id,
      integrated_var_name,
      tablename,
      label,
      search_log_id,
      created_at,
      search_logs (
        query,
        filters,
        triggered_by,
        created_at
      )
    `,
    )
    .order('created_at', { ascending: false })
    .limit(500);
  if (error) throw error;
  return data ?? [];
}

export async function adminFetchUserStats() {
  if (!supabase) throw new Error('Supabase 미설정');
  const { data, error } = await supabase
    .from('v_user_search_stats')
    .select('*')
    .order('search_count_submit', { ascending: false })
    .limit(500);
  if (error) throw error;
  return data ?? [];
}

export async function adminFetchPopularQueries() {
  if (!supabase) throw new Error('Supabase 미설정');
  const { data, error } = await supabase
    .from('v_popular_queries')
    .select('*')
    .order('searches', { ascending: false })
    .limit(100);
  if (error) throw error;
  return data ?? [];
}

export async function adminFetchLikedVariables() {
  if (!supabase) throw new Error('Supabase 미설정');
  const { data, error } = await supabase
    .from('v_liked_variables')
    .select('*')
    .order('like_count', { ascending: false })
    .limit(100);
  if (error) throw error;
  return data ?? [];
}

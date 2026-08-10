import { supabase } from '../lib/supabase';

/** UI 힌트용. 실제 데이터 접근은 Supabase RLS + is_admin()이 막음. */
export function isAdminEmail(email: string | null | undefined): boolean {
  if (!email) return false;
  const raw = (import.meta.env.VITE_ADMIN_EMAILS ?? 'tjdalsdk56@gmail.com').trim();
  const allow = raw
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  return allow.includes(email.trim().toLowerCase());
}

/** DB allowlist 기준 관리자 여부 (JWT email). */
export async function fetchIsAdmin(): Promise<boolean> {
  if (!supabase) return false;
  const { data, error } = await supabase.rpc('is_admin');
  if (error) {
    // 002 미적용 등: 이메일 폴백은 호출측에서
    return false;
  }
  return data === true;
}

export type AdminProfile = {
  id: string;
  email: string | null;
  full_name: string | null;
  org: string | null;
  job_title: string | null;
  profile_complete: boolean | null;
  created_at: string | null;
  last_seen_at: string | null;
};

export async function adminFetchProfiles(): Promise<AdminProfile[]> {
  if (!supabase) throw new Error('Supabase 미설정');
  const { data, error } = await supabase
    .from('profiles')
    .select(
      'id, email, full_name, org, job_title, profile_complete, created_at, last_seen_at',
    )
    .order('created_at', { ascending: false })
    .limit(1000);
  if (error) throw error;
  return (data ?? []) as AdminProfile[];
}

export async function adminFetchSearchLogs(userId?: string | null) {
  if (!supabase) throw new Error('Supabase 미설정');
  let q = supabase
    .from('search_logs')
    .select(
      `
      id,
      user_id,
      query,
      filters,
      triggered_by,
      result_count,
      response_time_ms,
      semantic_weight,
      keyword_weight,
      recommend_enabled,
      created_at,
      profiles ( email, full_name, org, job_title )
    `,
    )
    .order('created_at', { ascending: false })
    .limit(500);
  if (userId) q = q.eq('user_id', userId);
  const { data, error } = await q;
  if (error) throw error;
  return data ?? [];
}

export async function adminFetchLikes(userId?: string | null) {
  if (!supabase) throw new Error('Supabase 미설정');
  let q = supabase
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
      profiles ( email, full_name, org, job_title ),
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
  if (userId) q = q.eq('user_id', userId);
  const { data, error } = await q;
  if (error) throw error;
  return data ?? [];
}

export async function adminFetchUserStats() {
  if (!supabase) throw new Error('Supabase 미설정');
  const { data, error } = await supabase
    .from('v_user_search_stats')
    .select('*')
    .order('search_count_submit', { ascending: false })
    .limit(1000);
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

export function profileEmbed(
  row: Record<string, unknown>,
): { email?: string; full_name?: string; org?: string; job_title?: string } | null {
  const p = row.profiles as
    | { email?: string; full_name?: string; org?: string; job_title?: string }
    | { email?: string; full_name?: string; org?: string; job_title?: string }[]
    | null
    | undefined;
  if (!p) return null;
  return Array.isArray(p) ? p[0] ?? null : p;
}

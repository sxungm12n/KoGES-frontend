import { createClient, type SupabaseClient } from '@supabase/supabase-js';

function normalizeSupabaseUrl(raw: string): string {
  let u = raw.trim().replace(/\/$/, '');
  // 사용자가 REST 엔드포인트를 그대로 넣었을 때 교정
  u = u.replace(/\/rest\/v1$/i, '');
  u = u.replace(/\/auth\/v1$/i, '');
  return u;
}

const url = normalizeSupabaseUrl(import.meta.env.VITE_SUPABASE_URL ?? '');
const anon = (import.meta.env.VITE_SUPABASE_ANON_KEY ?? '').trim();

export const isSupabaseConfigured = Boolean(url && anon && anon.length > 20);

if (import.meta.env.DEV) {
  if (!url || !anon) {
    console.warn(
      '[supabase] VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY 가 없습니다. URL은 https://xxxx.supabase.co 까지만 ( /rest/v1 제외 ).',
    );
  }
}

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(url, anon, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null;

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import {
  fetchLikedVarKeys,
  fetchProfile,
  updateProfile,
  type ProfileRow,
} from '../api/evalLog';
import { fetchIsAdmin, isAdminEmail } from '../api/adminData';

interface AuthContextValue {
  configured: boolean;
  loading: boolean;
  session: Session | null;
  user: User | null;
  profile: ProfileRow | null;
  /** null = 아직 확인 전, true/false = DB·이메일 기준 */
  isAdmin: boolean | null;
  likedKeys: Set<string>;
  refreshProfile: () => Promise<void>;
  refreshLikes: () => Promise<void>;
  setLikedKey: (displayKey: string, liked: boolean) => void;
  signInWithGoogle: () => Promise<void>;
  signOut: () => Promise<void>;
  saveProfile: (org: string, jobTitle: string) => Promise<string | null>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [loading, setLoading] = useState(true);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<ProfileRow | null>(null);
  const [likedKeys, setLikedKeys] = useState<Set<string>>(new Set());
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);

  const user = session?.user ?? null;

  const refreshProfile = useCallback(async () => {
    if (!user) {
      setProfile(null);
      return;
    }
    const p = await fetchProfile(user.id);
    setProfile(p);
  }, [user]);

  const refreshLikes = useCallback(async () => {
    if (!user) {
      setLikedKeys(new Set());
      return;
    }
    setLikedKeys(await fetchLikedVarKeys(user.id));
  }, [user]);

  useEffect(() => {
    if (!supabase) {
      setLoading(false);
      return;
    }

    let mounted = true;
    void supabase.auth.getSession().then(({ data }) => {
      if (!mounted) return;
      setSession(data.session);
      setLoading(false);
    });

    const { data: sub } = supabase.auth.onAuthStateChange((_event, next) => {
      setSession(next);
      setLoading(false);
    });

    return () => {
      mounted = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!user) {
      setProfile(null);
      setLikedKeys(new Set());
      return;
    }
    let cancelled = false;
    void (async () => {
      // Auth trigger가 profiles 행을 만들 때까지 짧게 재시도
      for (let i = 0; i < 5; i++) {
        const p = await fetchProfile(user.id);
        if (cancelled) return;
        if (p) {
          setProfile(p);
          setLikedKeys(await fetchLikedVarKeys(user.id));
          return;
        }
        await new Promise((r) => setTimeout(r, 400));
      }
      setProfile(null);
    })();
    return () => {
      cancelled = true;
    };
  }, [user]);

  const signInWithGoogle = useCallback(async () => {
    if (!supabase) throw new Error('Supabase 미설정');
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: window.location.origin,
        queryParams: { prompt: 'select_account' },
      },
    });
    if (error) throw error;
  }, []);

  useEffect(() => {
    if (!user) {
      if (!loading) setIsAdmin(false);
      return;
    }
    let cancelled = false;
    setIsAdmin(null);
    void (async () => {
      const dbAdmin = await fetchIsAdmin();
      if (cancelled) return;
      setIsAdmin(dbAdmin || isAdminEmail(user.email));
    })();
    return () => {
      cancelled = true;
    };
  }, [user, loading]);

  const signOut = useCallback(async () => {
    if (!supabase) return;
    await supabase.auth.signOut();
    setProfile(null);
    setLikedKeys(new Set());
    setIsAdmin(false);
  }, []);

  const saveProfile = useCallback(
    async (org: string, jobTitle: string) => {
      if (!user) return '로그인이 필요합니다.';
      const res = await updateProfile(user.id, {
        org,
        job_title: jobTitle,
        full_name: user.user_metadata?.full_name ?? user.user_metadata?.name,
      });
      if (!res.ok) return res.message;
      await refreshProfile();
      return null;
    },
    [user, refreshProfile],
  );

  const setLikedKey = useCallback((displayKey: string, liked: boolean) => {
    setLikedKeys((prev) => {
      const next = new Set(prev);
      if (liked) next.add(displayKey);
      else next.delete(displayKey);
      return next;
    });
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      configured: isSupabaseConfigured,
      loading,
      session,
      user,
      profile,
      isAdmin,
      likedKeys,
      refreshProfile,
      refreshLikes,
      setLikedKey,
      signInWithGoogle,
      signOut,
      saveProfile,
    }),
    [
      loading,
      session,
      user,
      profile,
      isAdmin,
      likedKeys,
      refreshProfile,
      refreshLikes,
      setLikedKey,
      signInWithGoogle,
      signOut,
      saveProfile,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}

import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { LoginPanel } from './AuthPanels';
import { isAdminEmail } from '../api/adminData';
import {
  adminFetchLikes,
  adminFetchLikedVariables,
  adminFetchPopularQueries,
  adminFetchProfiles,
  adminFetchSearchLogs,
  adminFetchUserStats,
} from '../api/adminData';

type Tab = 'users' | 'searches' | 'likes' | 'stats';

function fmtTime(v: string | null | undefined) {
  if (!v) return '—';
  try {
    return new Date(v).toLocaleString('ko-KR');
  } catch {
    return v;
  }
}

function JsonCell({ value }: { value: unknown }) {
  if (value == null) return <span>—</span>;
  const s = typeof value === 'string' ? value : JSON.stringify(value);
  return <code className="admin-json">{s}</code>;
}

export function AdminPage() {
  const { loading, user, configured } = useAuth();
  const [tab, setTab] = useState<Tab>('stats');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [profiles, setProfiles] = useState<Record<string, unknown>[]>([]);
  const [logs, setLogs] = useState<Record<string, unknown>[]>([]);
  const [likes, setLikes] = useState<Record<string, unknown>[]>([]);
  const [userStats, setUserStats] = useState<Record<string, unknown>[]>([]);
  const [popular, setPopular] = useState<Record<string, unknown>[]>([]);
  const [likedVars, setLikedVars] = useState<Record<string, unknown>[]>([]);

  const allowed = Boolean(user?.email && isAdminEmail(user.email));

  const reload = useCallback(async () => {
    if (!allowed) return;
    setBusy(true);
    setError('');
    try {
      const [p, s, l, us, pq, lv] = await Promise.all([
        adminFetchProfiles(),
        adminFetchSearchLogs(),
        adminFetchLikes(),
        adminFetchUserStats(),
        adminFetchPopularQueries(),
        adminFetchLikedVariables(),
      ]);
      setProfiles(p as Record<string, unknown>[]);
      setLogs(s as Record<string, unknown>[]);
      setLikes(l as Record<string, unknown>[]);
      setUserStats(us as Record<string, unknown>[]);
      setPopular(pq as Record<string, unknown>[]);
      setLikedVars(lv as Record<string, unknown>[]);
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : '조회 실패 (002_admin_read.sql 적용·관리자 이메일 확인)',
      );
    } finally {
      setBusy(false);
    }
  }, [allowed]);

  useEffect(() => {
    void reload();
  }, [reload]);

  if (loading) {
    return (
      <div className="auth-panel">
        <p>로그인 상태 확인 중…</p>
      </div>
    );
  }

  if (!configured || !user) {
    return <LoginPanel />;
  }

  if (!allowed) {
    return (
      <div className="auth-panel">
        <h2>접근 권한 없음</h2>
        <p>관리자 전용 페이지입니다.</p>
      </div>
    );
  }

  return (
    <div className="admin-page">
      <div className="admin-header">
        <div>
          <h1>평가 데이터</h1>
          <p className="admin-sub">
            {user.email} · 본인 계정만 서버(RLS)에서도 전체 조회 가능
          </p>
        </div>
        <button type="button" className="auth-secondary-btn" disabled={busy} onClick={() => void reload()}>
          {busy ? '불러오는 중…' : '새로고침'}
        </button>
      </div>

      {error && <p className="auth-error">{error}</p>}

      <div className="admin-tabs">
        {(
          [
            ['stats', '요약'],
            ['users', '사용자'],
            ['searches', '검색 로그'],
            ['likes', '좋아요'],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            className={`admin-tab${tab === id ? ' active' : ''}`}
            onClick={() => setTab(id)}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'stats' && (
        <div className="admin-panels">
          <section className="admin-card">
            <h2>유저별 검색 통계</h2>
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>이메일</th>
                    <th>이름</th>
                    <th>소속</th>
                    <th>직책</th>
                    <th>검색(submit)</th>
                    <th>좋아요</th>
                    <th>마지막 검색</th>
                  </tr>
                </thead>
                <tbody>
                  {userStats.map((r) => (
                    <tr key={String(r.user_id)}>
                      <td>{String(r.email ?? '')}</td>
                      <td>{String(r.full_name ?? '')}</td>
                      <td>{String(r.org ?? '')}</td>
                      <td>{String(r.job_title ?? '')}</td>
                      <td>{String(r.search_count_submit ?? 0)}</td>
                      <td>{String(r.like_count ?? 0)}</td>
                      <td>{fmtTime(r.last_search_at as string)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="admin-card">
            <h2>인기 검색어</h2>
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>질의</th>
                    <th>횟수</th>
                    <th>유저 수</th>
                    <th>최근</th>
                  </tr>
                </thead>
                <tbody>
                  {popular.map((r, i) => (
                    <tr key={`${r.query}-${i}`}>
                      <td>{String(r.query ?? '')}</td>
                      <td>{String(r.searches ?? 0)}</td>
                      <td>{String(r.unique_users ?? 0)}</td>
                      <td>{fmtTime(r.last_searched_at as string)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="admin-card">
            <h2>좋아요 많은 변수</h2>
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>변수</th>
                    <th>테이블</th>
                    <th>Label</th>
                    <th>좋아요</th>
                  </tr>
                </thead>
                <tbody>
                  {likedVars.map((r) => (
                    <tr key={String(r.var_key)}>
                      <td>{String(r.integrated_var_name ?? '')}</td>
                      <td>{String(r.tablename ?? '')}</td>
                      <td>{String(r.label ?? '')}</td>
                      <td>{String(r.like_count ?? 0)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {tab === 'users' && (
        <section className="admin-card">
          <h2>사용자 ({profiles.length})</h2>
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>이메일</th>
                  <th>이름</th>
                  <th>소속</th>
                  <th>직책</th>
                  <th>완료</th>
                  <th>가입</th>
                </tr>
              </thead>
              <tbody>
                {profiles.map((r) => (
                  <tr key={String(r.id)}>
                    <td>{String(r.email ?? '')}</td>
                    <td>{String(r.full_name ?? '')}</td>
                    <td>{String(r.org ?? '')}</td>
                    <td>{String(r.job_title ?? '')}</td>
                    <td>{r.profile_complete ? 'Y' : 'N'}</td>
                    <td>{fmtTime(r.created_at as string)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {tab === 'searches' && (
        <section className="admin-card">
          <h2>검색 로그 ({logs.length})</h2>
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>시간</th>
                  <th>질의</th>
                  <th>trigger</th>
                  <th>필터</th>
                  <th>결과수</th>
                  <th>ms</th>
                  <th>user</th>
                </tr>
              </thead>
              <tbody>
                {logs.map((r) => (
                  <tr key={String(r.id)}>
                    <td>{fmtTime(r.created_at as string)}</td>
                    <td>{String(r.query ?? '')}</td>
                    <td>{String(r.triggered_by ?? '')}</td>
                    <td>
                      <JsonCell value={r.filters} />
                    </td>
                    <td>{String(r.result_count ?? '')}</td>
                    <td>{String(r.response_time_ms ?? '')}</td>
                    <td className="admin-mono">{String(r.user_id ?? '').slice(0, 8)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {tab === 'likes' && (
        <section className="admin-card">
          <h2>좋아요 ({likes.length})</h2>
          <p className="admin-sub" style={{ marginBottom: 12 }}>
            좋아요를 누른 시점의 검색어·필터를 함께 봅니다. (검색 로그와 연결된 경우)
          </p>
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>시간</th>
                  <th>검색어</th>
                  <th>필터</th>
                  <th>변수</th>
                  <th>테이블</th>
                  <th>Label</th>
                  <th>user</th>
                </tr>
              </thead>
              <tbody>
                {likes.map((r) => {
                  const log = r.search_logs as
                    | { query?: string; filters?: unknown; triggered_by?: string }
                    | { query?: string; filters?: unknown; triggered_by?: string }[]
                    | null
                    | undefined;
                  const row = Array.isArray(log) ? log[0] : log;
                  return (
                    <tr key={String(r.id)}>
                      <td>{fmtTime(r.created_at as string)}</td>
                      <td>{row?.query ? String(row.query) : '—'}</td>
                      <td>
                        <JsonCell value={row?.filters ?? null} />
                      </td>
                      <td>{String(r.integrated_var_name ?? '')}</td>
                      <td>{String(r.tablename ?? '')}</td>
                      <td>{String(r.label ?? '')}</td>
                      <td className="admin-mono">{String(r.user_id ?? '').slice(0, 8)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}

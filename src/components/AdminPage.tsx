import { useCallback, useEffect, useMemo, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { LoginPanel } from './AuthPanels';
import {
  adminFetchLikes,
  adminFetchLikedVariables,
  adminFetchPopularQueries,
  adminFetchProfiles,
  adminFetchSearchLogs,
  adminFetchUserStats,
  isAdminEmail,
  profileEmbed,
  type AdminProfile,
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

function userLabel(p: AdminProfile | null | undefined) {
  if (!p) return '—';
  return p.email || p.full_name || p.id.slice(0, 8);
}

export function AdminPage() {
  const { loading, user, configured, isAdmin } = useAuth();
  const [tab, setTab] = useState<Tab>('users');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [profiles, setProfiles] = useState<AdminProfile[]>([]);
  const [logs, setLogs] = useState<Record<string, unknown>[]>([]);
  const [likes, setLikes] = useState<Record<string, unknown>[]>([]);
  const [userStats, setUserStats] = useState<Record<string, unknown>[]>([]);
  const [popular, setPopular] = useState<Record<string, unknown>[]>([]);
  const [likedVars, setLikedVars] = useState<Record<string, unknown>[]>([]);
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);

  const allowed =
    isAdmin === true || Boolean(user?.email && isAdminEmail(user.email));

  const selectedProfile = useMemo(
    () => profiles.find((p) => p.id === selectedUserId) ?? null,
    [profiles, selectedUserId],
  );

  const reload = useCallback(async () => {
    if (!allowed) return;
    setBusy(true);
    setError('');
    try {
      const [p, s, l, us, pq, lv] = await Promise.all([
        adminFetchProfiles(),
        adminFetchSearchLogs(selectedUserId),
        adminFetchLikes(selectedUserId),
        adminFetchUserStats(),
        adminFetchPopularQueries(),
        adminFetchLikedVariables(),
      ]);
      setProfiles(p);
      setLogs(s as Record<string, unknown>[]);
      setLikes(l as Record<string, unknown>[]);
      setUserStats(us as Record<string, unknown>[]);
      setPopular(pq as Record<string, unknown>[]);
      setLikedVars(lv as Record<string, unknown>[]);
      if (!selectedUserId && p.length > 0) {
        // keep null = 전체; do not auto-select
      }
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : '조회 실패 (Supabase에 002·003 마이그레이션 적용·관리자 이메일 확인)',
      );
    } finally {
      setBusy(false);
    }
  }, [allowed, selectedUserId]);

  useEffect(() => {
    void reload();
  }, [reload]);

  if (loading || isAdmin === null) {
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
        <p>관리자 전용 페이지입니다. 일반 사용자는 평가 DB를 조회할 수 없습니다.</p>
      </div>
    );
  }

  return (
    <div className="admin-page">
      <div className="admin-header">
        <div>
          <h1>평가 데이터 (관리자)</h1>
          <p className="admin-sub">
            {user.email} · 전체 사용자 / 검색 로그 / 좋아요 · RLS로 관리자만 전체 조회
          </p>
        </div>
        <button
          type="button"
          className="auth-secondary-btn"
          disabled={busy}
          onClick={() => void reload()}
        >
          {busy ? '불러오는 중…' : '새로고침'}
        </button>
      </div>

      {error && <p className="auth-error">{error}</p>}

      <div className="admin-filter-bar">
        <label className="admin-filter-label">
          사용자 필터
          <select
            value={selectedUserId ?? ''}
            onChange={(e) => setSelectedUserId(e.target.value || null)}
          >
            <option value="">전체 사용자</option>
            {profiles.map((p) => (
              <option key={p.id} value={p.id}>
                {userLabel(p)}
                {p.org ? ` · ${p.org}` : ''}
              </option>
            ))}
          </select>
        </label>
        {selectedProfile && (
          <p className="admin-sub">
            선택: <strong>{userLabel(selectedProfile)}</strong>
            {selectedProfile.org ? ` · ${selectedProfile.org}` : ''}
            {selectedProfile.job_title ? ` · ${selectedProfile.job_title}` : ''}
            {' · '}
            <button
              type="button"
              className="admin-link-btn"
              onClick={() => setSelectedUserId(null)}
            >
              필터 해제
            </button>
          </p>
        )}
      </div>

      <div className="admin-tabs">
        {(
          [
            ['users', '전체 사용자'],
            ['searches', '검색 로그'],
            ['likes', '좋아요'],
            ['stats', '요약'],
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

      {tab === 'users' && (
        <div className="admin-user-layout">
          <section className="admin-card">
            <h2>사용자 ({profiles.length})</h2>
            <p className="admin-sub" style={{ marginBottom: 12 }}>
              행을 클릭하면 해당 사용자의 검색·좋아요만 봅니다.
            </p>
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
                    <tr
                      key={r.id}
                      className={`admin-row-click${selectedUserId === r.id ? ' selected' : ''}`}
                      onClick={() => {
                        setSelectedUserId(r.id);
                        setTab('searches');
                      }}
                    >
                      <td>{r.email ?? ''}</td>
                      <td>{r.full_name ?? ''}</td>
                      <td>{r.org ?? ''}</td>
                      <td>{r.job_title ?? ''}</td>
                      <td>{r.profile_complete ? 'Y' : 'N'}</td>
                      <td>{fmtTime(r.created_at)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {tab === 'searches' && (
        <section className="admin-card">
          <h2>
            검색 로그 ({logs.length})
            {selectedProfile ? ` · ${userLabel(selectedProfile)}` : ''}
          </h2>
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>시간</th>
                  <th>사용자</th>
                  <th>질의</th>
                  <th>trigger</th>
                  <th>필터</th>
                  <th>결과수</th>
                  <th>ms</th>
                </tr>
              </thead>
              <tbody>
                {logs.map((r) => {
                  const emb = profileEmbed(r);
                  return (
                    <tr key={String(r.id)}>
                      <td>{fmtTime(r.created_at as string)}</td>
                      <td>
                        <button
                          type="button"
                          className="admin-link-btn"
                          onClick={() => setSelectedUserId(String(r.user_id))}
                        >
                          {emb?.email || String(r.user_id ?? '').slice(0, 8)}
                        </button>
                      </td>
                      <td>{String(r.query ?? '')}</td>
                      <td>{String(r.triggered_by ?? '')}</td>
                      <td>
                        <JsonCell value={r.filters} />
                      </td>
                      <td>{String(r.result_count ?? '')}</td>
                      <td>{String(r.response_time_ms ?? '')}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {tab === 'likes' && (
        <section className="admin-card">
          <h2>
            좋아요 ({likes.length})
            {selectedProfile ? ` · ${userLabel(selectedProfile)}` : ''}
          </h2>
          <p className="admin-sub" style={{ marginBottom: 12 }}>
            좋아요 시점의 검색어·필터(연결된 검색 로그가 있는 경우)
          </p>
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>시간</th>
                  <th>사용자</th>
                  <th>검색어</th>
                  <th>필터</th>
                  <th>변수</th>
                  <th>테이블</th>
                  <th>Label</th>
                </tr>
              </thead>
              <tbody>
                {likes.map((r) => {
                  const emb = profileEmbed(r);
                  const log = r.search_logs as
                    | { query?: string; filters?: unknown }
                    | { query?: string; filters?: unknown }[]
                    | null
                    | undefined;
                  const row = Array.isArray(log) ? log[0] : log;
                  return (
                    <tr key={String(r.id)}>
                      <td>{fmtTime(r.created_at as string)}</td>
                      <td>
                        <button
                          type="button"
                          className="admin-link-btn"
                          onClick={() => setSelectedUserId(String(r.user_id))}
                        >
                          {emb?.email || String(r.user_id ?? '').slice(0, 8)}
                        </button>
                      </td>
                      <td>{row?.query ? String(row.query) : '—'}</td>
                      <td>
                        <JsonCell value={row?.filters ?? null} />
                      </td>
                      <td>{String(r.integrated_var_name ?? '')}</td>
                      <td>{String(r.tablename ?? '')}</td>
                      <td>{String(r.label ?? '')}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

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
                    <tr
                      key={String(r.user_id)}
                      className="admin-row-click"
                      onClick={() => {
                        setSelectedUserId(String(r.user_id));
                        setTab('searches');
                      }}
                    >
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
    </div>
  );
}

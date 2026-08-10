import { useState, type FormEvent } from 'react';
import { useAuth } from '../context/AuthContext';

export function LoginPanel() {
  const { configured, signInWithGoogle } = useAuth();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const onLogin = async () => {
    setError('');
    setBusy(true);
    try {
      await signInWithGoogle();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      setBusy(false);
    }
  };

  if (!configured) {
    return (
      <div className="auth-panel">
        <h2>평가 로그인 설정 필요</h2>
        <p>
          <code>VITE_SUPABASE_URL</code>은{' '}
          <code>https://xxxx.supabase.co</code> 까지만 (끝에 <code>/rest/v1</code> 금지),
          <br />
          <code>VITE_SUPABASE_ANON_KEY</code>는 anon public 키입니다. 넣은 뒤 Redeploy 하세요.
        </p>
      </div>
    );
  }

  return (
    <div className="auth-panel">
      <h2>평가용 로그인</h2>
      <p>Google 계정으로 로그인한 뒤 소속·직책을 입력하면 검색을 사용할 수 있습니다.</p>
      <p className="auth-panel-note">검색어·필터·좋아요는 서비스 개선 평가에만 사용됩니다.</p>
      <button type="button" className="auth-google-btn" disabled={busy} onClick={() => void onLogin()}>
        {busy ? '이동 중…' : 'Google로 계속하기'}
      </button>
      {error && <p className="auth-error">{error}</p>}
    </div>
  );
}

export function ProfileOnboarding() {
  const { profile, saveProfile, signOut } = useAuth();
  const [org, setOrg] = useState(profile?.org ?? '');
  const [jobTitle, setJobTitle] = useState(profile?.job_title ?? '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!org.trim() || !jobTitle.trim()) {
      setError('소속과 직책을 모두 입력해주세요.');
      return;
    }
    setBusy(true);
    setError('');
    const msg = await saveProfile(org, jobTitle);
    setBusy(false);
    if (msg) setError(msg);
  };

  return (
    <div className="auth-overlay" role="dialog" aria-modal="true">
      <form className="auth-card" onSubmit={(e) => void submit(e)}>
        <h2>프로필 입력</h2>
        <p>평가 참여자 정보입니다. Google 이메일·이름과 함께 저장됩니다.</p>
        <label className="auth-field">
          <span>소속</span>
          <input
            value={org}
            onChange={(e) => setOrg(e.target.value)}
            placeholder="예: OO대학교 / 국립보건연구원"
            maxLength={200}
            required
          />
        </label>
        <label className="auth-field">
          <span>직책</span>
          <input
            value={jobTitle}
            onChange={(e) => setJobTitle(e.target.value)}
            placeholder="예: 연구원 / 대학원생"
            maxLength={120}
            required
          />
        </label>
        {error && <p className="auth-error">{error}</p>}
        <div className="auth-card-actions">
          <button type="button" className="auth-secondary-btn" onClick={() => void signOut()}>
            로그아웃
          </button>
          <button type="submit" className="auth-primary-btn" disabled={busy}>
            {busy ? '저장 중…' : '시작하기'}
          </button>
        </div>
      </form>
    </div>
  );
}

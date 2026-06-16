import { useSearch } from '../context/SearchContext';

const FEATURES = [
  {
    icon: '🔀',
    title: '하이브리드 검색',
    desc: 'BM25 키워드 + bge-m3 시맨틱을 가중합으로 결합해 정확도와 의미 검색을 동시에 지원합니다.',
  },
  {
    icon: '🎯',
    title: '정확한 매칭',
    desc: '변수명·테이블명·FU 차수·코호트(지역사회·농촌·도시) 필터로 원하는 코드북 항목을 빠르게 찾습니다.',
  },
  {
    icon: '✨',
    title: 'GPT 추천 (선택)',
    desc: '검색이 어려운 질의(초성 등)에 한해 GPT가 대체 검색어를 제안합니다. 토글로 ON/OFF 가능합니다.',
  },
];

export function HomePage() {
  const { setPage } = useSearch();

  return (
    <div className="home-section">
      <div className="home-hero">
        <div className="home-content">
          <div className="home-badge">
            <span>국가 단위 코호트 · KoGES</span>
          </div>
          <h1>KoGESmart 검색 시스템</h1>
          <p className="home-subtitle">한국인 유전체 역학조사 사업 데이터 코드북 검색</p>
          <p className="home-description">
            KoGES(Korean Genome and Epidemiology Study)는 한국인 만성질환 위험요인 규명을 위한
            대표 코호트 사업입니다. 본 시스템은 6,000여 개 의료 변수 코드북을 하이브리드 검색으로
            탐색할 수 있도록 지원합니다.
          </p>
          <div className="home-actions">
            <a
              href="#search"
              className="home-btn primary"
              onClick={(e) => {
                e.preventDefault();
                setPage('search');
              }}
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                <path
                  d="M21 21L15 15M17 10C17 13.866 13.866 17 10 17C6.13401 17 3 13.866 3 10C3 6.13401 6.13401 3 10 3C13.866 3 17 6.13401 17 10Z"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              코드북 검색 시작
            </a>
            <a
              href="#about"
              className="home-btn"
              style={{
                background: 'white',
                border: '1px solid var(--border)',
                color: 'var(--text-secondary)',
              }}
              onClick={(e) => {
                e.preventDefault();
                setPage('about');
              }}
            >
              시스템 소개
            </a>
          </div>
        </div>
      </div>

      <div className="home-stats">
        <div className="stat-card">
          <strong>6,393</strong>
          <span>코딩북 변수 문서</span>
        </div>
        <div className="stat-card">
          <strong>3</strong>
          <span>코호트 (AS · NC · CT)</span>
        </div>
        <div className="stat-card">
          <strong>Hybrid</strong>
          <span>키워드 + 시맨틱 융합</span>
        </div>
      </div>

      <div className="home-features">
        {FEATURES.map((f) => (
          <div key={f.title} className="feature-item">
            <div className="feature-icon">{f.icon}</div>
            <div className="feature-text">
              <strong>{f.title}</strong>
              <span>{f.desc}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

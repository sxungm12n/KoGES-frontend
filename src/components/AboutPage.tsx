import { useSearch } from '../context/SearchContext';

export function AboutPage() {
  const { setPage } = useSearch();

  return (
    <div className="about-section">
      <div className="about-hero">
        <h1>시스템 소개</h1>
        <p>
          KoGESmart는 KoGES 코호트 데이터 코드북을 대상으로 한 의미 기반 검색 서비스입니다.
          연구자가 변수명·설명·동의어 등 다양한 형태로 질의해도 관련 항목을 찾을 수 있도록
          설계되었습니다.
        </p>
      </div>

      <div className="about-grid">
        <div className="about-card">
          <h3>검색 파이프라인</h3>
          <ul>
            <li>질의 전처리 (정규화·초성 인덱스)</li>
            <li>BM25 키워드 + bge-m3 시맨틱 하이브리드 recall</li>
            <li>가중합(Weighted) 또는 RRF 융합</li>
            <li>BGE Cross-Encoder 리랭킹 (기본 ON, 초성 복원 질의는 자동 스킵)</li>
            <li>선택적 GPT 질의 확장 (폴백)</li>
          </ul>
        </div>
        <div className="about-card">
          <h3>필터 &amp; 정렬</h3>
          <ul>
            <li>지역: 지역사회(안성/안산), 농촌, 도시</li>
            <li>FU 차수: 기반조사 ~ 9차</li>
            <li>테이블명 다중 선택</li>
            <li>하이브리드 점수 기준 정렬</li>
          </ul>
        </div>
        <div className="about-card">
          <h3>평가 성능 (내부 벤치마크)</h3>
          <p>
            Ctrl+F 대비 typo·동의어·자연어에서 Recall@10이 크게 향상됩니다.
            초성 복원(+0.62)과 Cross-Encoder 리랭크(자연어·동의어↑, 초성↓→자동 스킵)를
            분리 평가했습니다.
          </p>
        </div>
        <div className="about-card">
          <h3>시작하기</h3>
          <p>
            상단 메뉴에서 <strong>데이터 코드북 검색</strong>으로 이동하거나 아래 버튼을
            눌러 바로 검색을 시작하세요.
          </p>
          <a
            href="#search"
            className="home-btn primary"
            style={{ marginTop: 16, display: 'inline-flex' }}
            onClick={(e) => {
              e.preventDefault();
              setPage('search');
            }}
          >
            검색 페이지로 이동
          </a>
        </div>
      </div>
    </div>
  );
}

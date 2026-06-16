import { useSearch } from '../context/SearchContext';

export function Footer() {
  const { setPage } = useSearch();

  return (
    <footer className="footer">
      <div className="footer-container">
        <div className="footer-content">
          <div className="footer-section">
            <h3>KoGESmart</h3>
            <p>한국인 유전체 역학조사 사업(KoGES) 코드북 하이브리드 검색 시스템</p>
          </div>
          <div className="footer-section">
            <h4>서비스</h4>
            <ul>
              <li>
                <a
                  href="#search"
                  onClick={(e) => {
                    e.preventDefault();
                    setPage('search');
                  }}
                >
                  코드북 검색
                </a>
              </li>
              <li>
                <a
                  href="#about"
                  onClick={(e) => {
                    e.preventDefault();
                    setPage('about');
                  }}
                >
                  시스템 소개
                </a>
              </li>
            </ul>
          </div>
          <div className="footer-section">
            <h4>문의</h4>
            <ul>
              <li>
                <a href="mailto:tjdalsdk56@gmail.com">tjdalsdk56@gmail.com</a>
              </li>
            </ul>
          </div>
        </div>
        <div className="footer-bottom">
          <p>&copy; 2025 KoGESmart. All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
}

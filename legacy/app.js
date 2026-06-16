/**
 * KoGES 코딩북 검색 프론트엔드.
 * - /api/search 호출 (하이브리드·파이프라인 검색)
 * - 필터(FU·지역·tablename)·limit·가중치 UI
 * - GPT 추천 검색어 클릭 시 q+queries 다중 검색
 * Nginx(1031)가 /api 를 백엔드(5000)로 프록시한다.
 */
const API_BASE_URL = '';

const searchInput = document.getElementById('searchInput');
const searchBtn = document.getElementById('searchBtn');
const limitTrigger = document.getElementById('limitTrigger');
const limitDropdown = document.getElementById('limitDropdown');
const limitValue = document.getElementById('limitValue');
let currentLimit = '30';
const loading = document.getElementById('loading');
const error = document.getElementById('error');
const results = document.getElementById('results');
const resultsTitle = document.getElementById('resultsTitle');
const resultsCount = document.getElementById('resultsCount');
const resultsList = document.getElementById('resultsList');
const clearFiltersBtn = document.getElementById('clearFilters');
const navToggle = document.getElementById('navToggle');
const navMenu = document.getElementById('navMenu');
const weightSlider = document.getElementById('weightSlider');
const weightValue = document.getElementById('weightValue');
const recommendedQueries = document.getElementById('recommendedQueries');
const recommendToggle = document.getElementById('recommendToggle');
const RECOMMEND_STORAGE_KEY = 'koges_recommend_enabled';

function isRecommendEnabled() {
    return recommendToggle ? recommendToggle.checked : true;
}

if (recommendToggle) {
    const saved = localStorage.getItem(RECOMMEND_STORAGE_KEY);
    if (saved !== null) {
        recommendToggle.checked = saved === 'true';
    }
    recommendToggle.addEventListener('change', () => {
        localStorage.setItem(RECOMMEND_STORAGE_KEY, String(recommendToggle.checked));
        if (!recommendToggle.checked && recommendedQueries) {
            recommendedQueries.classList.add('hidden');
        }
    });
}

let allResults = [];
let filteredResults = [];
let activeFilters = {
    area: [],
    fu: [],
    tablename: []
};
const tableNameTrigger = document.getElementById('tableNameTrigger');
const tableNameDropdown = document.getElementById('tableNameDropdown');
const tableNameOptions = document.getElementById('tableNameOptions');
const tableNameSearch = document.getElementById('tableNameSearch');
const tableNameCount = document.getElementById('tableNameCount');
let allTableNames = [];
let filteredTableNames = [];

function hideAll() {
    loading.classList.add('hidden');
    error.classList.add('hidden');
    results.classList.add('hidden');
    if (recommendedQueries) {
        recommendedQueries.classList.add('hidden');
    }
}

function showLoading() {
    hideAll();
    loading.classList.remove('hidden');
}

function showError(message) {
    hideAll();
    const errorMessage = document.getElementById('errorMessage');
    if (errorMessage) {
        errorMessage.textContent = message;
    } else {
        error.textContent = message;
    }
    error.classList.remove('hidden');
}

function showResults(data) {
    hideAll();
    
    console.log('showResults 호출:', {
        hasResults: !!data.results,
        resultsLength: data.results?.length || 0,
        query: data.query
    });
    
    if (!data.results || data.results.length === 0) {
        console.warn('검색 결과가 없음 - 필터 확인 필요');
        showError('검색 결과가 없습니다.');
        return;
    }

    allResults = data.results;
    filteredResults = [...allResults];
    
    // hybrid_score 기준으로 내림차순 정렬 (유사도가 높은 것이 위로)
    if (data.query && data.query.trim()) {
        filteredResults.sort((a, b) => {
            const scoreA = Number(a.hybrid_score) || 0;
            const scoreB = Number(b.hybrid_score) || 0;
            // 점수가 같으면 순서 유지
            if (scoreB === scoreA) {
                return 0;
            }
            return scoreB - scoreA; // 내림차순
        });
    }
    
    // 검색어가 있으면 검색 결과, 없으면 전체 데이터 표시
    if (data.query && data.query.trim()) {
        resultsTitle.textContent = `"${data.query}" 검색 결과`;
    } else {
        resultsTitle.textContent = '전체 데이터';
    }
    
    const responseTime = document.getElementById('responseTime');
    if (responseTime && data.response_time_ms) {
        responseTime.textContent = `${data.response_time_ms}ms`;
    }

    // 추천 검색어 표시 (토글 ON일 때만)
    if (isRecommendEnabled() && data.recommended_queries && data.recommended_queries.length > 0) {
        recommendedQueries.innerHTML = `
            <div class="recommended-queries-label">추천 검색어:</div>
            <div class="recommended-queries-list">
                ${data.recommended_queries.map((query, idx) => `
                    <button class="recommended-query-btn" data-query="${escapeHtml(query)}">
                        ${escapeHtml(query)}
                    </button>
                `).join('')}
            </div>
        `;
        
        // 추천 검색어 버튼 클릭 이벤트 (개별 검색)
        recommendedQueries.querySelectorAll('.recommended-query-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const query = btn.dataset.query;
                searchInput.value = query;
                performSearch(query);
            });
        });
        
        recommendedQueries.classList.remove('hidden');
        
        // 자동으로 원본 + 추천변수 다중 검색 (병합 후 top-k)
        setTimeout(() => {
            performMultiSearchWithoutLoading(data.recommended_queries, data.query);
        }, 500);
    } else {
        recommendedQueries.classList.add('hidden');
    }

    renderFilteredResults();
    results.classList.remove('hidden');
}


function renderFilteredResults() {
    console.log('renderFilteredResults 호출:', {
        allResultsLength: allResults.length,
        filteredResultsLength: filteredResults.length,
        activeFilters: activeFilters
    });
    
    if (filteredResults.length === 0) {
        console.warn('필터링 후 결과가 없음');
        resultsList.innerHTML = '<div class="no-results">검색 결과가 없습니다.</div>';
        resultsCount.textContent = '0개';
        const resultsSubtitle = document.getElementById('resultsSubtitle');
        if (resultsSubtitle) {
            resultsSubtitle.textContent = '';
        }
        return;
    }

    // 통합변수명과 테이블명으로 그룹화
    const groupedResults = {};
    
    filteredResults.forEach(item => {
        const key = `${item.integrated_var_name || ''}_${item.tablename || ''}`;
        if (!groupedResults[key]) {
            groupedResults[key] = {
                integrated_var_name: item.integrated_var_name || '이름 없음',
                tablename: item.tablename || '',
                Label: item.Label || '',
                Variable: item.Variable || '',
                Variable_design: item.Variable_design || '',
                Type: item.Type || '',
                items: [],
                similarity_score: item.similarity_score,
                keyword_score: item.keyword_score,
                hybrid_score: item.hybrid_score || 0
            };
        }
        groupedResults[key].items.push(item);
        // 그룹의 hybrid_score는 그룹 내 최대값으로 유지
        const currentScore = item.hybrid_score || 0;
        if (currentScore > (groupedResults[key].hybrid_score || 0)) {
            groupedResults[key].hybrid_score = currentScore;
        }
    });

    // 그룹화된 결과를 배열로 변환
    const groupedArray = Object.values(groupedResults);
    
    // hybrid_score 기준으로 내림차순 정렬 (유사도가 높은 것이 위로)
    groupedArray.sort((a, b) => {
        const scoreA = Number(a.hybrid_score) || 0;
        const scoreB = Number(b.hybrid_score) || 0;
        // 점수가 같으면 순서 유지 (stable sort를 위해 인덱스 비교)
        if (scoreB === scoreA) {
            return 0;
        }
        return scoreB - scoreA; // 내림차순
    });
    
    resultsCount.textContent = `${groupedArray.length}개 (총 ${filteredResults.length}개 항목)`;
    
    const resultsSubtitle = document.getElementById('resultsSubtitle');
    if (resultsSubtitle) {
        resultsSubtitle.textContent = '';
    }

    resultsList.innerHTML = '';
    
    groupedArray.forEach((group, index) => {
        const resultItem = document.createElement('div');
        resultItem.className = 'result-item';
        resultItem.style.animationDelay = `${index * 0.05}s`;
        
        // 통일된 정보: 통합변수명, 테이블명, 변수설명
        const title = group.integrated_var_name;
        const tableText = group.tablename ? `<div class="meta-info">${escapeHtml(group.tablename)}</div>` : '';
        const labelText = group.Label || '';
        
        // 코호트별/FU별 정보 정리
        // 차수별_정보를 사용하여 코호트별 FU 차수 목록을 저장
        const cohortInfo = {
            'AS': new Set(),  // 지역사회(안성/안산)
            'NC': new Set(),  // 농촌
            'CT': new Set()   // 도시
        };
        
        // 차수 매핑 (차수명 -> FU 번호)
        const 차수_매핑 = {
            '기반': 1,
            '1차': 2,
            '2차': 3,
            '3차': 4,
            '4차': 5,
            '5차': 6,
            '6차': 7,
            '7차': 8,
            '8차': 9,
            '9차': 10
        };
        
        // FU 번호 -> 차수명 역매핑
        const fu_to_차수 = {
            '1': '기반', '2': '1차', '3': '2차', '4': '3차', '5': '4차',
            '6': '5차', '7': '6차', '8': '7차', '9': '8차', '10': '9차'
        };
        
        // 필터 정보 추출
        const fu_filters = activeFilters.fu.length > 0 ? activeFilters.fu : [];
        const area_filters = [];
        if (activeFilters.area.includes('as')) area_filters.push('AS');
        if (activeFilters.area.includes('nc')) area_filters.push('NC');
        if (activeFilters.area.includes('ct')) area_filters.push('CT');
        
        // 각 항목을 순회하며 차수별_정보에서 코호트별 FU 차수 수집 (필터 적용)
        group.items.forEach(item => {
            const 차수별_정보 = item.차수별_정보;
            if (!차수별_정보 || typeof 차수별_정보 !== 'object') {
                // 기존 방식으로 fallback (필터 적용)
                const fu = item.FU || '';
                if (!fu) return;
                
                // FU 필터 확인 (여러 개 중 하나라도 매칭되면 통과)
                if (fu_filters.length > 0 && !fu_filters.includes(fu.toString())) return;
                
                // 지역 필터 확인
                if (area_filters.length > 0) {
                    let area_match = false;
                    if (area_filters.includes('AS') && (item.AS === '1' || item.AS === 1)) area_match = true;
                    if (area_filters.includes('NC') && (item.NC === '1' || item.NC === 1)) area_match = true;
                    if (area_filters.includes('CT') && (item.CT === '1' || item.CT === 1)) area_match = true;
                    if (!area_match) return;
                }
                
                if (item.AS === '1' || item.AS === 1) {
                    cohortInfo['AS'].add(fu);
                }
                if (item.NC === '1' || item.NC === 1) {
                    cohortInfo['NC'].add(fu);
                }
                if (item.CT === '1' || item.CT === 1) {
                    cohortInfo['CT'].add(fu);
                }
                return;
            }
            
            // 차수별_정보 파싱 (필터 적용)
            Object.keys(차수별_정보).forEach(차수명 => {
                const fu = 차수_매핑[차수명];
                if (!fu) return;
                
                // FU 필터 확인 (여러 개 중 하나라도 매칭되면 통과)
                if (fu_filters.length > 0 && !fu_filters.includes(fu.toString())) return;
                
                const 지역_배열 = 차수별_정보[차수명];
                if (!Array.isArray(지역_배열)) return;
                
                지역_배열.forEach(지역_그룹 => {
                    if (!Array.isArray(지역_그룹)) return;
                    
                    지역_그룹.forEach(지역 => {
                        if (지역 && typeof 지역 === 'object') {
                            const 코드 = 지역.코드;
                            
                            // 지역 필터 확인
                            if (area_filters.length > 0 && !area_filters.includes(코드)) return;
                            
                            if (코드 === 'AS') {
                                cohortInfo['AS'].add(fu.toString());
                            } else if (코드 === 'NC') {
                                cohortInfo['NC'].add(fu.toString());
                            } else if (코드 === 'CT') {
                                cohortInfo['CT'].add(fu.toString());
                            }
                        }
                    });
                });
            });
        });
        
        // 코호트별 정보 HTML 생성
        const cohortInfoHtml = [];
        const cohortOrder = [
            { key: 'AS', label: '지역사회(안성/안산)' },
            { key: 'NC', label: '농촌' },
            { key: 'CT', label: '도시' }
        ];
        
        cohortOrder.forEach(cohort => {
            const fuSet = cohortInfo[cohort.key];
            if (fuSet.size > 0) {
                // 필터가 있으면 해당 지역만 표시
                if (area_filters.length > 0 && !area_filters.includes(cohort.key)) {
                    return;
                }
                
                const fuLabels = Array.from(fuSet)
                    .sort((a, b) => parseInt(a) - parseInt(b))
                    .map(fu => getFuLabel(fu))
                    .filter(f => f);
                
                if (fuLabels.length > 0) {
                    cohortInfoHtml.push(`
                        <div class="cohort-info-item">
                            <div class="cohort-area">${escapeHtml(cohort.label)}</div>
                            <div class="cohort-fu-list">${escapeHtml(fuLabels.join(', '))}</div>
                        </div>
                    `);
                }
            }
        });
        
        // 상세 정보 구성
        const details = [];
        
        if (group.tablename) {
            details.push(`<div class="detail-row"><span class="detail-label">테이블명:</span> <span class="detail-value">${escapeHtml(group.tablename)}</span></div>`);
        }
        
        if (group.Variable) {
            details.push(`<div class="detail-row"><span class="detail-label">변수명:</span> <span class="detail-value">${escapeHtml(group.Variable)}</span></div>`);
        }
        
        if (group.Variable_design) {
            details.push(`<div class="detail-row"><span class="detail-label">변수 설계:</span> <span class="detail-value">${escapeHtml(group.Variable_design)}</span></div>`);
        }
        
        if (group.Type) {
            details.push(`<div class="detail-row"><span class="detail-label">타입:</span> <span class="detail-value">${escapeHtml(group.Type)}</span></div>`);
        }
        
        // 유사도 점수 표시 (hybrid_score 우선, 없으면 similarity_score 사용)
        if (group.hybrid_score !== undefined && group.hybrid_score !== null) {
            const similarity = Number(group.hybrid_score).toFixed(4);
            details.push(`<div class="detail-row"><span class="detail-label">유사도 점수:</span> <span class="detail-value">${similarity}</span></div>`);
        } else if (group.similarity_score !== undefined && group.similarity_score !== null) {
            const similarity = (1 - group.similarity_score).toFixed(4);
            details.push(`<div class="detail-row"><span class="detail-label">유사도 점수:</span> <span class="detail-value">${similarity}</span></div>`);
        }
        
        resultItem.innerHTML = `
            <div class="result-item-header">
                <h3>${escapeHtml(title)}</h3>
                ${tableText}
            </div>
            ${labelText ? `<p class="description">${escapeHtml(labelText)}</p>` : ''}
            <div class="cohort-info-section">
                <div class="cohort-info-label">코호트별 / FU 차수 정보</div>
                <div class="cohort-info-list">
                    ${cohortInfoHtml.join('')}
                </div>
            </div>
            <div class="details-container">
                ${details.join('')}
            </div>
        `;
        
        resultItem.addEventListener('click', function(e) {
            if (e.target.tagName !== 'A' && !e.target.closest('a')) {
                this.classList.toggle('expanded');
            }
        });
        
        resultsList.appendChild(resultItem);
    });
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function getFuLabel(fu) {
    if (!fu) return '';
    const fuNum = parseInt(fu);
    const fuMap = {
        1: '기반조사',
        2: '1차',
        3: '2차',
        4: '3차',
        5: '4차',
        6: '5차',
        7: '6차',
        8: '7차',
        9: '8차',
        10: '9차'
    };
    return fuMap[fuNum] || `FU${fuNum}`;
}

function getAreaLabel(item) {
    const areaParts = [];
    
    // AS가 1이면 지역사회 표시
    const asValue = item.AS;
    if (asValue === '1' || asValue === 1 || String(asValue || '').trim() === '1') {
        areaParts.push('지역사회(안성/안산)');
    }

    // NC가 1이면 농촌 표시
    const ncValue = item.NC;
    if (ncValue === '1' || ncValue === 1 || String(ncValue || '').trim() === '1') {
        areaParts.push('농촌');
    }
    
    // CT가 1이면 도시 표시
    const ctValue = item.CT;
    if (ctValue === '1' || ctValue === 1 || String(ctValue || '').trim() === '1') {
        areaParts.push('도시');
    }
    
    return areaParts.length > 0 ? areaParts.join(', ') : '';
}

async function performSearch(query) {
    // 검색어가 없어도 필터만으로 검색 가능
    showLoading();

    try {
        const limit = currentLimit || '30';
        
        // 가중치 값 가져오기
        const keywordWeight = weightSlider.value / 100;
        const semanticWeight = (100 - weightSlider.value) / 100;
        
        // 필터 파라미터 추가
        const params = new URLSearchParams({
            q: query,
            limit: limit,
            keyword_weight: keywordWeight,
            semantic_weight: semanticWeight
        });
        
        // FU 필터 (여러 개 가능)
        activeFilters.fu.forEach(fu => {
            params.append('fu', fu);
        });
        
        // 지역 필터 (여러 개 가능)
        activeFilters.area.forEach(area => {
            params.append('area', area);
        });
        
        // 테이블명 필터 (여러 개 가능)
        activeFilters.tablename.forEach(tablename => {
            params.append('tablename', tablename);
        });

        params.set('recommend', isRecommendEnabled() ? 'true' : 'false');
        
        const response = await fetch(`${API_BASE_URL}/api/semantic-search?${params.toString()}`);
        
        if (!response.ok) {
            if (response.status === 503) {
                throw new Error('서버가 아직 준비 중입니다. 1~2분 후 다시 시도해주세요.');
            }
            if (response.status === 502) {
                throw new Error('백엔드에 연결할 수 없습니다. Docker가 실행 중인지 확인해주세요.');
            }
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        const data = await response.json();
        console.log('검색 응답:', {
            count: data.count,
            resultsLength: data.results?.length || 0,
            query: data.query,
            error: data.error,
            filters: activeFilters
        });
        
        if (data.error) {
            showError(data.error);
        } else {
            showResults(data);
        }
    } catch (err) {
        showError(`검색 중 오류가 발생했습니다: ${err.message}`);
    }
}

function mergeMultiSearchQueries(originalQuery, extraQueries) {
    const merged = [];
    const seen = new Set();
    for (const q of [originalQuery, ...(extraQueries || [])]) {
        const text = String(q || '').trim();
        if (!text || seen.has(text)) continue;
        seen.add(text);
        merged.push(text);
    }
    return merged;
}

async function performMultiSearch(queries, originalQuery = '') {
    const searchQueries = mergeMultiSearchQueries(originalQuery, queries);
    if (!searchQueries.length) {
        showError('검색어를 입력해주세요.');
        return;
    }

    showLoading();

    try {
        const limit = currentLimit || '30';
        
        // 가중치 값 가져오기
        const keywordWeight = weightSlider.value / 100;
        const semanticWeight = (100 - weightSlider.value) / 100;
        
        // 필터 파라미터 추가
        const params = new URLSearchParams({
            limit: limit,
            keyword_weight: keywordWeight,
            semantic_weight: semanticWeight
        });

        if (originalQuery && String(originalQuery).trim()) {
            params.append('q', String(originalQuery).trim());
        }
        
        // 원본 + 추천 질의 (백엔드에서 q와 merge 후 점수 병합)
        searchQueries.forEach(query => {
            params.append('queries', query);
        });
        
        // FU 필터 (여러 개 가능)
        activeFilters.fu.forEach(fu => {
            params.append('fu', fu);
        });
        
        // 지역 필터 (여러 개 가능)
        activeFilters.area.forEach(area => {
            params.append('area', area);
        });
        
        // 테이블명 필터 (여러 개 가능)
        activeFilters.tablename.forEach(tablename => {
            params.append('tablename', tablename);
        });
        
        const response = await fetch(`${API_BASE_URL}/api/semantic-search?${params.toString()}`);
        
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        const data = await response.json();
        
        if (data.error) {
            showError(data.error);
        } else {
            showResults(data);
        }
    } catch (err) {
        showError(`검색 중 오류가 발생했습니다: ${err.message}`);
    }
}

async function performMultiSearchWithoutLoading(queries, originalQuery = '') {
    const searchQueries = mergeMultiSearchQueries(originalQuery, queries);
    if (!searchQueries.length) {
        return;
    }

    // 로딩 인디케이터 추가 (기존 결과는 유지)
    const resultsHeader = document.querySelector('.results-header');
    let loadingIndicator = document.getElementById('gptLoadingIndicator');
    
    if (!loadingIndicator && resultsHeader) {
        loadingIndicator = document.createElement('div');
        loadingIndicator.id = 'gptLoadingIndicator';
        loadingIndicator.className = 'gpt-loading-indicator';
        loadingIndicator.innerHTML = `
            <div class="gpt-loading-content">
                <div class="gpt-spinner"></div>
                <span>추천 검색어로 결과 업데이트 중...</span>
            </div>
        `;
        resultsHeader.insertAdjacentElement('afterend', loadingIndicator);
    }

    try {
        const limit = currentLimit || '30';
        
        // 가중치 값 가져오기
        const keywordWeight = weightSlider.value / 100;
        const semanticWeight = (100 - weightSlider.value) / 100;
        
        // 필터 파라미터 추가
        const params = new URLSearchParams({
            limit: limit,
            keyword_weight: keywordWeight,
            semantic_weight: semanticWeight
        });

        if (originalQuery && String(originalQuery).trim()) {
            params.append('q', String(originalQuery).trim());
        }
        
        searchQueries.forEach(query => {
            params.append('queries', query);
        });
        
        // FU 필터 (여러 개 가능)
        activeFilters.fu.forEach(fu => {
            params.append('fu', fu);
        });
        
        // 지역 필터 (여러 개 가능)
        activeFilters.area.forEach(area => {
            params.append('area', area);
        });
        
        // 테이블명 필터 (여러 개 가능)
        activeFilters.tablename.forEach(tablename => {
            params.append('tablename', tablename);
        });
        
        const response = await fetch(`${API_BASE_URL}/api/semantic-search?${params.toString()}`);
        
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        const data = await response.json();
        
        // 로딩 인디케이터 제거
        if (loadingIndicator) {
            loadingIndicator.remove();
        }
        
        if (data.error) {
            console.error('추천 검색어 검색 오류:', data.error);
        } else {
            // 결과 업데이트 (기존 결과 대체)
            allResults = data.results;
            filteredResults = [...allResults];
            
            // hybrid_score 기준으로 내림차순 정렬 (유사도가 높은 것이 위로)
            if (data.query && data.query.trim()) {
                filteredResults.sort((a, b) => {
                    const scoreA = Number(a.hybrid_score) || 0;
                    const scoreB = Number(b.hybrid_score) || 0;
                    // 점수가 같으면 순서 유지
                    if (scoreB === scoreA) {
                        return 0;
                    }
                    return scoreB - scoreA; // 내림차순
                });
            }
            
            if (data.query && data.query.trim()) {
                resultsTitle.textContent = `"${data.query}" 검색 결과`;
            } else {
                resultsTitle.textContent = '추천 검색어 결과';
            }
            
            const responseTime = document.getElementById('responseTime');
            if (responseTime && data.response_time_ms) {
                responseTime.textContent = `${data.response_time_ms}ms`;
            }
            
            renderFilteredResults();
        }
    } catch (err) {
        console.error('추천 검색어 검색 오류:', err);
        if (loadingIndicator) {
            loadingIndicator.remove();
        }
    }
}

searchBtn.addEventListener('click', () => {
    const query = searchInput.value.trim();
    performSearch(query);
});

searchInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        const query = searchInput.value.trim();
        performSearch(query);
    }
});

// 필터 버튼 이벤트
document.querySelectorAll('.filter-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        const filterType = btn.dataset.filter;
        const filterValue = btn.dataset.value;
        const isActive = btn.dataset.active === 'true';
        
        if (isActive) {
            btn.dataset.active = 'false';
            btn.classList.remove('active');
            activeFilters[filterType] = activeFilters[filterType].filter(v => v !== filterValue);
        } else {
            btn.dataset.active = 'true';
            btn.classList.add('active');
            if (!activeFilters[filterType].includes(filterValue)) {
                activeFilters[filterType].push(filterValue); // 중복 선택 가능
            }
        }
        
        // 검색어가 있으면 다시 검색 (필터 적용)
        const query = searchInput.value.trim();
        if (query) {
            performSearch(query);
        }
    });
});

// 필터 초기화 버튼
clearFiltersBtn.addEventListener('click', () => {
    activeFilters.area = [];
    activeFilters.fu = [];
    activeFilters.tablename = [];
    
    document.querySelectorAll('.filter-btn').forEach(btn => {
        btn.dataset.active = 'false';
        btn.classList.remove('active');
    });
    
    // 테이블명 필터 초기화
    activeFilters.tablename = [];
    updateTableNameDisplay();
    if (tableNameOptions) {
        tableNameOptions.querySelectorAll('input[type="checkbox"]').forEach(checkbox => {
            checkbox.checked = false;
            checkbox.closest('.multiselect-option')?.classList.remove('checked');
        });
    }
    
    // 검색어가 있으면 다시 검색
    const query = searchInput.value.trim();
    if (query) {
        performSearch(query);
    }
});

// 테이블명 선택 업데이트
function updateTableNameDisplay() {
    const count = activeFilters.tablename.length;
    const placeholder = tableNameTrigger?.querySelector('.multiselect-placeholder');
    
    if (count === 0) {
        if (placeholder) {
            placeholder.textContent = '테이블명 선택';
            placeholder.style.display = 'block';
        }
        if (tableNameCount) tableNameCount.style.display = 'none';
    } else {
        if (placeholder) {
            if (count === 1) {
                placeholder.textContent = activeFilters.tablename[0];
            } else {
                placeholder.textContent = `${activeFilters.tablename[0]} 외 ${count - 1}개`;
            }
            placeholder.style.display = 'block';
        }
        if (tableNameCount) {
            tableNameCount.textContent = count;
            tableNameCount.style.display = 'inline-block';
        }
    }
}

// 테이블명 옵션 렌더링
function renderTableNameOptions(tableNames) {
    if (!tableNameOptions) return;
    
    tableNameOptions.innerHTML = '';
    
    tableNames.forEach(tablename => {
        const option = document.createElement('div');
        option.className = 'multiselect-option';
        if (activeFilters.tablename.includes(tablename)) {
            option.classList.add('checked');
        }
        
        const checkbox = document.createElement('input');
        checkbox.type = 'checkbox';
        checkbox.id = `table-${tablename.replace(/[^a-zA-Z0-9]/g, '-')}`;
        checkbox.checked = activeFilters.tablename.includes(tablename);
        checkbox.addEventListener('change', () => {
            if (checkbox.checked) {
                if (!activeFilters.tablename.includes(tablename)) {
                    activeFilters.tablename.push(tablename);
                }
                option.classList.add('checked');
            } else {
                activeFilters.tablename = activeFilters.tablename.filter(t => t !== tablename);
                option.classList.remove('checked');
            }
            updateTableNameDisplay();
            
            // 검색어가 있으면 다시 검색
            const query = searchInput.value.trim();
            if (query) {
                performSearch(query);
            }
        });
        
        const label = document.createElement('label');
        label.htmlFor = checkbox.id;
        label.textContent = tablename;
        
        option.appendChild(checkbox);
        option.appendChild(label);
        tableNameOptions.appendChild(option);
    });
}

// 테이블명 목록 로드
async function loadTableNames() {
    try {
        const response = await fetch(`${API_BASE_URL}/api/tablenames`);
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const data = await response.json();
        if (data.tablenames) {
            allTableNames = data.tablenames;
            filteredTableNames = [...allTableNames];
            renderTableNameOptions(filteredTableNames);
        }
    } catch (err) {
        console.error('테이블명 목록 로드 실패:', err);
    }
}

// 개수 선택 드롭다운 토글
if (limitTrigger && limitDropdown) {
    limitTrigger.addEventListener('click', (e) => {
        e.stopPropagation();
        const isActive = limitTrigger.classList.contains('active');
        
        // 다른 드롭다운 닫기
        if (tableNameTrigger) tableNameTrigger.classList.remove('active');
        if (tableNameDropdown) tableNameDropdown.style.display = 'none';
        
        if (isActive) {
            limitTrigger.classList.remove('active');
            limitDropdown.style.display = 'none';
        } else {
            limitTrigger.classList.add('active');
            limitDropdown.style.display = 'block';
        }
    });
    
    // 개수 선택 옵션 클릭
    limitDropdown.querySelectorAll('.select-option').forEach(option => {
        option.addEventListener('click', (e) => {
            const value = option.dataset.value;
            currentLimit = value;
            
            // 선택된 값 표시
            limitValue.textContent = `${value}개`;
            
            // 모든 옵션에서 active 제거
            limitDropdown.querySelectorAll('.select-option').forEach(opt => {
                opt.classList.remove('active');
                opt.querySelector('.check-icon').style.display = 'none';
            });
            
            // 선택한 옵션 활성화
            option.classList.add('active');
            option.querySelector('.check-icon').style.display = 'block';
            
            // 드롭다운 닫기
            limitTrigger.classList.remove('active');
            limitDropdown.style.display = 'none';
            
            // 검색어가 있으면 자동 재검색
            const query = searchInput.value.trim();
            if (query) {
                performSearch(query);
            }
        });
    });
    
    // 외부 클릭 시 닫기
    document.addEventListener('click', (e) => {
        if (!limitTrigger.contains(e.target) && !limitDropdown.contains(e.target)) {
            limitTrigger.classList.remove('active');
            limitDropdown.style.display = 'none';
        }
    });
}

// 테이블명 드롭다운 토글
if (tableNameTrigger && tableNameDropdown) {
    tableNameTrigger.addEventListener('click', (e) => {
        e.stopPropagation();
        const isActive = tableNameTrigger.classList.contains('active');
        
        // 다른 드롭다운 닫기
        if (limitTrigger) limitTrigger.classList.remove('active');
        if (limitDropdown) limitDropdown.style.display = 'none';
        
        if (isActive) {
            tableNameTrigger.classList.remove('active');
            tableNameDropdown.style.display = 'none';
        } else {
            tableNameTrigger.classList.add('active');
            tableNameDropdown.style.display = 'flex';
            if (tableNameSearch) {
                setTimeout(() => tableNameSearch.focus(), 100);
            }
        }
    });
    
    // 외부 클릭 시 닫기
    document.addEventListener('click', (e) => {
        if (!tableNameTrigger.contains(e.target) && !tableNameDropdown.contains(e.target)) {
            tableNameTrigger.classList.remove('active');
            tableNameDropdown.style.display = 'none';
        }
    });
}

// 테이블명 검색
if (tableNameSearch) {
    tableNameSearch.addEventListener('input', (e) => {
        const searchTerm = e.target.value.toLowerCase().trim();
        
        if (searchTerm === '') {
            filteredTableNames = [...allTableNames];
        } else {
            filteredTableNames = allTableNames.filter(tn => 
                tn.toLowerCase().includes(searchTerm)
            );
        }
        
        renderTableNameOptions(filteredTableNames);
    });
}

// 페이지 전환 함수
function showPage(pageId) {
    const homeSection = document.getElementById('home');
    const searchPage = document.getElementById('search');
    const sidebar = document.querySelector('.sidebar');
    
    // 모든 nav-link에서 active 제거
    document.querySelectorAll('.nav-link').forEach(link => {
        link.classList.remove('active');
    });
    
    if (pageId === 'home') {
        if (homeSection) homeSection.classList.remove('hidden');
        if (searchPage) searchPage.classList.add('hidden');
        if (sidebar) sidebar.classList.add('hidden');
        document.querySelector('.nav-link[href="#home"]')?.classList.add('active');
    } else if (pageId === 'search') {
        if (homeSection) homeSection.classList.add('hidden');
        if (searchPage) searchPage.classList.remove('hidden');
        if (sidebar) sidebar.classList.remove('hidden');
        document.querySelector('.nav-link[href="#search"]')?.classList.add('active');
    }
}

// 홈 버튼 클릭 이벤트
const homeSearchBtn = document.getElementById('homeSearchBtn');
if (homeSearchBtn) {
    homeSearchBtn.addEventListener('click', (e) => {
        e.preventDefault();
        showPage('search');
    });
}

// 네비게이션 메뉴 토글
if (navToggle && navMenu) {
    navToggle.addEventListener('click', () => {
        navToggle.classList.toggle('active');
        navMenu.classList.toggle('active');
    });

    // 메뉴 링크 클릭 시 페이지 전환 및 메뉴 닫기
    document.querySelectorAll('.nav-link').forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            const href = link.getAttribute('href');
            if (href === '#home') {
                showPage('home');
            } else if (href === '#search') {
                showPage('search');
            }
            navToggle.classList.remove('active');
            navMenu.classList.remove('active');
        });
    });

    // 외부 클릭 시 메뉴 닫기
    document.addEventListener('click', (e) => {
        if (!navToggle.contains(e.target) && !navMenu.contains(e.target)) {
            navToggle.classList.remove('active');
            navMenu.classList.remove('active');
        }
    });
}

// 가중치 슬라이더 이벤트
if (weightSlider) {
    const keywordWeightEl = document.getElementById('keywordWeight');
    const semanticWeightEl = document.getElementById('semanticWeight');
    const keywordItem = document.querySelector('.weight-item:first-child');
    const semanticItem = document.querySelector('.weight-item:last-child');
    
    function updateWeightValue() {
        const keywordVal = parseInt(weightSlider.value);
        const semanticVal = 100 - keywordVal;
        
        // 가중치 표시 업데이트
        if (keywordWeightEl) keywordWeightEl.textContent = `${keywordVal}%`;
        if (semanticWeightEl) semanticWeightEl.textContent = `${semanticVal}%`;
        
        // 슬라이더 배경색 동적 업데이트
        const percentage = keywordVal;
        weightSlider.style.background = `linear-gradient(to right, var(--primary) 0%, var(--primary) ${percentage}%, var(--secondary) ${percentage}%, var(--secondary) 100%)`;
        
        // 활성 상태 표시
        if (keywordItem && semanticItem) {
            keywordItem.classList.remove('active-keyword', 'active-semantic');
            semanticItem.classList.remove('active-keyword', 'active-semantic');
            
            if (keywordVal > semanticVal) {
                keywordItem.classList.add('active-keyword');
            } else if (semanticVal > keywordVal) {
                semanticItem.classList.add('active-semantic');
            } else {
                // 균형일 때 둘 다 활성화
                keywordItem.classList.add('active-keyword');
                semanticItem.classList.add('active-semantic');
            }
        }
        
        // 검색어가 있으면 자동으로 재검색
        const query = searchInput.value.trim();
        if (query) {
            performSearch(query);
        }
    }
    
    weightSlider.addEventListener('input', updateWeightValue);
    updateWeightValue();
}

// 초기 페이지 설정
document.addEventListener('DOMContentLoaded', () => {
    // 초기 로드 시 항상 홈으로 설정 (F5 새로고침 시에도 홈으로)
    window.location.hash = '#home';
    showPage('home');
});

window.addEventListener('load', () => {
    // 테이블명 목록 로드
    loadTableNames();
});

// 해시 변경 감지
window.addEventListener('hashchange', () => {
    const hash = window.location.hash || '#home';
    if (hash === '#search') {
        showPage('search');
    } else {
        showPage('home');
    }
});


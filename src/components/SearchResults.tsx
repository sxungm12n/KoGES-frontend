import { useState } from 'react';
import type { GroupedResult } from '../types';
import { buildCohortInfo, groupResults, resultSemanticConfidence } from '../utils/search';
import { useSearch } from '../context/SearchContext';
import { useAuth } from '../context/AuthContext';
import { displayVarKey, likeVariable, unlikeVariable } from '../api/evalLog';

function ResultItem({ group, index }: { group: GroupedResult; index: number }) {
  const { filters, lastSearchLogId } = useSearch();
  const { user, likedKeys, setLikedKey } = useAuth();
  const [expanded, setExpanded] = useState(false);
  const [likeBusy, setLikeBusy] = useState(false);
  const cohorts = buildCohortInfo(group, filters);

  const semanticConfidence = Math.max(
    0,
    ...group.items.map((item) => resultSemanticConfidence(item)),
  );
  const similarityDisplay =
    semanticConfidence > 0 ? semanticConfidence.toFixed(3) : null;

  const key = displayVarKey(group.integrated_var_name, group.tablename, group.Label);
  const liked = likedKeys.has(key);

  const toggleLike = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!user || likeBusy) return;
    setLikeBusy(true);
    if (liked) {
      const res = await unlikeVariable({
        userId: user.id,
        integrated_var_name: group.integrated_var_name,
        tablename: group.tablename,
        label: group.Label,
      });
      if (res.ok) setLikedKey(key, false);
    } else {
      const res = await likeVariable({
        userId: user.id,
        integrated_var_name: group.integrated_var_name,
        tablename: group.tablename,
        label: group.Label,
        searchLogId: lastSearchLogId,
      });
      if (res.ok) setLikedKey(key, true);
    }
    setLikeBusy(false);
  };

  return (
    <div
      className={`result-item${expanded ? ' expanded' : ''}`}
      style={{ animationDelay: `${index * 0.05}s` }}
      onClick={() => setExpanded(!expanded)}
    >
      <div className="result-item-header">
        <span className="result-rank">#{index + 1}</span>
        <div style={{ flex: 1, minWidth: 0 }}>
          <h3>{group.integrated_var_name}</h3>
          {group.tablename && <div className="meta-info">{group.tablename}</div>}
        </div>
        {user && (
          <button
            type="button"
            className={`result-like-btn${liked ? ' liked' : ''}`}
            aria-label={liked ? '좋아요 취소' : '좋아요'}
            aria-pressed={liked}
            disabled={likeBusy}
            onClick={(e) => void toggleLike(e)}
          >
            {liked ? '♥' : '♡'} 좋아요
          </button>
        )}
      </div>
      {group.Label && <p className="description">{group.Label}</p>}
      <div className="cohort-info-section">
        <div className="cohort-info-label">코호트별 / FU 차수 정보</div>
        <div className="cohort-info-list">
          {cohorts.map((c) => (
            <div key={c.key} className="cohort-info-item">
              <div className="cohort-area">{c.label}</div>
              <div className="cohort-fu-list">{c.fuLabels.join(', ')}</div>
            </div>
          ))}
        </div>
      </div>
      <div className="details-container">
        {group.tablename && (
          <div className="detail-row">
            <span className="detail-label">테이블명:</span>{' '}
            <span className="detail-value">{group.tablename}</span>
          </div>
        )}
        {group.Variable && (
          <div className="detail-row">
            <span className="detail-label">변수명:</span>{' '}
            <span className="detail-value">{group.Variable}</span>
          </div>
        )}
        {group.Variable_design && (
          <div className="detail-row">
            <span className="detail-label">변수 설계:</span>{' '}
            <span className="detail-value">{group.Variable_design}</span>
          </div>
        )}
        {group.Type && (
          <div className="detail-row">
            <span className="detail-label">타입:</span>{' '}
            <span className="detail-value">{group.Type}</span>
          </div>
        )}
        {similarityDisplay && (
          <div className="detail-row">
            <span className="detail-label">시맨틱 유사도:</span>{' '}
            <span className="detail-value">{similarityDisplay}</span>
            <span className="detail-hint"> (GPT 병합 기준 0.4)</span>
          </div>
        )}
      </div>
    </div>
  );
}

export function SearchResults() {
  const { results, filters, gptRefreshing } = useSearch();

  if (!results?.results?.length) return null;

  const grouped = groupResults(results.results, filters);
  const title = results.query?.trim()
    ? `"${results.query}" 검색 결과`
    : '전체 데이터';

  return (
    <div className="results">
      <div className="results-header">
        <div className="results-title-section">
          <h2>{title}</h2>
        </div>
        <div className="results-meta">
          <span className="count">
            {grouped.length}개 (총 {results.results.length}개 항목)
          </span>
          {results.response_time_ms != null && (
            <span className="response-time">{results.response_time_ms}ms</span>
          )}
        </div>
      </div>
      {gptRefreshing && (
        <div className="gpt-loading-indicator">
          <div className="gpt-loading-content">
            <div className="gpt-spinner" />
            <span>추천 검색어로 결과 업데이트 중...</span>
          </div>
        </div>
      )}
      <div className="results-list">
        {grouped.map((group, i) => (
          <ResultItem
            key={`${group.integrated_var_name}_${group.tablename}_${group.Label}_${i}`}
            group={group}
            index={i}
          />
        ))}
      </div>
    </div>
  );
}

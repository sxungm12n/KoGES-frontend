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
  const similarityDisplay = semanticConfidence > 0 ? semanticConfidence.toFixed(3) : null;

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

  const hasDetails = Boolean(
    group.Variable || group.Variable_design || group.Type || similarityDisplay,
  );
  const toggle = () => {
    if (hasDetails) setExpanded((v) => !v);
  };

  return (
    <article
      className={`result-item${expanded ? ' expanded' : ''}${hasDetails ? ' result-item--expandable' : ''}`}
      style={{ animationDelay: `${Math.min(index, 12) * 0.03}s` }}
      onClick={toggle}
      onKeyDown={(e) => {
        if (e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault();
          toggle();
        }
      }}
      role={hasDetails ? 'button' : undefined}
      tabIndex={hasDetails ? 0 : undefined}
      aria-expanded={hasDetails ? expanded : undefined}
    >
      <div className="result-item-header">
        <span className="result-rank">{index + 1}</span>
        <div className="result-main">
          <h3 className="result-label">{group.Label || group.integrated_var_name}</h3>
          <div className="result-meta">
            <code className="result-var">{group.integrated_var_name}</code>
            {group.tablename && <span className="result-table">{group.tablename}</span>}
          </div>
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
            <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
              <path
                d="M12 20.5s-7.5-4.6-9.3-9.2C1.4 7.9 3.6 4.5 7 4.5c2 0 3.4 1 5 2.9 1.6-1.9 3-2.9 5-2.9 3.4 0 5.6 3.4 4.3 6.8-1.8 4.6-9.3 9.2-9.3 9.2z"
                fill={liked ? 'currentColor' : 'none'}
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinejoin="round"
              />
            </svg>
            <span>좋아요</span>
          </button>
        )}
        {hasDetails && (
          <svg
            className="result-chevron"
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            aria-hidden="true"
          >
            <path
              d="M6 9l6 6 6-6"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        )}
      </div>

      {cohorts.length > 0 && (
        <ul className="cohort-chips" aria-label="코호트별 FU 차수">
          {cohorts.map((c) => (
            <li key={c.key} className={`cohort-chip cohort-chip--${c.key.toLowerCase()}`}>
              <span className="cohort-chip-area">{c.label}</span>
              <span className="cohort-chip-fu">{c.fuLabels.join(' · ')}</span>
            </li>
          ))}
        </ul>
      )}

      {hasDetails && expanded && (
        <dl className="details-grid" onClick={(e) => e.stopPropagation()}>
          {group.Variable && (
            <div className="detail-row">
              <dt>변수명</dt>
              <dd>
                <code>{group.Variable}</code>
              </dd>
            </div>
          )}
          {group.Variable_design && (
            <div className="detail-row">
              <dt>변수 설계</dt>
              <dd>{group.Variable_design}</dd>
            </div>
          )}
          {group.Type && (
            <div className="detail-row">
              <dt>타입</dt>
              <dd>{group.Type}</dd>
            </div>
          )}
          {similarityDisplay && (
            <div className="detail-row">
              <dt>시맨틱 유사도</dt>
              <dd>
                {similarityDisplay} <span className="detail-hint">(GPT 병합 기준 0.4)</span>
              </dd>
            </div>
          )}
        </dl>
      )}
    </article>
  );
}

export function SearchResults() {
  const { results, filters, gptRefreshing } = useSearch();

  if (!results?.results?.length) return null;

  const grouped = groupResults(results.results, filters);
  const title = results.query?.trim() ? `"${results.query}" 검색 결과` : '전체 데이터';

  return (
    <section className="results" aria-live="polite">
      <div className="results-header">
        <h2>{title}</h2>
        <div className="results-meta">
          <span className="count">
            변수 {grouped.length}개{' '}
            <span className="count-sub">· 항목 {results.results.length}개</span>
          </span>
          {results.response_time_ms != null && (
            <span className="response-time">{(results.response_time_ms / 1000).toFixed(2)}초</span>
          )}
        </div>
      </div>
      {gptRefreshing && (
        <div className="gpt-loading-indicator" role="status">
          <div className="gpt-spinner" />
          <span>추천 검색어로 결과 업데이트 중…</span>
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
    </section>
  );
}

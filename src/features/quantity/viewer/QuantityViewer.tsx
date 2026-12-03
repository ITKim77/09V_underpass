import React, { useState, useMemo } from 'react';
import { UnderpassProject } from '../../../core/types/domain';
import { QuantityCategory } from '../types/quantity';
import { calculateUnderpassBoQ } from '../calculator/QuantityCalculator';
import { downloadBoqExcel, downloadBoqCsv } from '../exporters/BoqExcelExporter';
import { Download } from 'lucide-react';

interface QuantityViewerProps {
  project: UnderpassProject;
}

// 공종 구분색 — 의미가 있는 곳에만 점으로 표시한다
const CATEGORY_DOT: Record<QuantityCategory, string> = {
  CONCRETE: 'bg-accent',
  FORMWORK: 'bg-warning',
  EARTHWORK: 'bg-success',
  REBAR: 'bg-ink-secondary',
};

const CATEGORY_FILTERS: { id: QuantityCategory | 'ALL'; label: string }[] = [
  { id: 'ALL', label: '전체' },
  { id: 'CONCRETE', label: '콘크리트' },
  { id: 'FORMWORK', label: '거푸집' },
  { id: 'EARTHWORK', label: '토공' },
  { id: 'REBAR', label: '철근' },
];

export const QuantityViewer: React.FC<QuantityViewerProps> = ({ project }) => {
  const [selectedCat, setSelectedCat] = useState<QuantityCategory | 'ALL'>('ALL');
  const [searchTerm, setSearchTerm] = useState<string>('');

  const boq = useMemo(() => calculateUnderpassBoQ(project), [project]);

  const filteredItems = useMemo(() => {
    return boq.items.filter((item) => {
      const matchCat = selectedCat === 'ALL' || item.category === selectedCat;
      const matchSearch =
        searchTerm === '' ||
        item.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.itemCode.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.specification.toLowerCase().includes(searchTerm.toLowerCase());
      return matchCat && matchSearch;
    });
  }, [boq, selectedCat, searchTerm]);

  return (
    <div className="flex flex-col w-full h-full bg-surface border border-hairline rounded-sm overflow-hidden text-ink-primary">
      {/* 제목 · 내보내기 */}
      <div className="flex flex-wrap items-end justify-between gap-3 px-5 pt-4 pb-3 border-b border-hairline shrink-0">
        <div>
          <h2 className="text-[15px] font-semibold">공사 수량산출서</h2>
          <p className="mt-0.5 text-[11px] text-ink-muted">단면 적분식 기반 물량 집계 · 구조계산서 항목 제외</p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => downloadBoqCsv(boq)}
            className="h-8 flex items-center gap-1.5 px-3 rounded-sm border border-hairline bg-elevated text-xs font-medium hover:border-strong transition"
          >
            <Download className="w-3.5 h-3.5" />
            <span>CSV</span>
          </button>
          <button
            onClick={() => downloadBoqExcel(boq)}
            className="h-8 flex items-center gap-1.5 px-3 rounded-sm bg-ink-primary text-canvas text-xs font-medium hover:bg-ink-secondary transition"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Excel (.xlsx)</span>
          </button>
        </div>
      </div>

      {/* 총괄 수치 — 카드 대신 4열 구분선 */}
      <dl className="grid grid-cols-2 lg:grid-cols-4 divide-x divide-hairline border-b border-hairline shrink-0">
        <div className="px-5 py-4 space-y-1">
          <dt className="text-[11px] text-ink-muted">콘크리트 체적</dt>
          <dd className="num text-[20px] font-semibold">
            {boq.summary.concreteTotalM3.toLocaleString()}
            <span className="text-[11px] font-normal text-ink-muted"> m³</span>
          </dd>
          <dd className="num text-[11px] text-ink-secondary">
            본선 {boq.summary.boxConcreteM3.toLocaleString()} · U형 {boq.summary.approachConcreteM3.toLocaleString()} m³
          </dd>
        </div>
        <div className="px-5 py-4 space-y-1">
          <dt className="text-[11px] text-ink-muted">거푸집 전개면적</dt>
          <dd className="num text-[20px] font-semibold">
            {boq.summary.formworkTotalM2.toLocaleString()}
            <span className="text-[11px] font-normal text-ink-muted"> m²</span>
          </dd>
          <dd className="text-[11px] text-ink-secondary">내측 · 외측 · 헌치 특수거푸집</dd>
        </div>
        <div className="px-5 py-4 space-y-1">
          <dt className="text-[11px] text-ink-muted">토공량 (터파기)</dt>
          <dd className="num text-[20px] font-semibold">
            {boq.summary.excavationM3.toLocaleString()}
            <span className="text-[11px] font-normal text-ink-muted"> m³</span>
          </dd>
          <dd className="num text-[11px] text-ink-secondary">되메우기 {boq.summary.backfillM3.toLocaleString()} m³</dd>
        </div>
        <div className="px-5 py-4 space-y-1">
          <dt className="text-[11px] text-ink-muted">철근 소요량 (SD400)</dt>
          <dd className="num text-[20px] font-semibold">
            {boq.summary.rebarTotalTon.toLocaleString()}
            <span className="text-[11px] font-normal text-ink-muted"> ton</span>
          </dd>
          <dd className="text-[11px] text-ink-secondary">D16·D19·D22·D25 · 할증 3% 포함</dd>
        </div>
      </dl>

      {/* 필터 · 검색 */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-2.5 border-b border-hairline shrink-0">
        <div className="flex flex-wrap items-center gap-4" role="tablist" aria-label="공종 필터">
          {CATEGORY_FILTERS.map((filter) => {
            const isActive = selectedCat === filter.id;
            const count = filter.id === 'ALL' ? boq.items.length : boq.items.filter((i) => i.category === filter.id).length;
            return (
              <button
                key={filter.id}
                role="tab"
                aria-selected={isActive}
                onClick={() => setSelectedCat(filter.id)}
                className={`-mb-px pb-1.5 text-[12px] border-b-2 transition ${
                  isActive
                    ? 'border-accent text-ink-primary font-semibold'
                    : 'border-transparent text-ink-muted hover:text-ink-primary'
                }`}
              >
                {filter.label} <span className="num text-[11px]">{count}</span>
              </button>
            );
          })}
        </div>

        <input
          type="search"
          placeholder="품명 · 코드 · 규격 검색"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="h-8 w-60 px-2.5 rounded-sm border border-hairline bg-elevated text-xs text-ink-primary placeholder:text-ink-muted focus:outline-none focus:border-accent"
        />
      </div>

      {/* 내역 표 */}
      <div className="flex-1 overflow-auto">
        <table className="w-full text-left text-xs border-collapse">
          <thead className="sticky top-0 bg-surface border-b border-strong text-[11px] text-ink-muted font-medium">
            <tr>
              <th className="py-2 px-3 w-20 font-medium">코드</th>
              <th className="py-2 px-3 w-24 font-medium">공종</th>
              <th className="py-2 px-4 font-medium">품명</th>
              <th className="py-2 px-4 font-medium">규격 및 산출식</th>
              <th className="py-2 px-3 w-16 text-center font-medium">단위</th>
              <th className="py-2 px-4 text-right font-medium">수량</th>
              <th className="py-2 px-4 font-medium">비고</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-hairline">
            {filteredItems.map((item) => (
              <tr key={item.id} className="hover:bg-canvas transition">
                <td className="num py-2.5 px-3 text-ink-muted">{item.itemCode}</td>
                <td className="py-2.5 px-3">
                  <span className="inline-flex items-center gap-1.5 text-[11px] text-ink-secondary">
                    <span className={`h-1.5 w-1.5 rounded-full ${CATEGORY_DOT[item.category]}`} />
                    {item.categoryName}
                  </span>
                </td>
                <td className="py-2.5 px-4 font-medium">{item.name}</td>
                <td className="py-2.5 px-4 text-ink-secondary">{item.specification}</td>
                <td className="py-2.5 px-3 text-center text-ink-muted">{item.unit}</td>
                <td className="num py-2.5 px-4 text-right font-semibold">
                  {item.quantity.toLocaleString(undefined, { minimumFractionDigits: 1, maximumFractionDigits: 3 })}
                </td>
                <td className="py-2.5 px-4 text-[11px] text-ink-muted">{item.notes || '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

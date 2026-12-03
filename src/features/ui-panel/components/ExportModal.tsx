import React from 'react';
import { UnderpassProject } from '../../../core/types/domain';
import { generateIfc4x3, downloadIfcFile } from '../../bim-3d';
import { generateCrossSectionDrawing, generateProfileViewDrawing, generatePlanViewDrawing, generateRebarDetailDrawing, downloadDxfFile } from '../../drawing-2d';
import { calculateUnderpassBoQ, downloadBoqExcel, downloadBoqCsv } from '../../quantity';
import { X } from 'lucide-react';

interface ExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  project: UnderpassProject;
}

// 산출물 행: 카드 대신 구분선으로 나열한다
const ExportRow: React.FC<{ index: string; title: string; format: string; description: string; actions: React.ReactNode }> = ({
  index,
  title,
  format,
  description,
  actions,
}) => (
  <div className="grid grid-cols-[2rem_1fr_auto] items-center gap-3 py-4">
    <span className="num text-[11px] text-ink-muted">{index}</span>
    <div className="min-w-0">
      <p className="text-[13px] font-semibold">
        {title} <span className="num text-[11px] font-normal text-ink-muted">{format}</span>
      </p>
      <p className="mt-0.5 text-[11px] text-ink-secondary">{description}</p>
    </div>
    <div className="flex items-center gap-1.5">{actions}</div>
  </div>
);

const ghostBtn = 'h-8 px-3 rounded-sm border border-hairline bg-elevated text-xs font-medium text-ink-primary hover:border-strong transition';

export const ExportModal: React.FC<ExportModalProps> = ({ isOpen, onClose, project }) => {
  if (!isOpen) return null;

  const handleExportAll = () => {
    // 1. IFC 4.3 다운로드
    const ifc = generateIfc4x3(project);
    downloadIfcFile(ifc);

    // 2. DXF 도면 4종 다운로드
    const dwg1 = generateCrossSectionDrawing(project);
    const dwg2 = generateProfileViewDrawing(project);
    const dwg3 = generatePlanViewDrawing(project);
    const dwg4 = generateRebarDetailDrawing(project);
    setTimeout(() => downloadDxfFile(dwg1), 300);
    setTimeout(() => downloadDxfFile(dwg2), 600);
    setTimeout(() => downloadDxfFile(dwg3), 900);
    setTimeout(() => downloadDxfFile(dwg4), 1200);

    // 3. BoQ Excel 다운로드
    const boq = calculateUnderpassBoQ(project);
    setTimeout(() => downloadBoqExcel(boq), 1500);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 select-none"
      role="dialog"
      aria-modal="true"
      aria-labelledby="export-modal-title"
    >
      <div className="bg-surface border border-hairline w-full max-w-xl rounded-sm flex flex-col text-ink-primary">
        {/* 헤더 */}
        <div className="px-6 pt-5 pb-4 border-b border-hairline flex items-start justify-between gap-4">
          <div>
            <h3 id="export-modal-title" className="text-[15px] font-semibold">산출물 내보내기</h3>
            <p className="mt-0.5 text-[11px] text-ink-muted">3D 모델 · 2D 도면 · 수량산출서를 같은 입력값으로 생성합니다</p>
          </div>
          <button
            onClick={onClose}
            className="h-8 w-8 flex items-center justify-center rounded-sm text-ink-muted hover:text-ink-primary hover:bg-canvas transition"
            aria-label="닫기"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 목록 */}
        <div className="px-6 divide-y divide-hairline text-xs">
          <ExportRow
            index="01"
            title="3D BIM 모델"
            format=".ifc"
            description="IFC 4.3 토목 인프라 표준 STEP 파일"
            actions={
              <button onClick={() => downloadIfcFile(generateIfc4x3(project))} className={ghostBtn}>
                다운로드
              </button>
            }
          />
          <ExportRow
            index="02"
            title="2D 공학 도면 4종"
            format=".dxf"
            description="AutoCAD 호환 · 횡단면 · 종단면 · 평면 · 배근상세"
            actions={
              <button onClick={() => downloadDxfFile(generateCrossSectionDrawing(project))} className={ghostBtn}>
                횡단면 DXF
              </button>
            }
          />
          <ExportRow
            index="03"
            title="공사 수량산출서"
            format=".xlsx / .csv"
            description="총괄표 · 세부집계표 포함"
            actions={
              <>
                <button onClick={() => downloadBoqCsv(calculateUnderpassBoQ(project))} className={ghostBtn}>
                  CSV
                </button>
                <button onClick={() => downloadBoqExcel(calculateUnderpassBoQ(project))} className={ghostBtn}>
                  Excel
                </button>
              </>
            }
          />
        </div>

        <p className="px-6 py-3 text-[11px] text-ink-secondary border-t border-hairline">
          모든 산출물은 단일 파라메터 모델(SSOT)에서 생성되어 항상 같은 값을 갖습니다.
        </p>

        {/* 하단 */}
        <div className="px-6 py-4 border-t border-hairline flex items-center justify-between gap-4">
          <span className="text-[11px] text-ink-muted">구조계산서 항목은 제외됩니다</span>
          <button
            onClick={handleExportAll}
            className="h-9 px-4 rounded-sm bg-ink-primary text-canvas text-xs font-medium hover:bg-ink-secondary transition"
          >
            전체 일괄 다운로드
          </button>
        </div>
      </div>
    </div>
  );
};

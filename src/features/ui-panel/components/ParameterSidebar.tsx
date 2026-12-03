import React, { useMemo } from 'react';
import { UnderpassProject } from '../../../core/types/domain';
import { validateUnderpassProject } from '../../../core/model/UnderpassModel';
import { computeDerivedGeometry } from '../../../core';
import { RotateCcw } from 'lucide-react';

interface ParameterSidebarProps {
  project: UnderpassProject;
  onChange: (updated: UnderpassProject) => void;
  onReset: () => void;
}

const MIN_CLEARANCE_HEIGHT = 4.5;

const inputCls =
  'num h-8 w-full rounded-sm border border-hairline bg-elevated px-2 text-[13px] text-ink-primary focus:outline-none focus:border-accent';
const selectCls =
  'h-8 w-full rounded-sm border border-hairline bg-elevated px-2 text-[13px] text-ink-primary focus:outline-none focus:border-accent';

// 번호가 붙은 섹션: 카드 대신 헤어라인과 여백으로 구분한다
const Section: React.FC<{ index: string; title: string; note?: string; children: React.ReactNode }> = ({
  index,
  title,
  note,
  children,
}) => (
  <section className="pt-5 first:pt-0 space-y-3">
    <header className="flex items-baseline justify-between gap-2">
      <h3 className="flex items-baseline gap-2 text-[13px] font-semibold text-ink-primary">
        <span className="num text-[11px] text-ink-muted">{index}</span>
        <span>{title}</span>
      </h3>
      {note && <span className="text-[11px] text-ink-muted">{note}</span>}
    </header>
    <div className="space-y-3">{children}</div>
  </section>
);

// 라벨 + (우측) 현재 값 — 값은 항상 단위와 함께 고정폭으로 보인다
const Field: React.FC<{ label: string; value?: string; error?: string; children: React.ReactNode }> = ({
  label,
  value,
  error,
  children,
}) => (
  <div className="space-y-1.5">
    <div className="flex items-baseline justify-between gap-2">
      <label className="text-[12px] text-ink-secondary">{label}</label>
      {value && <span className="num text-[12px] text-ink-primary">{value}</span>}
    </div>
    {children}
    {error && <p className="text-[11px] leading-snug text-danger">{error}</p>}
  </div>
);

export const ParameterSidebar: React.FC<ParameterSidebarProps> = ({
  project,
  onChange,
  onReset,
}) => {
  const validation = validateUnderpassProject(project);
  const derived = useMemo(() => computeDerivedGeometry(project), [project]);
  const clearanceBelowLimit = project.boxSection.clearanceHeight < MIN_CLEARANCE_HEIGHT;

  const updateAlignment = (field: keyof UnderpassProject['alignment'], value: number) => {
    onChange({
      ...project,
      alignment: {
        ...project.alignment,
        [field]: value,
      },
    });
  };

  const updateBox = (field: keyof UnderpassProject['boxSection'], value: string | number | undefined) => {
    onChange({
      ...project,
      boxSection: {
        ...project.boxSection,
        [field]: value,
      },
    });
  };

  const updateApproach = (
    type: 'approachStart' | 'approachEnd',
    field: keyof UnderpassProject['approachStart'],
    value: number
  ) => {
    onChange({
      ...project,
      [type]: {
        ...project[type],
        [field]: value,
      },
    });
  };

  return (
    <aside className="w-80 h-full bg-surface border-r border-hairline flex flex-col text-ink-primary">
      {/* 제목 · 초기화 */}
      <div className="h-11 px-4 flex items-center justify-between border-b border-hairline shrink-0">
        <h2 className="text-[13px] font-semibold">설계 입력</h2>
        <button
          onClick={onReset}
          className="h-7 px-2 flex items-center gap-1.5 rounded-sm text-[12px] text-ink-muted hover:text-ink-primary hover:bg-canvas transition"
          title="초기값으로 되돌리기"
        >
          <RotateCcw className="w-3 h-3" />
          <span>초기화</span>
        </button>
      </div>

      {/* 결과 요약: 입력이 만든 결과를 입력 바로 옆에 둔다 */}
      <div className="px-4 py-3 border-b border-hairline shrink-0 space-y-2.5">
        <dl className="grid grid-cols-3 gap-2">
          <div>
            <dt className="text-[11px] text-ink-muted">외곽 전폭</dt>
            <dd className="num text-[14px] font-semibold">{derived.totalWidth}<span className="text-[11px] font-normal text-ink-muted"> m</span></dd>
          </div>
          <div>
            <dt className="text-[11px] text-ink-muted">외곽 전고</dt>
            <dd className="num text-[14px] font-semibold">{derived.totalHeight}<span className="text-[11px] font-normal text-ink-muted"> m</span></dd>
          </div>
          <div>
            <dt className="text-[11px] text-ink-muted">총 연장</dt>
            <dd className="num text-[14px] font-semibold">{derived.totalProjectLength}<span className="text-[11px] font-normal text-ink-muted"> m</span></dd>
          </div>
        </dl>
        <p
          className={`flex items-start gap-2 text-[12px] leading-snug ${
            validation.success ? 'text-success' : 'text-danger'
          }`}
          role="status"
        >
          <span aria-hidden="true" className="mt-[5px] h-1.5 w-1.5 shrink-0 rounded-full bg-current" />
          <span>
            {validation.success
              ? '설계 기준 및 기하 제약을 충족합니다'
              : validation.errors?.[0] || '파라메터 유효성 오류'}
          </span>
        </p>
      </div>

      {/* 입력 영역 */}
      <div className="flex-1 overflow-y-auto px-4 py-5 space-y-6">
        <Section index="01" title="프로젝트">
          <Field label="프로젝트명">
            <input
              type="text"
              value={project.name}
              onChange={(e) => onChange({ ...project, name: e.target.value })}
              className="h-8 w-full rounded-sm border border-hairline bg-elevated px-2 text-[13px] text-ink-primary focus:outline-none focus:border-accent"
            />
          </Field>
          <Field label="본선 박스 암거 연장 (L)" value={`${project.boxLength} m`}>
            <input
              type="range"
              min={20}
              max={300}
              step={5}
              value={project.boxLength}
              onChange={(e) => onChange({ ...project, boxLength: parseFloat(e.target.value) })}
              className="w-full accent-accent cursor-pointer"
            />
          </Field>
        </Section>

        <Section index="02" title="도로 및 차로">
          <div className="grid grid-cols-2 gap-3">
            <Field label="차로 수">
              <select
                value={project.alignment.laneCount}
                onChange={(e) => updateAlignment('laneCount', parseInt(e.target.value))}
                className={selectCls}
              >
                <option value={1}>1차로</option>
                <option value={2}>2차로</option>
                <option value={3}>3차로</option>
                <option value={4}>4차로</option>
              </select>
            </Field>
            <Field label="차로 폭 (m)">
              <input
                type="number"
                min={3.0}
                max={3.75}
                step={0.25}
                value={project.alignment.laneWidth}
                onChange={(e) => updateAlignment('laneWidth', parseFloat(e.target.value))}
                className={inputCls}
              />
            </Field>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Field label="좌측 길어깨 (m)">
              <input
                type="number"
                min={0.5}
                max={2.0}
                step={0.25}
                value={project.alignment.shoulderLeft}
                onChange={(e) => updateAlignment('shoulderLeft', parseFloat(e.target.value))}
                className={inputCls}
              />
            </Field>
            <Field label="우측 길어깨 (m)">
              <input
                type="number"
                min={0.5}
                max={2.0}
                step={0.25}
                value={project.alignment.shoulderRight}
                onChange={(e) => updateAlignment('shoulderRight', parseFloat(e.target.value))}
                className={inputCls}
              />
            </Field>
          </div>
        </Section>

        <Section index="03" title="암거 박스 단면" note="유효고 4.5 m 이상">
          {/* 1련 / 2련: 세그먼트 컨트롤 */}
          <div className="grid grid-cols-2 border border-hairline rounded-sm overflow-hidden text-[12px]">
            {(
              [
                { value: 'SINGLE', label: '1련 (Single)' },
                { value: 'DOUBLE', label: '2련 (Double)' },
              ] as const
            ).map((option) => {
              const isActive = project.boxSection.cellType === option.value;
              return (
                <button
                  key={option.value}
                  onClick={() => {
                    updateBox('cellType', option.value);
                    if (option.value === 'DOUBLE' && !project.boxSection.centerWallThickness) {
                      updateBox('centerWallThickness', 0.6);
                    }
                  }}
                  aria-pressed={isActive}
                  className={`h-8 transition ${
                    isActive ? 'bg-ink-primary text-canvas font-semibold' : 'bg-elevated text-ink-secondary hover:text-ink-primary'
                  }`}
                >
                  {option.label}
                </button>
              );
            })}
          </div>

          <Field
            label="시설한계 유효높이 (H, m)"
            value={`${project.boxSection.clearanceHeight} m`}
            error={clearanceBelowLimit ? '시설한계 4.5 m 미달 — 설계 기준을 확인하세요' : undefined}
          >
            <input
              type="range"
              min={4.0}
              max={6.5}
              step={0.1}
              value={project.boxSection.clearanceHeight}
              onChange={(e) => updateBox('clearanceHeight', parseFloat(e.target.value))}
              className={`w-full cursor-pointer ${clearanceBelowLimit ? 'accent-danger' : 'accent-accent'}`}
            />
          </Field>

          <div className="grid grid-cols-2 gap-3">
            <Field label="상부 슬래브 (m)">
              <input
                type="number"
                min={0.6}
                max={2.0}
                step={0.1}
                value={project.boxSection.topSlabThickness}
                onChange={(e) => updateBox('topSlabThickness', parseFloat(e.target.value))}
                className={inputCls}
              />
            </Field>
            <Field label="하부 슬래브 (m)">
              <input
                type="number"
                min={0.6}
                max={2.0}
                step={0.1}
                value={project.boxSection.bottomSlabThickness}
                onChange={(e) => updateBox('bottomSlabThickness', parseFloat(e.target.value))}
                className={inputCls}
              />
            </Field>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Field label="외측 벽체 (m)">
              <input
                type="number"
                min={0.5}
                max={1.5}
                step={0.1}
                value={project.boxSection.outerWallThickness}
                onChange={(e) => updateBox('outerWallThickness', parseFloat(e.target.value))}
                className={inputCls}
              />
            </Field>
            {project.boxSection.cellType === 'DOUBLE' && (
              <Field label="중앙 벽체 (m)">
                <input
                  type="number"
                  min={0.3}
                  max={1.5}
                  step={0.1}
                  value={project.boxSection.centerWallThickness || 0.6}
                  onChange={(e) => updateBox('centerWallThickness', parseFloat(e.target.value))}
                  className={inputCls}
                />
              </Field>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Field label="헌치 가로 W (m)">
              <input
                type="number"
                min={0.2}
                max={1.0}
                step={0.1}
                value={project.boxSection.haunchWidth}
                onChange={(e) => updateBox('haunchWidth', parseFloat(e.target.value))}
                className={inputCls}
              />
            </Field>
            <Field label="헌치 세로 H (m)">
              <input
                type="number"
                min={0.2}
                max={1.0}
                step={0.1}
                value={project.boxSection.haunchHeight}
                onChange={(e) => updateBox('haunchHeight', parseFloat(e.target.value))}
                className={inputCls}
              />
            </Field>
          </div>
        </Section>

        <Section index="04" title="U형 옹벽 접속부">
          <div className="grid grid-cols-2 gap-3">
            <Field label="진입부 연장 (m)">
              <input
                type="number"
                min={10}
                max={100}
                step={5}
                value={project.approachStart.length}
                onChange={(e) => updateApproach('approachStart', 'length', parseFloat(e.target.value))}
                className={inputCls}
              />
            </Field>
            <Field label="진출부 연장 (m)">
              <input
                type="number"
                min={10}
                max={100}
                step={5}
                value={project.approachEnd.length}
                onChange={(e) => updateApproach('approachEnd', 'length', parseFloat(e.target.value))}
                className={inputCls}
              />
            </Field>
          </div>
        </Section>

        <p className="text-[11px] leading-relaxed text-ink-muted border-t border-hairline pt-4">
          구조계산서(하중·내하력 검토)는 이 도구의 범위에서 제외됩니다.
        </p>
      </div>
    </aside>
  );
};

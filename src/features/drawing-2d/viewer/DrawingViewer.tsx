import React, { useState, useMemo } from 'react';
import { UnderpassProject } from '../../../core/types/domain';
import { DrawingType, CadLayer, CadDrawing } from '../types/drawing';
import { generateCrossSectionDrawing } from '../generators/CrossSectionGenerator';
import { generateProfileViewDrawing } from '../generators/ProfileViewGenerator';
import { generatePlanViewDrawing } from '../generators/PlanViewGenerator';
import { generateRebarDetailDrawing } from '../generators/RebarDetailGenerator';
import { renderCadToSvgString, CAD_LAYER_COLORS } from '../exporters/SvgRenderer';
import { downloadDxfFile } from '../exporters/DxfExporter';
import { Download, ZoomIn, ZoomOut, RotateCcw } from 'lucide-react';

interface DrawingViewerProps {
  project: UnderpassProject;
}

const DRAWING_TABS: { id: DrawingType; label: string }[] = [
  { id: 'CROSS_SECTION', label: '표준횡단면도' },
  { id: 'PROFILE', label: '종단면도' },
  { id: 'PLAN', label: '평면도' },
  { id: 'REBAR_DETAIL', label: '배근상세도' },
];

export const DrawingViewer: React.FC<DrawingViewerProps> = ({ project }) => {
  const [activeTab, setActiveTab] = useState<DrawingType>('CROSS_SECTION');
  const [zoom, setZoom] = useState<number>(1);
  const [layers, setLayers] = useState<Record<CadLayer, boolean>>({
    LAYER_CONC: true,
    LAYER_REBAR: true,
    LAYER_DIM: true,
    LAYER_TEXT: true,
    LAYER_CENTER: true,
    LAYER_HATCH: true,
  });

  // 4종 도면 생성
  const currentDrawing: CadDrawing = useMemo(() => {
    switch (activeTab) {
      case 'CROSS_SECTION':
        return generateCrossSectionDrawing(project);
      case 'PROFILE':
        return generateProfileViewDrawing(project);
      case 'PLAN':
        return generatePlanViewDrawing(project);
      case 'REBAR_DETAIL':
        return generateRebarDetailDrawing(project);
    }
  }, [project, activeTab]);

  const svgXml = useMemo(() => {
    return renderCadToSvgString(currentDrawing, { activeLayers: layers });
  }, [currentDrawing, layers]);

  const toggleLayer = (layer: CadLayer) => {
    setLayers((prev) => ({ ...prev, [layer]: !prev[layer] }));
  };

  const handleDownloadDxf = () => {
    downloadDxfFile(currentDrawing);
  };

  const handleDownloadSvg = () => {
    const blob = new Blob([svgXml], { type: 'image/svg+xml' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${currentDrawing.id}.svg`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex flex-col w-full h-full bg-stage rounded-sm overflow-hidden">
      {/* 도면 선택 · 내보내기 — 밝은 크롬 바 */}
      <div className="flex items-end justify-between gap-4 px-4 bg-surface border-b border-hairline shrink-0">
        <nav className="flex items-stretch gap-5" aria-label="도면 선택">
          {DRAWING_TABS.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`-mb-px pt-3 pb-2.5 text-[13px] whitespace-nowrap border-b-2 transition ${
                  isActive
                    ? 'border-accent text-ink-primary font-semibold'
                    : 'border-transparent text-ink-muted hover:text-ink-primary font-medium'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-2 pb-2">
          <button
            onClick={handleDownloadSvg}
            className="h-8 flex items-center gap-1.5 px-3 rounded-sm border border-hairline bg-elevated text-xs font-medium text-ink-primary hover:border-strong transition"
          >
            <Download className="w-3.5 h-3.5" />
            <span>SVG</span>
          </button>
          <button
            onClick={handleDownloadDxf}
            className="h-8 flex items-center gap-1.5 px-3 rounded-sm bg-ink-primary text-canvas text-xs font-medium hover:bg-ink-secondary transition"
          >
            <Download className="w-3.5 h-3.5" />
            <span>DXF (AutoCAD)</span>
          </button>
        </div>
      </div>

      {/* 레이어 · 축척 — 크롬 보조 줄 */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2 bg-surface border-b border-hairline text-xs shrink-0">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] text-ink-muted mr-1">레이어</span>
          {(Object.keys(layers) as CadLayer[]).map((layer) => {
            const active = layers[layer];
            const color = CAD_LAYER_COLORS[layer].color;
            return (
              <button
                key={layer}
                onClick={() => toggleLayer(layer)}
                aria-pressed={active}
                className={`h-6 flex items-center gap-1.5 px-2 rounded-sm border text-[11px] transition ${
                  active
                    ? 'border-hairline bg-elevated text-ink-primary'
                    : 'border-transparent text-ink-muted line-through'
                }`}
              >
                <span className="h-2 w-2 rounded-full" style={{ backgroundColor: color }} />
                <span>{layer.replace('LAYER_', '')}</span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-1">
          <button
            onClick={() => setZoom((z) => Math.max(0.4, z - 0.2))}
            className="h-6 w-6 flex items-center justify-center rounded-sm border border-hairline bg-elevated text-ink-primary hover:border-strong"
            title="축소"
            aria-label="축소"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
          <span className="num w-12 text-center text-[11px] text-ink-primary">{Math.round(zoom * 100)}%</span>
          <button
            onClick={() => setZoom((z) => Math.min(3.0, z + 0.2))}
            className="h-6 w-6 flex items-center justify-center rounded-sm border border-hairline bg-elevated text-ink-primary hover:border-strong"
            title="확대"
            aria-label="확대"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => setZoom(1)}
            className="h-6 w-6 ml-1 flex items-center justify-center rounded-sm border border-hairline bg-elevated text-ink-primary hover:border-strong"
            title="원래 크기"
            aria-label="원래 크기"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* SVG 캔버스 — 도면은 잉크 스테이지 위에서 레이어 색이 살아난다 */}
      <div className="relative flex-1 w-full overflow-auto p-6 flex items-center justify-center">
        <div
          style={{ transform: `scale(${zoom})`, transformOrigin: 'center center' }}
          className="transition-transform duration-100 max-w-full max-h-full flex items-center justify-center"
          dangerouslySetInnerHTML={{ __html: svgXml }}
        />

        {/* 도면 정보 — 좌하단 */}
        <dl className="absolute bottom-4 left-4 flex items-baseline gap-4 bg-elevated px-3.5 py-2 rounded-sm border border-hairline text-[11px] text-ink-primary pointer-events-none">
          <div className="flex items-baseline gap-1.5">
            <dt className="sr-only">도면명</dt>
            <dd className="text-[13px] font-semibold">{currentDrawing.title}</dd>
          </div>
          <div className="flex items-baseline gap-1.5">
            <dt className="text-ink-muted">축척</dt>
            <dd className="num">{currentDrawing.scale}</dd>
          </div>
          <div className="flex items-baseline gap-1.5">
            <dt className="text-ink-muted">엔티티</dt>
            <dd className="num">{currentDrawing.entities.length}</dd>
          </div>
        </dl>
      </div>
    </div>
  );
};

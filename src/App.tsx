import { useState } from 'react';
import { getDefaultUnderpassProject } from './core';
import { UnderpassProject } from './core/types/domain';
import { BimViewer } from './features/bim-3d';
import { DrawingViewer } from './features/drawing-2d';
import { QuantityViewer } from './features/quantity';
import { ParameterSidebar, ExportModal } from './features/ui-panel';
import { PanelLeftClose, PanelLeftOpen, Download } from 'lucide-react';

type ActiveTab = 'BIM_3D' | 'DRAWING_2D' | 'BOQ_QUANTITY';

// 산출물 3종: 같은 파라메트릭 모델(SSOT)에서 파생되는 세 가지 뷰
const OUTPUT_VIEWS: { id: ActiveTab; label: string; description: string }[] = [
  { id: 'BIM_3D', label: '3D 모델', description: '실시간 WebGL 뷰어 · 동적 단면 절단' },
  { id: 'DRAWING_2D', label: '2D 도면', description: '횡단면 · 종단면 · 평면 · 배근 상세' },
  { id: 'BOQ_QUANTITY', label: '수량산출', description: '콘크리트 · 거푸집 · 토공 · 철근' },
];

export function App() {
  const [project, setProject] = useState<UnderpassProject>(getDefaultUnderpassProject());
  const [activeTab, setActiveTab] = useState<ActiveTab>('BIM_3D');
  const [isSidebarOpen, setIsSidebarOpen] = useState<boolean>(true);
  const [isExportModalOpen, setIsExportModalOpen] = useState<boolean>(false);

  const activeView = OUTPUT_VIEWS.find((view) => view.id === activeTab) ?? OUTPUT_VIEWS[0];

  const handleResetProject = () => {
    setProject(getDefaultUnderpassProject());
  };

  return (
    <div className="flex flex-col w-full h-screen bg-canvas text-ink-primary font-ui select-none overflow-hidden">
      {/* 1. Global Header — 식별 정보와 주 행동(내보내기)만 둔다 */}
      <header className="h-12 px-4 flex items-center justify-between bg-surface border-b border-hairline shrink-0 z-20">
        <div className="flex items-center gap-3 min-w-0">
          <button
            onClick={() => setIsSidebarOpen((v) => !v)}
            className="h-8 w-8 flex items-center justify-center rounded-sm border border-hairline text-ink-secondary hover:text-ink-primary hover:border-strong transition"
            title={isSidebarOpen ? '입력 패널 접기' : '입력 패널 펼치기'}
            aria-label={isSidebarOpen ? '입력 패널 접기' : '입력 패널 펼치기'}
          >
            {isSidebarOpen ? <PanelLeftClose className="w-4 h-4" /> : <PanelLeftOpen className="w-4 h-4" />}
          </button>

          <h1 className="text-sm font-semibold tracking-tight whitespace-nowrap">지하차도 BIM</h1>
          <span className="hidden sm:inline text-hairline select-none">/</span>
          <span className="hidden sm:inline text-xs text-ink-muted truncate">{project.name}</span>
        </div>

        <button
          onClick={() => setIsExportModalOpen(true)}
          className="h-8 flex items-center gap-2 px-3 rounded-sm bg-ink-primary text-canvas text-xs font-medium hover:bg-ink-secondary transition"
        >
          <Download className="w-3.5 h-3.5" />
          <span>산출물 내보내기</span>
        </button>
      </header>

      {/* 2. Workspace — 입력(좌) → 결과(우) 의 단방향 흐름 */}
      <div className="flex flex-1 w-full overflow-hidden">
        {isSidebarOpen && (
          <ParameterSidebar
            project={project}
            onChange={setProject}
            onReset={handleResetProject}
          />
        )}

        <main className="flex-1 flex flex-col min-w-0 overflow-hidden">
          {/* View switcher: 탭 대신 밑줄 세그먼트 + 현재 뷰 설명 */}
          <div className="h-11 px-4 flex items-end justify-between bg-surface border-b border-hairline shrink-0">
            <nav className="flex items-stretch gap-5" aria-label="산출물 보기">
              {OUTPUT_VIEWS.map((view) => {
                const isActive = activeTab === view.id;
                return (
                  <button
                    key={view.id}
                    onClick={() => setActiveTab(view.id)}
                    aria-current={isActive ? 'page' : undefined}
                    className={`-mb-px pb-2.5 pt-1 text-[13px] border-b-2 transition ${
                      isActive
                        ? 'border-accent text-ink-primary font-semibold'
                        : 'border-transparent text-ink-muted hover:text-ink-primary font-medium'
                    }`}
                  >
                    {view.label}
                  </button>
                );
              })}
            </nav>
            <p className="hidden md:block pb-3 text-xs text-ink-muted">{activeView.description}</p>
          </div>

          <div className="flex-1 p-4 overflow-hidden">
            {activeTab === 'BIM_3D' && <BimViewer project={project} />}
            {activeTab === 'DRAWING_2D' && <DrawingViewer project={project} />}
            {activeTab === 'BOQ_QUANTITY' && <QuantityViewer project={project} />}
          </div>
        </main>
      </div>

      <ExportModal
        isOpen={isExportModalOpen}
        onClose={() => setIsExportModalOpen(false)}
        project={project}
      />
    </div>
  );
}

export default App;

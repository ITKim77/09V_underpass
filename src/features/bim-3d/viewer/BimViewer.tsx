import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { UnderpassProject } from '../../../core/types/domain';
import { buildCompleteUnderpassBim, CompleteBimModel } from '../geometry/UnderpassModelBuilder';
import { ClippingController, ClippingMode } from './ClippingController';
import { generateIfc4x3, downloadIfcFile, IfcExportResult } from '../ifc/Ifc4x3Exporter';
import { Download } from 'lucide-react';

interface BimViewerProps {
  project: UnderpassProject;
}

// 절단 모드 버튼: 선택 상태는 잉크 반전, 나머지는 헤어라인 세그먼트
const CLIP_MODES: { mode: ClippingMode; label: string; defaultOffset: number }[] = [
  { mode: 'NONE', label: '전체 3D', defaultOffset: 0 },
  { mode: 'CROSS_SECTION', label: '횡단면 Z', defaultOffset: 0 },
  { mode: 'LONGITUDINAL', label: '종단면 X', defaultOffset: 0 },
  { mode: 'TOP_DOWN', label: '평면 Y', defaultOffset: 4 },
];

export const BimViewer: React.FC<BimViewerProps> = ({ project }) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const clippingRef = useRef<ClippingController | null>(null);
  const modelRef = useRef<THREE.Group | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);

  const [clipMode, setClipMode] = useState<ClippingMode>('NONE');
  const [clipOffset, setClipOffset] = useState<number>(0);
  const [modelMeta, setModelMeta] = useState<CompleteBimModel | null>(null);
  const [ifcMeta, setIfcMeta] = useState<IfcExportResult | null>(null);

  useEffect(() => {
    if (!mountRef.current) return;
    const container = mountRef.current;
    const width = container.clientWidth || 800;
    const height = container.clientHeight || 600;

    // 1. Scene — 뷰포트는 잉크 색 스테이지 (크롬은 밝은 종이 톤)
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x15171a);
    sceneRef.current = scene;

    // 2. Camera
    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 1000);
    camera.position.set(40, 30, 60);
    cameraRef.current = camera;

    // 3. Renderer
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    rendererRef.current = renderer;
    container.replaceChildren(renderer.domElement);

    // 4. Clipping Controller
    const clipping = new ClippingController(renderer);
    clippingRef.current = clipping;

    // 5. Lights
    const hemiLight = new THREE.HemisphereLight(0xffffff, 0x2a2e34, 0.8);
    hemiLight.position.set(0, 50, 0);
    scene.add(hemiLight);

    const dirLight = new THREE.DirectionalLight(0xffffff, 1.2);
    dirLight.position.set(50, 80, 50);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.width = 2048;
    dirLight.shadow.mapSize.height = 2048;
    dirLight.shadow.camera.near = 10;
    dirLight.shadow.camera.far = 200;
    dirLight.shadow.camera.left = -60;
    dirLight.shadow.camera.right = 60;
    dirLight.shadow.camera.top = 60;
    dirLight.shadow.camera.bottom = -60;
    scene.add(dirLight);

    // 6. Grid Helper — 중심선만 액센트, 나머지는 무채색 헤어라인
    const grid = new THREE.GridHelper(200, 40, 0x4f8f8b, 0x2a2e34);
    grid.position.y = -0.01;
    scene.add(grid);

    // 7. Simple Orbit Controls (Drag to rotate)
    let isDragging = false;
    let prevMouseX = 0;
    let prevMouseY = 0;
    let phi = Math.PI / 4;
    let theta = Math.PI / 4;
    let radius = 80;

    const updateCamera = () => {
      camera.position.x = radius * Math.sin(phi) * Math.sin(theta);
      camera.position.y = radius * Math.cos(phi);
      camera.position.z = radius * Math.sin(phi) * Math.cos(theta);
      camera.lookAt(0, 2, 0);
    };
    updateCamera();

    const onMouseDown = (e: MouseEvent) => {
      isDragging = true;
      prevMouseX = e.clientX;
      prevMouseY = e.clientY;
    };
    const onMouseMove = (e: MouseEvent) => {
      if (!isDragging) return;
      const deltaX = e.clientX - prevMouseX;
      const deltaY = e.clientY - prevMouseY;
      prevMouseX = e.clientX;
      prevMouseY = e.clientY;

      theta -= deltaX * 0.008;
      phi = Math.max(0.1, Math.min(Math.PI / 2 - 0.05, phi - deltaY * 0.008));
      updateCamera();
    };
    const onMouseUp = () => {
      isDragging = false;
    };
    const onWheel = (e: WheelEvent) => {
      radius = Math.max(15, Math.min(250, radius + e.deltaY * 0.05));
      updateCamera();
    };

    container.addEventListener('mousedown', onMouseDown);
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
    container.addEventListener('wheel', onWheel, { passive: true });

    // 8. Render Loop
    let animationFrameId: number;
    const animate = () => {
      animationFrameId = requestAnimationFrame(animate);
      renderer.render(scene, camera);
    };
    animate();

    // Resize Observer
    const resizeObserver = new ResizeObserver(() => {
      if (!container || !renderer || !camera) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    resizeObserver.observe(container);

    return () => {
      cancelAnimationFrame(animationFrameId);
      resizeObserver.disconnect();
      container.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
      container.removeEventListener('wheel', onWheel);
      renderer.dispose();
      clipping.dispose();
    };
  }, []);

  // 프로젝트 제원 변경 시 3D 모델 재생성
  useEffect(() => {
    if (!sceneRef.current) return;
    const scene = sceneRef.current;

    // 기존 모델 제거
    if (modelRef.current) {
      scene.remove(modelRef.current);
    }

    // 신규 모델 빌드
    const completeBim = buildCompleteUnderpassBim(project);
    scene.add(completeBim.rootGroup);
    modelRef.current = completeBim.rootGroup;
    setModelMeta(completeBim);

    // IFC 4.3 미리 생성
    const ifc = generateIfc4x3(project);
    setIfcMeta(ifc);
  }, [project]);

  // 클리핑 변경 반영
  useEffect(() => {
    if (!clippingRef.current) return;
    clippingRef.current.setMode(clipMode, clipOffset);
  }, [clipMode, clipOffset]);

  const handleDownloadIfc = () => {
    if (ifcMeta) {
      downloadIfcFile(ifcMeta);
    }
  };

  const selectClipMode = (mode: ClippingMode, defaultOffset: number) => {
    setClipMode(mode);
    if (mode !== 'NONE') setClipOffset(defaultOffset);
  };

  return (
    <div className="relative w-full h-full min-h-[500px] rounded-sm overflow-hidden bg-stage select-none">
      {/* Three.js Canvas Container */}
      <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

      {/* 모델 요약 — 좌상단, 값은 고정폭 */}
      <div className="absolute top-4 left-4 w-64 bg-elevatedborder border-hairline rounded-sm p-4 text-xs text-ink-primary space-y-3">
        <div>
          <p className="text-[11px] text-ink-muted">3D 모델 · WebGL</p>
          <p className="mt-0.5 font-semibold text-[13px] truncate">{project.name}</p>
        </div>
        <dl className="space-y-1.5 border-t border-hairline pt-3">
          <div className="flex justify-between gap-4">
            <dt className="text-ink-secondary">암거 형식</dt>
            <dd className="font-medium">{project.boxSection.cellType === 'SINGLE' ? '1련 박스' : '2련 박스'}</dd>
          </div>
          {modelMeta && (
            <>
              <div className="flex justify-between gap-4">
                <dt className="text-ink-secondary">외곽 폭 × 고</dt>
                <dd className="num">
                  {modelMeta.derived.totalWidth} × {modelMeta.derived.totalHeight} m
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-ink-secondary">본선 연장</dt>
                <dd className="num">{project.boxLength} m</dd>
              </div>
              <div className="flex justify-between gap-4 pt-1.5 border-t border-hairline">
                <dt className="text-ink-secondary">콘크리트 체적</dt>
                <dd className="num font-semibold">{modelMeta.totalConcreteVolumeM3.toLocaleString()} m³</dd>
              </div>
            </>
          )}
        </dl>
      </div>

      {/* 단면 절단 — 하단 좌측 */}
      <div className="absolute bottom-4 left-4 w-80 bg-elevatedborder border-hairline rounded-sm p-4 text-xs text-ink-primary space-y-3">
        <p className="font-semibold text-[13px]">단면 절단</p>
        <div className="grid grid-cols-4 border border-hairline rounded-sm overflow-hidden">
          {CLIP_MODES.map((option) => {
            const isActive = clipMode === option.mode;
            return (
              <button
                key={option.mode}
                onClick={() => selectClipMode(option.mode, option.defaultOffset)}
                aria-pressed={isActive}
                className={`h-8 text-[11px] transition ${
                  isActive ? 'bg-ink-primary text-canvas font-semibold' : 'bg-elevated text-ink-secondary hover:text-ink-primary'
                }`}
              >
                {option.label}
              </button>
            );
          })}
        </div>

        {clipMode !== 'NONE' && (
          <div className="flex items-center gap-3">
            <span className="text-[11px] text-ink-secondary w-14 shrink-0">절단 위치</span>
            <input
              type="range"
              min={-50}
              max={50}
              step={0.5}
              value={clipOffset}
              onChange={(e) => setClipOffset(parseFloat(e.target.value))}
              className="flex-1 accent-accent cursor-pointer"
            />
            <span className="num w-12 text-right">{clipOffset} m</span>
          </div>
        )}
      </div>

      {/* IFC 내보내기 — 우상단 */}
      <div className="absolute top-4 right-4 flex flex-col items-end gap-2">
        <button
          onClick={handleDownloadIfc}
          className="h-9 flex items-center gap-2 px-3.5 rounded-sm bg-canvas text-ink-primary font-medium text-xs hover:bg-elevated transition"
        >
          <Download className="w-3.5 h-3.5" />
          <span>IFC 4.3 내보내기</span>
        </button>
        {ifcMeta && (
          <p className="num bg-elevated px-2.5 py-1 rounded-sm text-[11px] text-ink-secondary border border-hairline">
            IFC4X3 · {ifcMeta.entityCount}개 엔티티 · {ifcMeta.fileSizeKb} KB
          </p>
        )}
      </div>
    </div>
  );
};

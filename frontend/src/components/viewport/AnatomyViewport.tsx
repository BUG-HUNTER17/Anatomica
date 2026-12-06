import { Component, type ReactNode, Suspense, useRef } from 'react';
import * as THREE from 'three';
import { Canvas } from '@react-three/fiber';
import { Environment, GizmoHelper, GizmoViewport, Grid, Lightformer } from '@react-three/drei';
import { AlertTriangle, Crosshair, Eye, Maximize2, Minimize2, RotateCcw, Ruler, Tag } from 'lucide-react';
import { useAnatomyStore, type CameraPreset } from '../../store/useAnatomyStore';
import { AnatomyModel } from './AnatomyModel';
import { CameraRig } from './CameraRig';
import { ViewportOverlays } from './ViewportOverlays';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

class WebGLErrorBoundary extends Component<{ children: ReactNode }, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, message: error.message || 'WebGL rendering error' };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex flex-col items-center justify-center h-full bg-[#090b0e] text-slate-300 p-6 text-center">
          <AlertTriangle className="w-10 h-10 text-amber-400 mb-3" />
          <h3 className="text-sm font-semibold text-slate-100">3D Viewport Error</h3>
          <p className="text-xs text-slate-400 max-w-md mt-1">{this.state.message}</p>
        </div>
      );
    }
    return this.props.children;
  }
}

interface AnatomyViewportProps {
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
  cameraSnapshotRef: React.MutableRefObject<{
    position: [number, number, number];
    target: [number, number, number];
  }>;
}

const CAMERA_PRESETS: Array<{ id: CameraPreset; label: string }> = [
  { id: 'anterior', label: 'Ant' },
  { id: 'posterior', label: 'Post' },
  { id: 'left_lateral', label: 'L Lat' },
  { id: 'right_lateral', label: 'R Lat' },
  { id: 'superior', label: 'Sup' },
];

export function AnatomyViewport({
  isFullscreen,
  onToggleFullscreen,
  cameraSnapshotRef,
}: AnatomyViewportProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const loadingModel = useAnatomyStore((s) => s.loadingModel);
  const modelProgress = useAnatomyStore((s) => s.modelProgress);
  const modelError = useAnatomyStore((s) => s.modelError);
  const hoveredStructure = useAnatomyStore((s) => s.hoveredStructure);
  const hoveredMeshKey = useAnatomyStore((s) => s.hoveredMeshKey);
  const isolatedMeshKey = useAnatomyStore((s) => s.isolatedMeshKey);
  const hiddenMeshes = useAnatomyStore((s) => s.hiddenMeshes);
  const showLabels = useAnatomyStore((s) => s.showLabels);
  const showJointMarkers = useAnatomyStore((s) => s.showJointMarkers);
  const measurementMode = useAnatomyStore((s) => s.measurementMode);
  const measurePoints = useAnatomyStore((s) => s.measurePoints);
  const annotationMode = useAnatomyStore((s) => s.annotationMode);
  const clipping = useAnatomyStore((s) => s.clipping);

  const setCameraPreset = useAnatomyStore((s) => s.setCameraPreset);
  const resetView = useAnatomyStore((s) => s.resetView);
  const showAllMeshes = useAnatomyStore((s) => s.showAllMeshes);
  const isolateMesh = useAnatomyStore((s) => s.isolateMesh);
  const toggleLabels = useAnatomyStore((s) => s.toggleLabels);
  const toggleJointMarkers = useAnatomyStore((s) => s.toggleJointMarkers);
  const toggleMeasurementMode = useAnatomyStore((s) => s.toggleMeasurementMode);
  const toggleAnnotationMode = useAnatomyStore((s) => s.toggleAnnotationMode);

  return (
    <div ref={containerRef} className="relative w-full h-full bg-[#090b0e] select-none overflow-hidden">
      {/* Subtle radial studio backdrop glow */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 42%, rgba(56, 189, 248, 0.08) 0%, rgba(16, 20, 26, 0.4) 48%, rgba(9, 11, 14, 1) 100%)',
        }}
      />

      <WebGLErrorBoundary>
        <Canvas
          shadows
          dpr={[1, 2]}
          camera={{ position: [0, 1.05, 2.35], fov: 42, near: 0.05, far: 40 }}
          gl={{
            antialias: true,
            powerPreference: 'high-performance',
            localClippingEnabled: true,
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.08,
          }}
        >
          <color attach="background" args={['#090b0e']} />
          <ambientLight intensity={0.42} />
          <directionalLight position={[2.8, 3.8, 3.2]} intensity={1.45} color="#fff7ed" castShadow />
          <directionalLight position={[-2.6, 2.2, -2.5]} intensity={0.78} color="#93c5fd" />
          <directionalLight position={[0, -1.2, 2.4]} intensity={0.38} color="#fde8dc" />

          {/* Procedural local studio environment for moist tissue & bone specular highlights */}
          <Environment resolution={256}>
            <Lightformer form="rect" intensity={1.6} color="#fff7ed" position={[3, 4, 3]} scale={[5, 5, 1]} target={[0, 1, 0]} />
            <Lightformer form="rect" intensity={1.1} color="#bae6fd" position={[-4, 2, -2]} scale={[6, 4, 1]} target={[0, 1, 0]} />
            <Lightformer form="ring" intensity={0.7} color="#fed7aa" position={[0, 4.5, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[4, 4, 1]} />
          </Environment>

          <Grid
            position={[0, -0.002, 0]}
            args={[6, 6]}
            cellSize={0.2}
            cellThickness={0.5}
            cellColor="#1b2330"
            sectionSize={1}
            sectionThickness={1}
            sectionColor="#293548"
            fadeDistance={5}
            infiniteGrid
          />

          <Suspense fallback={null}>
            <AnatomyModel />
            <ViewportOverlays />
          </Suspense>

          <CameraRig
            onCameraSnapshot={(pos, target) => {
              cameraSnapshotRef.current = { position: pos, target };
            }}
          />

          <GizmoHelper alignment="bottom-right" margin={[64, 64]}>
            <GizmoViewport axisColors={['#ef4444', '#22c55e', '#38bdf8']} labelColor="#e2e8f0" />
          </GizmoHelper>
        </Canvas>
      </WebGLErrorBoundary>

      {/* Loading Progress Overlay */}
      {loadingModel && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-[#090b0e]/85 backdrop-blur-sm">
          <div className="w-72 rounded-lg border border-[#252d3b] bg-[#10141a] p-5 shadow-2xl">
            <div className="flex items-center justify-between text-xs font-medium text-slate-200 mb-2">
              <span>Loading Anatomical 3D Mesh Bundle</span>
              <span className="font-mono text-sky-400">{modelProgress}%</span>
            </div>
            <div className="w-full h-1.5 rounded-full bg-[#1d2430] overflow-hidden">
              <div
                className="h-full bg-sky-400 transition-all duration-150"
                style={{ width: `${Math.max(8, modelProgress)}%` }}
              />
            </div>
            <p className="mt-2.5 text-[11px] text-slate-400">
              Decoding EXT_meshopt_compression geometry (BodyParts3D / HuBMAP HRA)...
            </p>
          </div>
        </div>
      )}

      {/* Asset Error Overlay */}
      {modelError && (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-[#090b0e]/90 p-6">
          <div className="max-w-md rounded-lg border border-rose-500/40 bg-[#141115] p-5 text-center">
            <AlertTriangle className="w-8 h-8 text-rose-400 mx-auto mb-2" />
            <p className="text-sm font-semibold text-rose-200">3D Asset Load Failed</p>
            <p className="text-xs text-slate-400 mt-1">{modelError}</p>
          </div>
        </div>
      )}

      {/* Hover Anatomical HUD Badge */}
      {(hoveredStructure || hoveredMeshKey) && (
        <div className="pointer-events-none absolute top-3 left-3 z-10 rounded-md border border-[#2b374a] bg-[#10141a]/92 px-3 py-1.5 backdrop-blur-md shadow-lg">
          <div className="flex items-center gap-2">
            <span
              className="w-2 h-2 rounded-full"
              style={{ backgroundColor: hoveredStructure?.color_hex ?? '#38bdf8' }}
            />
            <span className="text-xs font-semibold text-slate-100">
              {hoveredStructure?.name ?? hoveredMeshKey}
            </span>
          </div>
          {hoveredStructure && (
            <div className="text-[10px] text-slate-400 mt-0.5 flex items-center gap-2">
              {hoveredStructure.latin_name && (
                <span className="italic text-slate-300">{hoveredStructure.latin_name}</span>
              )}
              <span className="uppercase tracking-wider text-sky-400">
                {hoveredStructure.system_id}
              </span>
            </div>
          )}
        </div>
      )}

      {/* Active Mode / Isolation / Measure Banners */}
      <div className="absolute top-3 right-3 z-10 flex flex-col items-end gap-1.5">
        {isolatedMeshKey && (
          <div className="flex items-center gap-2 rounded-md border border-sky-500/40 bg-sky-950/80 px-2.5 py-1 text-[11px] text-sky-200 backdrop-blur">
            <span>Isolated: {isolatedMeshKey}</span>
            <button
              onClick={() => isolateMesh(null)}
              className="underline hover:text-white font-medium"
            >
              Exit Isolation
            </button>
          </div>
        )}
        {hiddenMeshes.length > 0 && (
          <div className="flex items-center gap-2 rounded-md border border-[#2c3748] bg-[#10141a]/90 px-2.5 py-1 text-[11px] text-slate-300">
            <span>{hiddenMeshes.length} hidden</span>
            <button onClick={showAllMeshes} className="text-sky-400 hover:underline font-medium">
              Restore All
            </button>
          </div>
        )}
        {measurementMode && (
          <div className="rounded-md border border-teal-500/40 bg-teal-950/85 px-2.5 py-1 text-[11px] text-teal-200">
            Measure Tool: click {measurePoints.length === 0 ? 'point A' : measurePoints.length === 1 ? 'point B' : 'anywhere to restart'}
          </div>
        )}
        {annotationMode && (
          <div className="rounded-md border border-amber-500/40 bg-amber-950/85 px-2.5 py-1 text-[11px] text-amber-200">
            Annotation Pin Mode: click on any anatomical surface
          </div>
        )}
        {clipping.enabled && (
          <div className="rounded-md border border-sky-500/40 bg-[#10141a]/90 px-2.5 py-1 text-[11px] text-sky-300 font-mono">
            Section: {clipping.axis.toUpperCase()} ({clipping.offset.toFixed(2)}m)
          </div>
        )}
      </div>

      {/* Bottom Camera & Tool Dock */}
      <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-10 flex flex-wrap items-center gap-1 rounded-lg border border-[#252d3b] bg-[#10141a]/92 px-2 py-1.5 backdrop-blur-md shadow-2xl max-w-[96%]">
        <div className="flex items-center gap-0.5 pr-1.5 border-r border-[#252d3b]">
          {CAMERA_PRESETS.map((preset) => (
            <button
              key={preset.id}
              onClick={() => setCameraPreset(preset.id)}
              title={`${preset.label} anatomical view`}
              className="px-2 py-1 rounded text-[11px] font-medium text-slate-300 hover:text-white hover:bg-[#1d2430] transition-colors"
            >
              {preset.label}
            </button>
          ))}
        </div>

        <button
          onClick={toggleLabels}
          title="Toggle anatomical callout labels"
          className={`flex items-center gap-1 px-2 py-1 rounded text-[11px] font-medium transition-colors ${
            showLabels
              ? 'bg-sky-500/20 text-sky-300 border border-sky-500/40'
              : 'text-slate-300 hover:bg-[#1d2430]'
          }`}
        >
          <Tag className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Labels</span>
        </button>

        <button
          onClick={toggleJointMarkers}
          title="Toggle joint landmark markers"
          className={`flex items-center gap-1 px-2 py-1 rounded text-[11px] font-medium transition-colors ${
            showJointMarkers
              ? 'bg-amber-500/15 text-amber-300 border border-amber-500/40'
              : 'text-slate-300 hover:bg-[#1d2430]'
          }`}
        >
          <Crosshair className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Joints</span>
        </button>

        <button
          onClick={toggleMeasurementMode}
          title="Distance measurement tool (mm/cm)"
          className={`flex items-center gap-1 px-2 py-1 rounded text-[11px] font-medium transition-colors ${
            measurementMode
              ? 'bg-teal-500/20 text-teal-300 border border-teal-500/40'
              : 'text-slate-300 hover:bg-[#1d2430]'
          }`}
        >
          <Ruler className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Measure</span>
        </button>

        <button
          onClick={toggleAnnotationMode}
          title="Pin 3D annotation"
          className={`flex items-center gap-1 px-2 py-1 rounded text-[11px] font-medium transition-colors ${
            annotationMode
              ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
              : 'text-slate-300 hover:bg-[#1d2430]'
          }`}
        >
          <Eye className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Annotate</span>
        </button>

        <div className="h-4 w-px bg-[#252d3b] mx-0.5" />

        <button
          onClick={resetView}
          title="Reset camera & visibility"
          className="flex items-center gap-1 px-2 py-1 rounded text-[11px] font-medium text-slate-300 hover:text-white hover:bg-[#1d2430] transition-colors"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Reset</span>
        </button>

        <button
          onClick={onToggleFullscreen}
          title={isFullscreen ? 'Exit fullscreen' : 'Fullscreen viewport'}
          className="flex items-center gap-1 px-2 py-1 rounded text-[11px] font-medium text-slate-300 hover:text-white hover:bg-[#1d2430] transition-colors"
        >
          {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
        </button>
      </div>
    </div>
  );
}

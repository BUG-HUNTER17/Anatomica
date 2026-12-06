import { useEffect, useRef, useState } from 'react';
import {
  Activity,
  BookmarkPlus,
  HelpCircle,
  Layers,
  PanelLeft,
  PanelRight,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { anatomyApi } from '../../services/api';
import { useAnatomyStore } from '../../store/useAnatomyStore';
import type { ClippingAxis, SearchResultItem, VisualizationMode } from '../../types/anatomy';

const MODES: Array<{ id: VisualizationMode; label: string }> = [
  { id: 'full_body', label: 'Full Body' },
  { id: 'skeletal', label: 'Skeletal' },
  { id: 'muscular', label: 'Muscular' },
  { id: 'nervous', label: 'Nervous' },
  { id: 'organ', label: 'Organs' },
  { id: 'vascular', label: 'Vascular' },
  { id: 'layer', label: 'Layers' },
  { id: 'sectional', label: 'Sectional' },
  { id: 'exploded', label: 'Exploded' },
  { id: 'microscopic', label: 'Microscopic' },
];

const QUICK_SUGGESTIONS = ['Femur', 'Biceps Brachii', 'Brachial Plexus', 'Alveoli', 'Rotator Cuff', 'Heart'];

interface TopNavProps {
  leftOpen: boolean;
  rightOpen: boolean;
  onToggleLeft: () => void;
  onToggleRight: () => void;
  onOpenHelp: () => void;
  cameraSnapshotRef: React.MutableRefObject<{
    position: [number, number, number];
    target: [number, number, number];
  }>;
}

export function TopNav({
  leftOpen,
  rightOpen,
  onToggleLeft,
  onToggleRight,
  onOpenHelp,
  cameraSnapshotRef,
}: TopNavProps) {
  const sex = useAnatomyStore((s) => s.sex);
  const visualizationMode = useAnatomyStore((s) => s.visualizationMode);
  const renderingStyle = useAnatomyStore((s) => s.renderingStyle);
  const explodeFactor = useAnatomyStore((s) => s.explodeFactor);
  const layerDepthMin = useAnatomyStore((s) => s.layerDepthMin);
  const clipping = useAnatomyStore((s) => s.clipping);
  const backendOnline = useAnatomyStore((s) => s.backendOnline);

  const setSex = useAnatomyStore((s) => s.setSex);
  const setVisualizationMode = useAnatomyStore((s) => s.setVisualizationMode);
  const setRenderingStyle = useAnatomyStore((s) => s.setRenderingStyle);
  const setExplodeFactor = useAnatomyStore((s) => s.setExplodeFactor);
  const setLayerDepthMin = useAnatomyStore((s) => s.setLayerDepthMin);
  const setClipping = useAnatomyStore((s) => s.setClipping);
  const selectStructureById = useAnatomyStore((s) => s.selectStructureById);
  const saveCurrentView = useAnatomyStore((s) => s.saveCurrentView);

  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResultItem[]>([]);
  const [searchFocused, setSearchFocused] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [viewName, setViewName] = useState('');
  const searchBoxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (searchBoxRef.current && !searchBoxRef.current.contains(e.target as Node)) {
        setSearchFocused(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed) {
      setResults([]);
      return;
    }
    const timer = setTimeout(async () => {
      try {
        const items = await anatomyApi.searchStructures(trimmed, sex);
        setResults(items);
      } catch {
        setResults([]);
      }
    }, 120);
    return () => clearTimeout(timer);
  }, [query, sex]);

  const handlePickResult = async (id: string) => {
    setSearchFocused(false);
    await selectStructureById(id, true);
  };

  const handleSaveView = async (e: React.FormEvent) => {
    e.preventDefault();
    const label = viewName.trim() || `${visualizationMode} view`;
    await saveCurrentView(label, cameraSnapshotRef.current.position, cameraSnapshotRef.current.target);
    setViewName('');
    setSettingsOpen(false);
  };

  return (
    <header className="relative z-30 flex items-center justify-between gap-2 h-13 px-3 py-2 bg-[#10141a] border-b border-[#252d3b]">
      {/* Brand + Sidebar toggle */}
      <div className="flex items-center gap-2.5 min-w-0">
        <button
          onClick={onToggleLeft}
          title={leftOpen ? 'Collapse left sidebar' : 'Expand left sidebar'}
          className="p-1.5 rounded border border-[#252d3b] bg-[#161b23] text-slate-300 hover:text-white hover:border-[#364359]"
        >
          <PanelLeft className="w-4 h-4" />
        </button>

        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded bg-sky-500/15 border border-sky-400/40 flex items-center justify-center text-sky-400">
            <Activity className="w-4 h-4" />
          </div>
          <div className="leading-tight hidden sm:block">
            <div className="text-xs font-bold tracking-wider text-slate-100">
              ANATOMICA <span className="text-sky-400">3D</span>
            </div>
            <div className="text-[10px] text-slate-400 flex items-center gap-1.5">
              <span>Digital Anatomy Lab</span>
              <span
                className={`inline-block w-1.5 h-1.5 rounded-full ${
                  backendOnline ? 'bg-emerald-400' : 'bg-amber-400'
                }`}
                title={backendOnline ? 'FastAPI Connected' : 'Local Dataset Mode'}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Global Anatomical Search */}
      <div ref={searchBoxRef} className="relative flex-1 max-w-md mx-2">
        <div className="flex items-center rounded-md border border-[#252d3b] bg-[#090b0e] px-2.5 py-1.5 focus-within:border-sky-400/70 transition-colors">
          <Search className="w-3.5 h-3.5 text-slate-400 mr-2 shrink-0" />
          <input
            type="text"
            value={query}
            onFocus={() => setSearchFocused(true)}
            onChange={(e) => {
              setQuery(e.target.value);
              setSearchFocused(true);
            }}
            placeholder="Search structures, Latin names, plexuses, regions..."
            className="w-full bg-transparent text-xs text-slate-100 placeholder-slate-500 focus:outline-none"
          />
          {query && (
            <button
              onClick={() => {
                setQuery('');
                setResults([]);
              }}
              className="text-slate-400 hover:text-slate-200 ml-1"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {searchFocused && (
          <div className="absolute left-0 right-0 mt-1.5 rounded-lg border border-[#2a3444] bg-[#10141a] shadow-2xl overflow-hidden max-h-80 overflow-y-auto z-40">
            {!query.trim() ? (
              <div className="p-2.5">
                <div className="text-[10px] uppercase tracking-wider text-slate-400 mb-1.5 px-1">
                  Suggested Anatomical Queries
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {QUICK_SUGGESTIONS.map((s) => (
                    <button
                      key={s}
                      onClick={() => setQuery(s)}
                      className="px-2 py-1 rounded bg-[#161b23] border border-[#252d3b] text-[11px] text-slate-300 hover:border-sky-400/60 hover:text-sky-300"
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            ) : results.length === 0 ? (
              <div className="p-3 text-xs text-slate-400">No anatomical structures found for &ldquo;{query}&rdquo;.</div>
            ) : (
              <div className="divide-y divide-[#1c222d]">
                {results.map((item) => (
                  <button
                    key={item.id}
                    onClick={() => void handlePickResult(item.id)}
                    className="w-full text-left px-3 py-2 hover:bg-[#18202c] flex items-center justify-between gap-2 transition-colors"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-medium text-slate-100 truncate">
                        {item.name}
                        {item.latin_name && (
                          <span className="ml-1.5 text-[11px] italic text-slate-400">
                            ({item.latin_name})
                          </span>
                        )}
                      </div>
                      <div className="text-[10px] text-slate-400 truncate mt-0.5">
                        {item.system_name} · {item.region_name}
                      </div>
                    </div>
                    <span className="shrink-0 text-[10px] px-1.5 py-0.5 rounded bg-[#1d2430] text-sky-300 border border-[#2c3748]">
                      {item.has_dedicated_mesh ? '3D Mesh' : item.detail_level}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Mode, Model Switch, Settings & Help */}
      <div className="flex items-center gap-1.5">
        {/* Sex / Model Selector */}
        <div className="hidden md:flex items-center rounded border border-[#252d3b] bg-[#090b0e] p-0.5 text-[11px]">
          <button
            onClick={() => void setSex('male')}
            className={`px-2 py-1 rounded transition-colors ${
              sex === 'male' ? 'bg-sky-500/20 text-sky-300 font-medium' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Male
          </button>
          <button
            onClick={() => void setSex('female')}
            className={`px-2 py-1 rounded transition-colors ${
              sex === 'female' ? 'bg-sky-500/20 text-sky-300 font-medium' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Female
          </button>
        </div>

        {/* Visualization Mode Selector */}
        <div className="hidden lg:flex items-center gap-1">
          <Layers className="w-3.5 h-3.5 text-slate-400 ml-1" />
          <select
            aria-label="Visualization Mode"
            value={visualizationMode}
            onChange={(e) => setVisualizationMode(e.target.value as VisualizationMode)}
            className="rounded border border-[#252d3b] bg-[#090b0e] px-2 py-1 text-xs text-slate-200 focus:outline-none focus:border-sky-400"
          >
            {MODES.map((m) => (
              <option key={m.id} value={m.id}>
                {m.label} Mode
              </option>
            ))}
          </select>
        </div>

        {/* Visualization Controls Popover */}
        <div className="relative">
          <button
            onClick={() => setSettingsOpen((o) => !o)}
            title="Visualization Settings (Explode, Dissection Layers, Sectional Planes)"
            className={`flex items-center gap-1 px-2 py-1.5 rounded border text-xs transition-colors ${
              settingsOpen || clipping.enabled || explodeFactor > 0 || layerDepthMin > 0
                ? 'border-sky-500/50 bg-sky-500/15 text-sky-300'
                : 'border-[#252d3b] bg-[#161b23] text-slate-300 hover:text-white'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span className="hidden xl:inline">Dissection</span>
          </button>

          {settingsOpen && (
            <div className="absolute right-0 mt-2 w-72 rounded-lg border border-[#2a3444] bg-[#10141a] p-3.5 shadow-2xl z-40 space-y-3.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-100">Dissection & Section Controls</span>
                <button onClick={() => setSettingsOpen(false)} className="text-slate-400 hover:text-white">
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Tissue Shading Style */}
              <div>
                <div className="text-[11px] text-slate-300 mb-1">Surface Shading</div>
                <div className="grid grid-cols-2 gap-1 text-[11px]">
                  <button
                    onClick={() => setRenderingStyle('realistic')}
                    className={`py-1 rounded border transition-colors ${
                      renderingStyle === 'realistic'
                        ? 'border-sky-400 bg-sky-500/20 text-sky-200 font-medium'
                        : 'border-[#252d3b] bg-[#161b23] text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    Realistic Tissue
                  </button>
                  <button
                    onClick={() => setRenderingStyle('schematic')}
                    className={`py-1 rounded border transition-colors ${
                      renderingStyle === 'schematic'
                        ? 'border-sky-400 bg-sky-500/20 text-sky-200 font-medium'
                        : 'border-[#252d3b] bg-[#161b23] text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    Atlas Schematic
                  </button>
                </div>
              </div>

              {/* Mobile sex switch */}
              <div className="flex md:hidden items-center justify-between text-xs">
                <span className="text-slate-300">Model</span>
                <div className="flex gap-1">
                  <button
                    onClick={() => void setSex('male')}
                    className={`px-2 py-0.5 rounded border ${sex === 'male' ? 'border-sky-400 text-sky-300' : 'border-[#252d3b] text-slate-400'}`}
                  >
                    Male
                  </button>
                  <button
                    onClick={() => void setSex('female')}
                    className={`px-2 py-0.5 rounded border ${sex === 'female' ? 'border-sky-400 text-sky-300' : 'border-[#252d3b] text-slate-400'}`}
                  >
                    Female
                  </button>
                </div>
              </div>

              {/* Layer Peel Slider */}
              <div>
                <div className="flex justify-between text-[11px] mb-1">
                  <span className="text-slate-300">Layer Peel Depth</span>
                  <span className="font-mono text-sky-400">L{layerDepthMin}</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={4}
                  step={1}
                  value={layerDepthMin}
                  onChange={(e) => setLayerDepthMin(Number(e.target.value))}
                  className="w-full accent-sky-400"
                />
                <div className="flex justify-between text-[10px] text-slate-500">
                  <span>Skin</span>
                  <span>Muscles</span>
                  <span>Bones</span>
                  <span>Organs</span>
                  <span>Core</span>
                </div>
              </div>

              {/* Exploded View Slider */}
              <div>
                <div className="flex justify-between text-[11px] mb-1">
                  <span className="text-slate-300">Exploded Separation</span>
                  <span className="font-mono text-sky-400">{Math.round(explodeFactor * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={explodeFactor}
                  onChange={(e) => setExplodeFactor(Number(e.target.value))}
                  className="w-full accent-sky-400"
                />
              </div>

              {/* Sectional Clipping Plane */}
              <div className="pt-2 border-t border-[#222936] space-y-2">
                <label className="flex items-center justify-between text-xs cursor-pointer">
                  <span className="text-slate-200 font-medium">Sectional Clipping Plane</span>
                  <input
                    type="checkbox"
                    checked={clipping.enabled}
                    onChange={(e) => setClipping({ enabled: e.target.checked })}
                    className="accent-sky-400"
                  />
                </label>

                {clipping.enabled && (
                  <>
                    <div className="grid grid-cols-3 gap-1 text-[11px]">
                      {(['sagittal', 'coronal', 'transverse'] as ClippingAxis[]).map((axis) => (
                        <button
                          key={axis}
                          onClick={() => setClipping({ axis, offset: axis === 'transverse' ? 0.95 : 0 })}
                          className={`py-1 rounded border capitalize ${
                            clipping.axis === axis
                              ? 'border-sky-400 bg-sky-500/20 text-sky-300'
                              : 'border-[#252d3b] bg-[#161b23] text-slate-400'
                          }`}
                        >
                          {axis}
                        </button>
                      ))}
                    </div>
                    <div>
                      <div className="flex justify-between text-[10px] text-slate-400 mb-1">
                        <span>Plane Offset</span>
                        <span className="font-mono">{clipping.offset.toFixed(2)} m</span>
                      </div>
                      <input
                        type="range"
                        min={clipping.axis === 'transverse' ? 0.05 : -0.35}
                        max={clipping.axis === 'transverse' ? 1.72 : 0.35}
                        step={0.01}
                        value={clipping.offset}
                        onChange={(e) => setClipping({ offset: Number(e.target.value) })}
                        className="w-full accent-sky-400"
                      />
                    </div>
                    <label className="flex items-center gap-2 text-[11px] text-slate-300 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={clipping.flipped}
                        onChange={(e) => setClipping({ flipped: e.target.checked })}
                        className="accent-sky-400"
                      />
                      Invert slice side
                    </label>
                  </>
                )}
              </div>

              {/* Save Dissection View */}
              <form onSubmit={handleSaveView} className="pt-2 border-t border-[#222936] flex gap-1.5">
                <input
                  type="text"
                  value={viewName}
                  onChange={(e) => setViewName(e.target.value)}
                  placeholder="Save current view name..."
                  className="flex-1 rounded border border-[#252d3b] bg-[#090b0e] px-2 py-1 text-[11px] text-slate-100 focus:outline-none focus:border-sky-400"
                />
                <button
                  type="submit"
                  className="px-2 py-1 rounded bg-sky-500/20 border border-sky-400/50 text-sky-300 hover:bg-sky-500/30"
                  title="Save camera & layer state"
                >
                  <BookmarkPlus className="w-3.5 h-3.5" />
                </button>
              </form>
            </div>
          )}
        </div>

        <button
          onClick={onOpenHelp}
          title="Documentation, Controls & Asset Licensing"
          className="p-1.5 rounded border border-[#252d3b] bg-[#161b23] text-slate-300 hover:text-white hover:border-[#364359]"
        >
          <HelpCircle className="w-4 h-4" />
        </button>

        <button
          onClick={onToggleRight}
          title={rightOpen ? 'Collapse inspector sidebar' : 'Expand inspector sidebar'}
          className="p-1.5 rounded border border-[#252d3b] bg-[#161b23] text-slate-300 hover:text-white hover:border-[#364359]"
        >
          <PanelRight className="w-4 h-4" />
        </button>
      </div>
    </header>
  );
}

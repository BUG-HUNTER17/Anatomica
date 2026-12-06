import { useState } from 'react';
import {
  Bookmark,
  ChevronDown,
  ChevronRight,
  Compass,
  Eye,
  EyeOff,
  FolderTree,
  Layers,
  MapPin,
  Trash2,
} from 'lucide-react';
import { useAnatomyStore } from '../../store/useAnatomyStore';
import type { StructureTreeNode } from '../../types/anatomy';

type LeftTab = 'explorer' | 'systems' | 'bookmarks';

function TreeBranch({ node, depth = 0 }: { node: StructureTreeNode; depth?: number }) {
  const [expanded, setExpanded] = useState(depth < 1);
  const selectedStructure = useAnatomyStore((s) => s.selectedStructure);
  const selectStructureById = useAnatomyStore((s) => s.selectStructureById);

  const hasChildren = node.children.length > 0;
  const isSelected = selectedStructure?.id === node.id;

  return (
    <div>
      <div
        className={`flex items-center gap-1 py-1 px-1.5 rounded text-xs cursor-pointer transition-colors ${
          isSelected
            ? 'bg-sky-500/20 text-sky-200 border border-sky-500/40'
            : 'text-slate-300 hover:bg-[#1a212d] hover:text-white'
        }`}
        style={{ paddingLeft: `${depth * 12 + 6}px` }}
      >
        {hasChildren ? (
          <button
            onClick={(e) => {
              e.stopPropagation();
              setExpanded((v) => !v);
            }}
            className="p-0.5 text-slate-400 hover:text-slate-100"
          >
            {expanded ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
          </button>
        ) : (
          <span className="w-4 inline-block shrink-0" />
        )}
        <button
          onClick={() => void selectStructureById(node.id, true)}
          className="flex-1 text-left truncate flex items-center justify-between gap-1.5"
        >
          <span className="truncate">{node.name}</span>
          {!node.has_dedicated_mesh && node.detail_level !== 'organism' && node.detail_level !== 'region_group' && (
            <span className="text-[9px] px-1 rounded bg-[#222b3a] text-slate-400 shrink-0">
              {node.detail_level === 'microscopic' ? 'Micro' : 'Sub'}
            </span>
          )}
        </button>
      </div>
      {hasChildren && expanded && (
        <div>
          {node.children.map((child) => (
            <TreeBranch key={child.id} node={child} depth={depth + 1} />
          ))}
        </div>
      )}
    </div>
  );
}

export function LeftSidebar() {
  const [activeTab, setActiveTab] = useState<LeftTab>('systems');

  const systems = useAnatomyStore((s) => s.systems);
  const regions = useAnatomyStore((s) => s.regions);
  const structureTree = useAnatomyStore((s) => s.structureTree);
  const visibleSystems = useAnatomyStore((s) => s.visibleSystems);
  const systemOpacities = useAnatomyStore((s) => s.systemOpacities);
  const selectedRegionId = useAnatomyStore((s) => s.selectedRegionId);
  const bookmarks = useAnatomyStore((s) => s.bookmarks);
  const annotations = useAnatomyStore((s) => s.annotations);
  const savedViews = useAnatomyStore((s) => s.savedViews);

  const toggleSystem = useAnatomyStore((s) => s.toggleSystem);
  const setSystemOpacity = useAnatomyStore((s) => s.setSystemOpacity);
  const setSystemVisibility = useAnatomyStore((s) => s.setSystemVisibility);
  const selectRegion = useAnatomyStore((s) => s.selectRegion);
  const selectStructureById = useAnatomyStore((s) => s.selectStructureById);
  const removeBookmark = useAnatomyStore((s) => s.removeBookmark);
  const removeAnnotation = useAnatomyStore((s) => s.removeAnnotation);
  const applySavedView = useAnatomyStore((s) => s.applySavedView);

  return (
    <aside className="w-72 shrink-0 h-full bg-[#10141a] border-r border-[#252d3b] flex flex-col overflow-hidden">
      {/* Tabs */}
      <div className="grid grid-cols-3 border-b border-[#252d3b] bg-[#0c1015] text-[11px] font-medium">
        <button
          onClick={() => setActiveTab('systems')}
          className={`flex items-center justify-center gap-1 py-2.5 border-b-2 transition-colors ${
            activeTab === 'systems'
              ? 'border-sky-400 text-sky-300 bg-[#10141a]'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <Layers className="w-3.5 h-3.5" />
          <span>Systems</span>
        </button>
        <button
          onClick={() => setActiveTab('explorer')}
          className={`flex items-center justify-center gap-1 py-2.5 border-b-2 transition-colors ${
            activeTab === 'explorer'
              ? 'border-sky-400 text-sky-300 bg-[#10141a]'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <FolderTree className="w-3.5 h-3.5" />
          <span>Explorer</span>
        </button>
        <button
          onClick={() => setActiveTab('bookmarks')}
          className={`flex items-center justify-center gap-1 py-2.5 border-b-2 transition-colors ${
            activeTab === 'bookmarks'
              ? 'border-sky-400 text-sky-300 bg-[#10141a]'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <Bookmark className="w-3.5 h-3.5" />
          <span>Saved</span>
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-4">
        {activeTab === 'systems' && (
          <>
            <div>
              <div className="flex items-center justify-between mb-2">
                <h2 className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  12 Anatomical Systems
                </h2>
                <div className="flex gap-1.5 text-[10px]">
                  <button
                    onClick={() => systems.forEach((sys) => setSystemVisibility(sys.id, true))}
                    className="text-sky-400 hover:underline"
                  >
                    All On
                  </button>
                  <span className="text-slate-600">/</span>
                  <button
                    onClick={() =>
                      systems.forEach((sys) => setSystemVisibility(sys.id, sys.id === 'skeletal'))
                    }
                    className="text-slate-400 hover:text-slate-200"
                  >
                    Bones Only
                  </button>
                </div>
              </div>

              <div className="space-y-2">
                {systems.map((sys) => {
                  const isVisible = visibleSystems[sys.id] ?? true;
                  const opacity = systemOpacities[sys.id] ?? 1;
                  return (
                    <div
                      key={sys.id}
                      className="rounded-md border border-[#222a37] bg-[#141922] p-2 space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className="w-2.5 h-2.5 rounded-full shrink-0"
                            style={{ backgroundColor: sys.accent_color }}
                          />
                          <span className="text-xs font-medium text-slate-200 truncate">
                            {sys.name}
                          </span>
                        </div>
                        <button
                          onClick={() => toggleSystem(sys.id)}
                          aria-label={`Toggle ${sys.name}`}
                          className={`p-1 rounded transition-colors ${
                            isVisible
                              ? 'text-sky-300 bg-sky-500/15 hover:bg-sky-500/25'
                              : 'text-slate-500 bg-[#1a202c] hover:text-slate-300'
                          }`}
                        >
                          {isVisible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                        </button>
                      </div>

                      {isVisible && (
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] text-slate-500 w-10">Opacity</span>
                          <input
                            type="range"
                            min={0.05}
                            max={1}
                            step={0.05}
                            value={opacity}
                            onChange={(e) => setSystemOpacity(sys.id, Number(e.target.value))}
                            className="flex-1 h-1 accent-sky-400"
                          />
                          <span className="text-[10px] font-mono text-slate-400 w-7 text-right">
                            {Math.round(opacity * 100)}%
                          </span>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Primary 18 Body Regions Quick Navigator */}
            <div className="pt-2 border-t border-[#222a37]">
              <h2 className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-2 flex items-center gap-1.5">
                <Compass className="w-3.5 h-3.5 text-sky-400" />
                <span>18 Body Regions</span>
              </h2>
              <div className="grid grid-cols-1 gap-1">
                {regions.map((region) => (
                  <button
                    key={region.id}
                    onClick={() => selectRegion(region.id)}
                    className={`text-left px-2.5 py-1.5 rounded text-xs transition-colors flex items-center justify-between ${
                      selectedRegionId === region.id
                        ? 'bg-sky-500/20 text-sky-200 border border-sky-500/40'
                        : 'text-slate-300 hover:bg-[#1a212d] hover:text-white'
                    }`}
                  >
                    <span className="truncate">{region.name}</span>
                    <ChevronRight className="w-3 h-3 text-slate-500 shrink-0" />
                  </button>
                ))}
              </div>
            </div>
          </>
        )}

        {activeTab === 'explorer' && (
          <div>
            <h2 className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-2">
              Anatomical Hierarchy
            </h2>
            <p className="text-[11px] text-slate-400 mb-2.5">
              Expand limbs, organs, and subdivisions down to microscopic units.
            </p>
            <div className="space-y-0.5">
              {structureTree.map((root) => (
                <TreeBranch key={root.id} node={root} />
              ))}
            </div>
          </div>
        )}

        {activeTab === 'bookmarks' && (
          <div className="space-y-4">
            <div>
              <h3 className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-2">
                Bookmarked Structures ({bookmarks.length})
              </h3>
              {bookmarks.length === 0 ? (
                <p className="text-xs text-slate-500">Select a structure and click Bookmark to save it here.</p>
              ) : (
                <div className="space-y-1.5">
                  {bookmarks.map((b) => (
                    <div
                      key={b.id}
                      className="flex items-center justify-between gap-2 rounded border border-[#222a37] bg-[#141922] px-2.5 py-2"
                    >
                      <button
                        onClick={() => void selectStructureById(b.structure_id, true)}
                        className="text-left min-w-0 flex-1"
                      >
                        <div className="text-xs font-medium text-slate-200 truncate hover:text-sky-300">
                          {b.label}
                        </div>
                        {b.notes && <div className="text-[10px] text-slate-400 truncate">{b.notes}</div>}
                      </button>
                      <button
                        onClick={() => void removeBookmark(b.id)}
                        className="text-slate-500 hover:text-rose-400 p-1"
                        title="Remove bookmark"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="pt-2 border-t border-[#222a37]">
              <h3 className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-2">
                3D Surface Annotations ({annotations.length})
              </h3>
              {annotations.length === 0 ? (
                <p className="text-xs text-slate-500">Use Annotate in the viewport dock to pin 3D notes.</p>
              ) : (
                <div className="space-y-1.5">
                  {annotations.map((ann) => (
                    <div
                      key={ann.id}
                      className="flex items-start justify-between gap-2 rounded border border-[#222a37] bg-[#141922] px-2.5 py-2"
                    >
                      <button
                        onClick={() => void selectStructureById(ann.structure_id, true)}
                        className="text-left min-w-0 flex-1"
                      >
                        <div className="text-xs font-medium text-amber-300 flex items-center gap-1 truncate">
                          <MapPin className="w-3 h-3 shrink-0" />
                          <span className="truncate">{ann.title}</span>
                        </div>
                        <div className="text-[10px] text-slate-400 line-clamp-2 mt-0.5">{ann.body}</div>
                      </button>
                      <button
                        onClick={() => void removeAnnotation(ann.id)}
                        className="text-slate-500 hover:text-rose-400 p-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="pt-2 border-t border-[#222a37]">
              <h3 className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-2">
                Saved Exploration Views ({savedViews.length})
              </h3>
              {savedViews.length === 0 ? (
                <p className="text-xs text-slate-500">Save custom camera & dissection presets from Dissection settings.</p>
              ) : (
                <div className="space-y-1.5">
                  {savedViews.map((v) => (
                    <button
                      key={v.id}
                      onClick={() => applySavedView(v)}
                      className="w-full text-left rounded border border-[#222a37] bg-[#141922] hover:border-sky-500/40 px-2.5 py-2"
                    >
                      <div className="text-xs font-medium text-slate-200">{v.name}</div>
                      <div className="text-[10px] text-slate-400 capitalize">
                        {v.visualization_mode.replace('_', ' ')} · {v.sex_variant}
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}

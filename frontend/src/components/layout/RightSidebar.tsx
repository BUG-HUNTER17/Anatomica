import {
  AlertCircle,
  Bookmark,
  CheckCircle2,
  ChevronRight,
  Crosshair,
  EyeOff,
  Focus,
  GitBranch,
  HeartPulse,
  Info,
  Sparkles,
} from 'lucide-react';
import { useAnatomyStore } from '../../store/useAnatomyStore';

function DetailListSection({ title, items }: { title: string; items: string[] }) {
  if (!items || items.length === 0) return null;
  return (
    <div>
      <h4 className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1">
        {title}
      </h4>
      <ul className="space-y-1">
        {items.map((item, idx) => (
          <li key={idx} className="text-xs text-slate-200 flex items-start gap-1.5">
            <span className="text-sky-400 mt-0.5">•</span>
            <span>{item}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function RightSidebar() {
  const selected = useAnatomyStore((s) => s.selectedStructure);
  const isolatedMeshKey = useAnatomyStore((s) => s.isolatedMeshKey);
  const meshSpatialMap = useAnatomyStore((s) => s.meshSpatialMap);
  const meshOpacities = useAnatomyStore((s) => s.meshOpacities);
  const systemOpacities = useAnatomyStore((s) => s.systemOpacities);

  const selectStructureById = useAnatomyStore((s) => s.selectStructureById);
  const isolateMesh = useAnatomyStore((s) => s.isolateMesh);
  const hideMesh = useAnatomyStore((s) => s.hideMesh);
  const setMeshOpacity = useAnatomyStore((s) => s.setMeshOpacity);
  const addBookmark = useAnatomyStore((s) => s.addBookmark);
  const clearSelection = useAnatomyStore((s) => s.clearSelection);

  if (!selected) {
    return (
      <aside className="w-80 shrink-0 h-full bg-[#10141a] border-l border-[#252d3b] p-5 flex flex-col justify-center items-center text-center">
        <div className="w-11 h-11 rounded-full bg-[#161b23] border border-[#252d3b] flex items-center justify-center text-sky-400 mb-3">
          <Info className="w-5 h-5" />
        </div>
        <h3 className="text-sm font-semibold text-slate-100">Anatomical Inspector</h3>
        <p className="text-xs text-slate-400 mt-1.5 leading-relaxed max-w-[230px]">
          Click any anatomical structure on the 3D human body, choose a body region, or search above to inspect origins, insertions, innervation, and deeper subdivisions.
        </p>
        <div className="mt-5 w-full space-y-1.5 text-left">
          <div className="text-[10px] uppercase tracking-wider text-slate-500">Quick Entry Points</div>
          {[
            { id: 'deltoid_l', label: 'Deltoid (Shoulder) (L)' },
            { id: 'muscle_biceps_brachii_l', label: 'Biceps Brachii (Left)' },
            { id: 'heart', label: 'Heart & Chambers' },
            { id: 'radial_head_articular_surface_l', label: 'Radial Head Articular Surface' },
          ].map((quick) => (
            <button
              key={quick.id}
              onClick={() => void selectStructureById(quick.id, true)}
              className="w-full px-2.5 py-1.5 rounded border border-[#222a37] bg-[#141922] hover:border-sky-500/40 text-xs text-slate-300 hover:text-sky-200 flex items-center justify-between"
            >
              <span>{quick.label}</span>
              <ChevronRight className="w-3.5 h-3.5 text-slate-500" />
            </button>
          ))}
        </div>
      </aside>
    );
  }

  const effectiveMeshKey = selected.mesh_key ?? selected.proxy_mesh_key ?? null;
  const spatial = effectiveMeshKey ? meshSpatialMap[effectiveMeshKey] : undefined;
  const isIsolated = effectiveMeshKey !== null && isolatedMeshKey === effectiveMeshKey;
  const currentOpacity =
    effectiveMeshKey && meshOpacities[effectiveMeshKey] !== undefined
      ? meshOpacities[effectiveMeshKey]
      : systemOpacities[selected.system_id] ?? 1.0;

  return (
    <aside className="w-80 lg:w-96 shrink-0 h-full bg-[#10141a] border-l border-[#252d3b] flex flex-col overflow-hidden">
      {/* Header */}
      <div className="p-3.5 border-b border-[#252d3b] bg-[#0d1117]">
        {/* Hierarchical Breadcrumb */}
        {selected.ancestors.length > 0 && (
          <div className="flex flex-wrap items-center gap-1 text-[10px] text-slate-400 mb-2">
            {selected.ancestors.map((anc) => (
              <span key={anc.id} className="inline-flex items-center gap-1">
                <button
                  onClick={() => void selectStructureById(anc.id, true)}
                  className="hover:text-sky-300 underline-offset-2 hover:underline"
                >
                  {anc.name}
                </button>
                <ChevronRight className="w-2.5 h-2.5 text-slate-600" />
              </span>
            ))}
          </div>
        )}

        <div className="flex items-start justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-slate-100 leading-snug">{selected.name}</h2>
            {selected.latin_name && (
              <p className="text-xs italic text-slate-400 mt-0.5">{selected.latin_name}</p>
            )}
          </div>
          <button
            onClick={clearSelection}
            className="text-[11px] text-slate-400 hover:text-slate-200 px-1.5 py-0.5 rounded border border-[#252d3b]"
          >
            Close
          </button>
        </div>

        <div className="flex flex-wrap gap-1.5 mt-2.5">
          <span className="px-2 py-0.5 rounded text-[10px] font-medium bg-sky-500/15 text-sky-300 border border-sky-500/30">
            {selected.system?.name ?? selected.system_id}
          </span>
          <span className="px-2 py-0.5 rounded text-[10px] font-medium bg-[#18202c] text-slate-300 border border-[#283244]">
            {selected.region?.name ?? selected.region_id}
          </span>
          <span className="px-2 py-0.5 rounded text-[10px] bg-[#18202c] text-slate-400 border border-[#283244]">
            {selected.classification}
          </span>
        </div>

        {/* Action Controls */}
        <div className="grid grid-cols-4 gap-1.5 mt-3">
          <button
            onClick={() => void selectStructureById(selected.id, true)}
            className="flex items-center justify-center gap-1 py-1.5 rounded bg-[#161b23] border border-[#252d3b] hover:border-sky-400/50 text-[11px] text-slate-200"
            title="Re-center camera on structure"
          >
            <Focus className="w-3.5 h-3.5 text-sky-400" />
            <span>Focus</span>
          </button>

          <button
            disabled={!effectiveMeshKey}
            onClick={() => isolateMesh(isIsolated ? null : effectiveMeshKey)}
            className={`flex items-center justify-center gap-1 py-1.5 rounded border text-[11px] transition-colors ${
              isIsolated
                ? 'bg-sky-500/20 border-sky-400 text-sky-200'
                : 'bg-[#161b23] border-[#252d3b] hover:border-sky-400/50 text-slate-200 disabled:opacity-40'
            }`}
          >
            <Crosshair className="w-3.5 h-3.5" />
            <span>{isIsolated ? 'Unisolate' : 'Isolate'}</span>
          </button>

          <button
            disabled={!effectiveMeshKey}
            onClick={() => effectiveMeshKey && hideMesh(effectiveMeshKey)}
            className="flex items-center justify-center gap-1 py-1.5 rounded bg-[#161b23] border border-[#252d3b] hover:border-rose-400/50 text-[11px] text-slate-200 disabled:opacity-40"
          >
            <EyeOff className="w-3.5 h-3.5" />
            <span>Hide</span>
          </button>

          <button
            onClick={() => void addBookmark(selected.id, selected.name, selected.classification)}
            className="flex items-center justify-center gap-1 py-1.5 rounded bg-[#161b23] border border-[#252d3b] hover:border-amber-400/50 text-[11px] text-slate-200"
          >
            <Bookmark className="w-3.5 h-3.5 text-amber-400" />
            <span>Save</span>
          </button>
        </div>

        {effectiveMeshKey && (
          <div className="mt-2.5 flex items-center gap-2">
            <span className="text-[10px] text-slate-400">Structure Opacity</span>
            <input
              type="range"
              min={0.08}
              max={1}
              step={0.04}
              value={currentOpacity}
              onChange={(e) => setMeshOpacity(effectiveMeshKey, Number(e.target.value))}
              className="flex-1 h-1 accent-sky-400"
            />
            <span className="text-[10px] font-mono text-slate-300 w-8 text-right">
              {Math.round(currentOpacity * 100)}%
            </span>
          </div>
        )}
      </div>

      {/* Scrollable Metadata */}
      <div className="flex-1 overflow-y-auto p-3.5 space-y-4">
        {/* Truthful 3D Asset Provenance & Detail Resolution Box */}
        <div
          className={`rounded-md border p-2.5 text-[11px] ${
            selected.has_dedicated_mesh
              ? 'border-emerald-500/30 bg-emerald-950/20 text-emerald-200'
              : 'border-amber-500/30 bg-amber-950/20 text-amber-200'
          }`}
        >
          <div className="flex items-center gap-1.5 font-semibold">
            {selected.has_dedicated_mesh ? (
              <>
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                <span>Dedicated 3D Anatomical Mesh</span>
              </>
            ) : (
              <>
                <AlertCircle className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                <span>Parent Proxy Highlight ({selected.detail_level})</span>
              </>
            )}
          </div>
          <p className="mt-1 text-[10px] leading-relaxed opacity-90">
            {selected.has_dedicated_mesh
              ? `Mesh ID: "${selected.mesh_key}"${spatial ? ` · ${spatial.triangles.toLocaleString()} triangles` : ''}. Verified BodyParts3D / HuBMAP HRA geometry (CC BY 4.0).`
              : `No separate sub-mesh is segmented for this ${selected.detail_level} structure in the loaded GLB asset. Highlighting closest parent mesh "${selected.proxy_mesh_key ?? 'region'}".`}
          </p>
        </div>

        {/* Description & Location */}
        <div className="space-y-2">
          <div>
            <h4 className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1">
              Anatomical Description
            </h4>
            <p className="text-xs text-slate-200 leading-relaxed">{selected.description}</p>
          </div>
          <div>
            <h4 className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1">
              Location
            </h4>
            <p className="text-xs text-slate-300 leading-relaxed">{selected.location}</p>
          </div>
          <div>
            <h4 className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1">
              Primary Function
            </h4>
            <p className="text-xs text-slate-200 leading-relaxed">{selected.primary_function}</p>
          </div>
        </div>

        <DetailListSection title="Origin" items={selected.origin} />
        <DetailListSection title="Insertion" items={selected.insertion} />
        <DetailListSection title="Articulations" items={selected.articulations} />
        <DetailListSection title="Innervation" items={selected.innervation} />
        <DetailListSection title="Blood Supply" items={selected.blood_supply} />

        {selected.clinical_relevance && (
          <div className="rounded-md border border-[#252d3b] bg-[#141922] p-2.5">
            <h4 className="text-[11px] font-semibold uppercase tracking-wider text-rose-300 flex items-center gap-1.5 mb-1">
              <HeartPulse className="w-3.5 h-3.5" />
              <span>Clinical Relevance</span>
            </h4>
            <p className="text-xs text-slate-300 leading-relaxed">{selected.clinical_relevance}</p>
          </div>
        )}

        {/* Deeper Subdivisions */}
        {selected.children.length > 0 && (
          <div>
            <h4 className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5 mb-1.5">
              <GitBranch className="w-3.5 h-3.5 text-sky-400" />
              <span>Deeper Subdivisions ({selected.children.length})</span>
            </h4>
            <div className="space-y-1">
              {selected.children.map((child) => (
                <button
                  key={child.id}
                  onClick={() => void selectStructureById(child.id, true)}
                  className="w-full text-left px-2.5 py-1.5 rounded border border-[#222a37] bg-[#141922] hover:border-sky-400/50 text-xs text-slate-200 flex items-center justify-between"
                >
                  <span className="truncate">{child.name}</span>
                  <span className="text-[10px] text-sky-400 shrink-0 ml-2">Explore →</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Related Structures */}
        {selected.related.length > 0 && (
          <div>
            <h4 className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5 mb-1.5">
              <Sparkles className="w-3.5 h-3.5 text-teal-400" />
              <span>Related Structures ({selected.related.length})</span>
            </h4>
            <div className="space-y-1.5">
              {selected.related.map((rel) => (
                <button
                  key={`${rel.id}-${rel.relationship_type}`}
                  onClick={() => void selectStructureById(rel.id, true)}
                  className="w-full text-left px-2.5 py-2 rounded border border-[#222a37] bg-[#141922] hover:border-teal-400/50 transition-colors"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-slate-200 truncate">{rel.name}</span>
                    <span className="text-[9px] uppercase tracking-wider px-1.5 py-0.5 rounded bg-[#1d2430] text-teal-300 shrink-0">
                      {rel.relationship_type.replace('inverse:', '').replace('_', ' ')}
                    </span>
                  </div>
                  {rel.notes && <p className="text-[10px] text-slate-400 mt-0.5">{rel.notes}</p>}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}

import { X } from 'lucide-react';
import { useAnatomyStore } from '../../store/useAnatomyStore';

interface InfoModalProps {
  open: boolean;
  onClose: () => void;
}

export function InfoModal({ open, onClose }: InfoModalProps) {
  const assets = useAnatomyStore((s) => s.assets);
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
      <div className="w-full max-w-2xl rounded-xl border border-[#2a3444] bg-[#10141a] shadow-2xl overflow-hidden max-h-[88vh] flex flex-col">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#252d3b]">
          <h2 className="text-sm font-semibold text-slate-100">
            ANATOMICA 3D — Controls, Architecture & Asset Attribution
          </h2>
          <button onClick={onClose} className="text-slate-400 hover:text-white">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-5 text-xs text-slate-300 leading-relaxed">
          <section>
            <h3 className="text-[11px] font-semibold uppercase tracking-wider text-sky-400 mb-1.5">
              3D Exploration Controls
            </h3>
            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-slate-300">
              <li className="p-2 rounded bg-[#161b23] border border-[#252d3b]">
                <strong className="text-slate-100">Rotate:</strong> Left-drag (or 1-finger drag)
              </li>
              <li className="p-2 rounded bg-[#161b23] border border-[#252d3b]">
                <strong className="text-slate-100">Zoom:</strong> Scroll wheel (or pinch)
              </li>
              <li className="p-2 rounded bg-[#161b23] border border-[#252d3b]">
                <strong className="text-slate-100">Pan:</strong> Right-drag (or 2-finger drag)
              </li>
              <li className="p-2 rounded bg-[#161b23] border border-[#252d3b]">
                <strong className="text-slate-100">Select & Focus:</strong> Click any anatomical mesh
              </li>
            </ul>
          </section>

          <section>
            <h3 className="text-[11px] font-semibold uppercase tracking-wider text-sky-400 mb-1.5">
              Verified 3D Asset Licensing & Sources
            </h3>
            <div className="space-y-2.5">
              {assets.map((asset) => (
                <div key={asset.id} className="p-3 rounded-lg bg-[#161b23] border border-[#252d3b]">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-slate-100">{asset.filename}</span>
                    <span className="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 text-[10px]">
                      {asset.license_name} · {asset.validation_status}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-1">{asset.source_name}</p>
                  <p className="text-[11px] text-slate-300 mt-1">{asset.attribution_text}</p>
                </div>
              ))}
            </div>
          </section>

          <section>
            <h3 className="text-[11px] font-semibold uppercase tracking-wider text-amber-400 mb-1">
              Scientific Integrity & Scope Notice
            </h3>
            <p className="text-slate-400">
              Structures without a dedicated segmented sub-mesh in the loaded GLB bundle are clearly labeled as parent-mesh proxies rather than fabricated geometry. For educational and visualization use only; not intended for clinical diagnosis.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}

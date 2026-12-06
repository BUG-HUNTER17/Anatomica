import { useState } from 'react';
import { MapPin, X } from 'lucide-react';
import { useAnatomyStore } from '../../store/useAnatomyStore';

export function AnnotationModal() {
  const pendingPoint = useAnatomyStore((s) => s.pendingAnnotationPoint);
  const selectedStructure = useAnatomyStore((s) => s.selectedStructure);
  const setPendingAnnotationPoint = useAnatomyStore((s) => s.setPendingAnnotationPoint);
  const addAnnotation = useAnatomyStore((s) => s.addAnnotation);

  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');

  if (!pendingPoint) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    await addAnnotation(title.trim(), body.trim(), pendingPoint);
    setTitle('');
    setBody('');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-md rounded-xl border border-[#2a3444] bg-[#10141a] p-4 shadow-2xl space-y-3"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs font-semibold text-amber-300">
            <MapPin className="w-4 h-4" />
            <span>Pin 3D Anatomical Annotation</span>
          </div>
          <button
            type="button"
            onClick={() => setPendingAnnotationPoint(null)}
            className="text-slate-400 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="text-[11px] text-slate-400">
          Target structure: <span className="text-slate-200">{selectedStructure?.name ?? 'Human Body'}</span>{' '}
          <span className="font-mono text-[10px]">
            ({pendingPoint.map((v) => v.toFixed(2)).join(', ')})
          </span>
        </div>

        <input
          type="text"
          required
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Annotation title (e.g., Erb's Point landmark)"
          className="w-full rounded border border-[#252d3b] bg-[#090b0e] px-2.5 py-1.5 text-xs text-slate-100 focus:outline-none focus:border-amber-400"
        />

        <textarea
          rows={3}
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder="Clinical note or anatomical observation..."
          className="w-full rounded border border-[#252d3b] bg-[#090b0e] px-2.5 py-1.5 text-xs text-slate-100 focus:outline-none focus:border-amber-400"
        />

        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={() => setPendingAnnotationPoint(null)}
            className="px-3 py-1.5 rounded border border-[#252d3b] text-xs text-slate-300 hover:text-white"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="px-3 py-1.5 rounded bg-amber-500/20 border border-amber-400/60 text-xs font-medium text-amber-200 hover:bg-amber-500/30"
          >
            Save Pin
          </button>
        </div>
      </form>
    </div>
  );
}

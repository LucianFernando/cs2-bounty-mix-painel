import { useEffect } from "react";

export default function ConfirmModal({ title, text, onCancel, onConfirm }) {
  useEffect(() => {
    const handler = (e) => { if (e.key === "Escape") onCancel(); };
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, [onCancel]);

  return (
    <div role="dialog" aria-modal="true" aria-label={title} className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-[#0b0b10] border border-red-500/30 rounded-lg p-6 w-full max-w-md shadow-2xl">
        <h3 className="text-2xl font-black text-red-300 mb-3 uppercase tracking-wide">{title}</h3>
        <p className="text-zinc-300 mb-5 text-sm leading-relaxed">{text}</p>
        <div className="grid grid-cols-2 gap-3">
          <button onClick={onCancel} className="bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 rounded-md px-4 py-3 font-black uppercase tracking-[0.15em] text-xs transition-all">Cancelar</button>
          <button onClick={onConfirm} className="bg-red-500/80 hover:bg-red-400 rounded-md px-4 py-3 font-black uppercase tracking-[0.15em] text-xs transition-all">Confirmar</button>
        </div>
      </div>
    </div>
  );
}

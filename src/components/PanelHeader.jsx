export default function PanelHeader({ icon, title }) {
  return (
    <div className="px-4 py-3 border-b border-white/5 flex items-center justify-center">
      <h2 className="text-[11px] uppercase tracking-[0.25em] text-zinc-400 font-black flex items-center gap-2">{icon}{title}</h2>
    </div>
  );
}

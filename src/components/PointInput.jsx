export default function PointInput({ label, field, pointsConfig, setPointsConfig }) {
  return (
    <label className="space-y-2 flex flex-col">
      <span className="text-[10px] uppercase tracking-[0.22em] text-zinc-500">
        {label}
      </span>
      <input
        type="number"
        value={pointsConfig[field]}
        onClick={(event) => event.stopPropagation()}
        onChange={(event) => {
          const raw = event.target.value;
          setPointsConfig((current) => ({
            ...current,
            [field]: raw === "" ? 0 : Number(raw),
          }));
        }}
        className="w-full bg-black/40 border border-white/10 rounded-md px-3 py-3 text-sm outline-none focus:border-[#6d28ff]"
      />
    </label>
  );
}

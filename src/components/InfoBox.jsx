import { cx } from "../utils.js";

export default function InfoBox({ label, value, small }) {
  return (
    <div className="bg-white/[0.03] border border-white/5 rounded-md p-2">
      <div className="text-[9px] uppercase tracking-[0.18em] text-zinc-500">{label}</div>
      <div className={cx("font-black", small ? "text-[11px] text-[#00ff95] truncate" : "text-lg")}>{value}</div>
    </div>
  );
}

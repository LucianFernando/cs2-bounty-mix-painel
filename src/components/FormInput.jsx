import { cx } from "../utils.js";

export default function FormInput({ label, value, setValue, wide, placeholder }) {
  return (
    <label className={cx("space-y-2 flex flex-col", wide && "md:col-span-2")}>
      <span className="text-[10px] uppercase tracking-[0.22em] text-zinc-500">{label}</span>
      <input type="text" value={value} onClick={(event) => event.stopPropagation()} onChange={(event) => { setValue(event.target.value); }} placeholder={placeholder} maxLength={100} className="w-full bg-black/40 border border-white/10 rounded-md px-3 py-3 text-sm outline-none focus:border-[#6d28ff]" />
    </label>
  );
}

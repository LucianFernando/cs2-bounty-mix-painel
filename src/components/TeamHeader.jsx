import { cx } from "../utils.js";

export default function TeamHeader({ side, name, tag, right }) {
  return <div className={cx("min-w-0", right && "text-right")}><div className="text-[10px] uppercase tracking-[0.4em] text-zinc-500 mb-1 sm:mb-2">{side}</div><div className={cx("flex items-center gap-3 min-w-0", right && "justify-end")}><div className={cx("hidden sm:flex h-12 w-12 border border-[#6d28ff]/50 bg-[#6d28ff]/10 items-center justify-center text-[10px] text-[#bda7ff] uppercase tracking-[0.2em]", right && "order-2")}>{tag}</div><h2 className="text-3xl sm:text-5xl lg:text-6xl font-black tracking-tight truncate drop-shadow-[4px_4px_0_rgba(109,40,255,0.35)]">{name}</h2></div></div>;
}

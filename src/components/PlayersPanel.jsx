import { Shield, Trash2 } from "lucide-react";
import { cx } from "../utils.js";
import PanelHeader from "./PanelHeader.jsx";

export default function PlayersPanel({ newName, setNewName, buyin, setBuyin, players, addPlayer, removePlayer, togglePlayerLock }) {
  return (
    <div className="bg-[#0b0b10]/95 border border-white/5 rounded-lg overflow-hidden">
      <PanelHeader title="Players" />
      <div className="p-4 space-y-3">
        <div className="grid grid-cols-[1fr_82px] gap-2">
          <input value={newName} onChange={(event) => setNewName(event.target.value)} onKeyDown={(event) => event.key === "Enter" && addPlayer()} placeholder="Nome" maxLength={30} className="bg-black/40 border border-white/10 rounded-md px-3 py-3 text-sm outline-none focus:border-[#6d28ff] min-w-0" />
          <input value={buyin} onChange={(event) => setBuyin(event.target.value)} type="number" placeholder="Buy-in" min={0} className="bg-black/40 border border-white/10 rounded-md px-3 py-3 text-sm outline-none focus:border-[#6d28ff] min-w-0" />
        </div>
        <button onClick={addPlayer} className="w-full bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 rounded-md px-4 py-3 font-black uppercase tracking-[0.18em] text-xs transition-all">Adicionar</button>
        <div className="max-h-48 overflow-auto space-y-1 pr-1">
          {players.map((player) => <div key={player.id} className={cx("grid grid-cols-[1fr_auto] items-center gap-2 bg-white/[0.025] border rounded-md px-3 py-2", player.locked ? "border-red-500/30 bg-red-500/5" : "border-white/5")}><div className="min-w-0"><div className={cx("font-bold text-sm truncate flex items-center gap-1.5", player.locked && "text-red-300 line-through")}>{player.locked && <Shield size={13} className="text-red-300 shrink-0" />}{player.name}</div><div className="text-[10px] text-zinc-500 uppercase tracking-[0.16em]">R$ {player.buyin} · {player.coins} moedas{player.locked ? " · TRAVADO" : ""}</div></div><div className="flex gap-1"><button onClick={() => togglePlayerLock(player.id)} aria-label={player.locked ? `Destravar ${player.name}` : `Travar ${player.name}`} className={cx("transition-all", player.locked ? "text-red-300 hover:text-red-100" : "text-zinc-500 hover:text-amber-300")}><Shield size={16} /></button><button onClick={() => removePlayer(player.id)} aria-label={`Remover ${player.name}`} className="text-zinc-500 hover:text-red-300 transition-all"><Trash2 size={16} /></button></div></div>)}
        </div>
      </div>
    </div>
  );
}

import { Plus, Minus, Shield } from "lucide-react";
import { useTournament } from "../context.jsx";
import { cx, statButtonClass, pointButtonClass } from "../utils.js";
import PanelHeader from "../components/PanelHeader.jsx";

export default function ScoreboardTable() {
  const { players, teamOne, teamTwo, showOnlyActiveStats, setShowOnlyActiveStats, togglePlayerLock, adjustManualCoin, setResetTargetId, applyEvent, pointsConfig } = useTournament();

  const activeStatsPlayerIds = [...teamOne, ...teamTwo];
  const activeStatsPlayers = activeStatsPlayerIds
    .map((id) => players.find((player) => player.id === id))
    .filter(Boolean);
  const statsVisiblePlayers = showOnlyActiveStats ? activeStatsPlayers : players;
  const statsModeLabel = showOnlyActiveStats ? "Só em partida" : "Todos os players";

  return (
    <div className="bg-[#07070b] border border-white/5 rounded-lg overflow-hidden min-w-0">
      <PanelHeader title="Estatísticas" />

      <div className="border-b border-white/5 bg-white/[0.02] p-3 flex flex-col sm:flex-row gap-3 sm:items-center sm:justify-between">
        <div>
          <div className="text-[10px] uppercase tracking-[0.22em] text-zinc-500 font-black">
            Modo atual: <span className="text-[#00ff95]">{statsModeLabel}</span>
          </div>
          <div className="mt-1 text-xs text-zinc-500">
            {showOnlyActiveStats
              ? "Exibindo apenas jogadores do Time 1 e Time 2."
              : "Exibindo todos os jogadores cadastrados, incluindo fila."}
          </div>
        </div>

        <button
          onClick={() => setShowOnlyActiveStats((current) => !current)}
          className="bg-[#6d28ff]/15 hover:bg-[#6d28ff]/25 border border-[#6d28ff]/25 rounded-md px-4 py-3 font-black text-[#bda7ff] uppercase tracking-[0.16em] text-xs transition-all"
        >
          {showOnlyActiveStats ? "Mostrar todos" : "Mostrar só em partida"}
        </button>
      </div>

      {showOnlyActiveStats && activeStatsPlayers.length === 0 && (
        <div className="p-6 text-center text-sm text-zinc-500">
          Nenhum player em partida no momento. Sorteie os times ou clique em "Mostrar todos".
        </div>
      )}

      <div className="overflow-x-auto">
        <table className="w-full min-w-[920px] text-sm">
          <thead><tr className="bg-white/[0.025] border-b border-white/5 text-zinc-500 text-[10px] uppercase tracking-[0.18em]"><th scope="col" className="text-left p-3 w-[180px]">Player</th><th scope="col" className="text-center p-3">Moedas</th><th scope="col" className="text-center p-3">W/L</th><th scope="col" className="text-center p-3">Faca</th><th scope="col" className="text-center p-3">Zeus</th><th scope="col" className="text-center p-3">Ace</th><th scope="col" className="text-center p-3">Manual</th><th scope="col" className="text-center p-3">Eventos</th></tr></thead>
          <tbody>{statsVisiblePlayers.map((player) => <tr key={player.id} className={cx("border-b transition-colors", player.locked ? "border-red-500/30 bg-red-500/5 hover:bg-red-500/10" : "border-white/5 hover:bg-white/[0.025]")}><td className="p-3"><div className="flex items-center gap-2"><button onClick={() => togglePlayerLock(player.id)} aria-label={player.locked ? `Destravar ${player.name}` : `Travar ${player.name}`} className={cx("transition-all shrink-0", player.locked ? "text-red-300 hover:text-red-100" : "text-zinc-600 hover:text-amber-300")}><Shield size={14} /></button><div className="min-w-0"><div className={cx("font-black text-zinc-200 truncate max-w-[170px] flex items-center gap-1.5", player.locked && "text-red-300 line-through")}>{player.locked && <Shield size={12} className="text-red-300 shrink-0" />}{player.name}</div><div className={cx("text-[10px] uppercase tracking-[0.15em]", player.locked ? "text-red-300" : "text-zinc-500")}>Buy-in R$ {player.buyin}{player.locked ? " · TRAVADO" : ""}</div></div></div></td><td className="p-3 text-center"><div className="text-xl font-black text-[#bda7ff]">{player.coins}</div></td><td className="p-3 text-center text-zinc-300">{player.wins}/{player.losses}</td><td className="p-3 text-center text-zinc-300">{player.knifeKills}/{player.knifeDeaths}</td><td className="p-3 text-center text-zinc-300">{player.zeusKills}/{player.zeusDeaths}</td><td className="p-3 text-center text-zinc-300">{player.aces}/{player.aceDeaths}</td><td className="p-3"><div className="grid grid-cols-3 gap-1"><button disabled={player.locked} onClick={() => adjustManualCoin(player.id, 1)} className={statButtonClass("plus")}><Plus size={12} className="mx-auto" /></button><button disabled={player.locked} onClick={() => adjustManualCoin(player.id, -1)} className={statButtonClass("minus")}><Minus size={12} className="mx-auto" /></button><button disabled={player.locked} onClick={() => setResetTargetId(player.id)} className={statButtonClass()}>Zerar</button></div></td><td className="p-3"><div className="grid grid-cols-4 gap-1"><button disabled={player.locked} onClick={() => applyEvent(player.id, "win")} className={pointButtonClass(pointsConfig.win)}>Win {pointsConfig.win > 0 ? "+" : ""}{pointsConfig.win}</button><button disabled={player.locked} onClick={() => applyEvent(player.id, "loss")} className={pointButtonClass(pointsConfig.loss)}>Loss {pointsConfig.loss > 0 ? "+" : ""}{pointsConfig.loss}</button><button disabled={player.locked} onClick={() => applyEvent(player.id, "knifeKill")} className={pointButtonClass(pointsConfig.knifeKill)}>Faca {pointsConfig.knifeKill > 0 ? "+" : ""}{pointsConfig.knifeKill}</button><button disabled={player.locked} onClick={() => applyEvent(player.id, "knifeDeath")} className={pointButtonClass(pointsConfig.knifeDeath)}>Faca {pointsConfig.knifeDeath > 0 ? "+" : ""}{pointsConfig.knifeDeath}</button><button disabled={player.locked} onClick={() => applyEvent(player.id, "zeusKill")} className={pointButtonClass(pointsConfig.zeusKill)}>Zeus {pointsConfig.zeusKill > 0 ? "+" : ""}{pointsConfig.zeusKill}</button><button disabled={player.locked} onClick={() => applyEvent(player.id, "zeusDeath")} className={pointButtonClass(pointsConfig.zeusDeath)}>Zeus {pointsConfig.zeusDeath > 0 ? "+" : ""}{pointsConfig.zeusDeath}</button><button disabled={player.locked} onClick={() => applyEvent(player.id, "ace")} className={pointButtonClass(pointsConfig.ace)}>Ace {pointsConfig.ace > 0 ? "+" : ""}{pointsConfig.ace}</button><button disabled={player.locked} onClick={() => applyEvent(player.id, "aceVictim")} className={pointButtonClass(pointsConfig.aceVictim)}>Ace {pointsConfig.aceVictim > 0 ? "+" : ""}{pointsConfig.aceVictim}</button></div></td></tr>)}</tbody>
        </table>
      </div>
    </div>
  );
}

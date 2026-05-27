import { Trophy } from "lucide-react";
import { useTournament } from "../context.jsx";
import { cx } from "../utils.js";
import PanelHeader from "../components/PanelHeader.jsx";

export default function RankingPanel() {
  const { ranking, tournamentFinished, setTournamentFinished } = useTournament();
  const bestPlayer = ranking[0] ?? null;

  return (
    <div className={cx("bg-[#0b0b10]/95 border rounded-lg overflow-hidden min-w-0", tournamentFinished ? "border-[#ffd700]/30" : "border-white/5")}>
      <PanelHeader icon={<Trophy size={14} className="text-[#ffd700]" />} title={tournamentFinished ? "Vencedor do Campeonato" : "Bounty Rank"} />
      <div className="p-3 space-y-1">
        {ranking.length > 0 ? (
          tournamentFinished ? (
            <>
              <div className="text-center py-2">
                <div className="text-[10px] uppercase tracking-[0.28em] text-[#00ff95] font-black">Campeão</div>
                {bestPlayer && <div className="mt-1 text-2xl font-black uppercase text-[#ffd700] drop-shadow-[4px_4px_0_rgba(109,40,255,0.35)]">{bestPlayer.name}</div>}
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-white/5 text-zinc-500 uppercase tracking-[0.15em]">
                      <th scope="col" className="text-left p-2">#</th>
                      <th scope="col" className="text-left p-2">Player</th>
                      <th scope="col" className="text-center p-2">Buy-in</th>
                      <th scope="col" className="text-center p-2">Pontuação</th>
                      <th scope="col" className="text-center p-2">Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {ranking.map((p, i) => {
                      const total = p.buyin + p.coins;
                      return (
                        <tr key={p.id} className={cx("border-b border-white/5", i === 0 && "bg-[#ffd700]/5")}>
                          <td className="p-2 font-black text-zinc-500">{i + 1}</td>
                          <td className={cx("p-2 font-black truncate max-w-[120px]", i === 0 ? "text-[#ffd700]" : "text-zinc-200")}>{p.name}</td>
                          <td className="p-2 text-center text-zinc-400">R${p.buyin}</td>
                          <td className={cx("p-2 text-center font-black", p.coins >= 0 ? "text-[#00ff95]" : "text-red-300")}>{p.coins > 0 ? "+" : ""}{p.coins}</td>
                          <td className={cx("p-2 text-center font-black text-sm", total >= p.buyin ? "text-[#00ff95]" : "text-red-300")}>R${total}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </>
          ) : (
            ranking.map((player, index) => (
              <div key={player.id} className={cx("grid grid-cols-[24px_1fr_auto] items-center gap-2 rounded-md px-3 py-2", index === 0 ? "bg-[#ffd700]/10 border border-[#ffd700]/20" : "bg-white/[0.02] border border-white/5")}>
                <span className={cx("text-xs font-black", index === 0 ? "text-[#ffd700]" : "text-zinc-500")}>{index + 1}</span>
                <span className={cx("text-sm font-black truncate", index === 0 ? "text-[#ffd700]" : "text-zinc-200")}>{player.name}</span>
                <span className={cx("text-sm font-black", player.coins >= 0 ? "text-[#00ff95]" : "text-red-300")}>{player.coins > 0 ? "+" : ""}{player.coins}</span>
              </div>
            ))
          )
        ) : <div className="text-zinc-500 text-sm text-center py-6">Nenhum player cadastrado ainda.</div>}
        <div className="pt-3 mt-2 border-t border-white/5">
          {tournamentFinished ? (
            <button onClick={() => setTournamentFinished(false)} className="w-full bg-[#00ff95]/10 hover:bg-[#00ff95]/20 border border-[#00ff95]/20 rounded-md px-4 py-3 font-black text-[#00ff95] uppercase tracking-[0.2em] text-xs transition-all">Reabrir torneio</button>
          ) : (
            <button onClick={() => setTournamentFinished(true)} className="w-full bg-[#ffd700]/15 hover:bg-[#ffd700]/25 border border-[#ffd700]/30 rounded-md px-4 py-3 font-black text-[#ffd700] uppercase tracking-[0.2em] text-xs transition-all">Finalizar Torneio</button>
          )}
        </div>
      </div>
    </div>
  );
}

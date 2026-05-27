import { Trophy } from "lucide-react";
import { useTournament } from "../context.jsx";
import { cx } from "../utils.js";
import PanelHeader from "../components/PanelHeader.jsx";

export default function RoundRecordsPanel() {
  const { roundRecords } = useTournament();

  return (
    <div className="bg-[#0b0b10]/95 border border-white/5 rounded-lg overflow-hidden">
      <PanelHeader icon={<Trophy size={14} className="text-[#00ff95]" />} title="Rodadas jogadas" />
      <div className="p-3 space-y-3 max-h-[460px] overflow-auto">
        {roundRecords.length ? roundRecords.map((record) => (
          <div key={record.id} className="rounded-lg border border-white/5 bg-white/[0.025] p-4">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div className="text-[10px] uppercase tracking-[0.25em] text-[#00ff95] font-black">Rodada {record.round}</div>
              <div className="text-[10px] uppercase tracking-[0.18em] text-zinc-500">Vencedor: <span className="text-[#bda7ff]">{record.winner}</span></div>
            </div>
            <div className="mt-3 grid grid-cols-1 lg:grid-cols-3 gap-3">
              <div>
                <div className="text-[10px] uppercase tracking-[0.2em] text-zinc-500 mb-2">{record.teamOneName}</div>
                <div className="text-xs text-zinc-300 leading-relaxed">{record.teamOne.join(", ")}</div>
              </div>
              <div>
                <div className="text-[10px] uppercase tracking-[0.2em] text-zinc-500 mb-2">{record.teamTwoName}</div>
                <div className="text-xs text-zinc-300 leading-relaxed">{record.teamTwo.join(", ")}</div>
              </div>
              <div>
                <div className="text-[10px] uppercase tracking-[0.2em] text-zinc-500 mb-2">Fila da rodada</div>
                <div className="text-xs text-zinc-300 leading-relaxed">{record.bench.length ? record.bench.join(", ") : "Sem fila"}</div>
              </div>
            </div>
            <div className="mt-3 border-t border-white/5 pt-3">
              <div className="text-[10px] uppercase tracking-[0.2em] text-zinc-500 mb-2">Pontuação aplicada</div>
              <div className="flex flex-wrap gap-2">
                {record.pointsApplied.map((item) => (
                  <span key={`${record.id}-${item.id}-${item.result}`} className={cx("rounded border px-2 py-1 text-[10px] font-black uppercase tracking-[0.14em]", item.result === "win" ? "border-[#00ff95]/20 bg-[#00ff95]/10 text-[#00ff95]" : "border-red-500/20 bg-red-500/10 text-red-300")}>
                    {item.name} {item.points > 0 ? "+" : ""}{item.points}
                  </span>
                ))}
              </div>
            </div>
          </div>
        )) : <div className="text-zinc-500 text-sm text-center py-10">Nenhuma rodada encerrada ainda.</div>}
      </div>
    </div>
  );
}

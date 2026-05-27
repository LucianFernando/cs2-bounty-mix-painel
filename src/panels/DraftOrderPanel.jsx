import { useTournament } from "../context.jsx";
import PanelHeader from "../components/PanelHeader.jsx";

function DraftGroup({ label, ids, activeColor, offset, min }) {
  const { players, teamSize } = useTournament();
  const size = Math.max(min || teamSize, ids.length);
  return (
    <div>
      <div className="text-[11px] uppercase tracking-[0.2em] text-white font-black mb-2">{label}</div>
      <div className="space-y-1">
        {Array.from({ length: size }).map((_, index) => {
          const player = players.find((p) => p.id === ids[index]);
          return <div key={`${label}-${index}`} className="grid grid-cols-[34px_1fr_auto] items-center gap-2 bg-white/[0.025] border border-white/5 rounded-md px-3 py-2"><div className="text-zinc-500 font-black text-xs">{offset + index + 1}</div><div className="text-sm font-bold truncate text-white">{player?.name || "A definir"}</div><div className="text-[9px] uppercase tracking-[0.16em] border px-2 py-1 rounded font-bold" style={{ color: activeColor, backgroundColor: activeColor + "33", borderColor: activeColor + "33" }}>{label}</div></div>;
        })}
      </div>
    </div>
  );
}

export default function DraftOrderPanel() {
  const { teamOneName, teamTwoName, teamOne, teamTwo, waiting, teamSize, teamOneColor, teamTwoColor, queueColor } = useTournament();

  return (
    <div className="bg-[#0b0b10]/95 border border-white/5 rounded-lg overflow-hidden">
      <PanelHeader title="Ordem do sorteio" />
      <div className="p-4 grid grid-cols-1 lg:grid-cols-3 gap-4">
        <DraftGroup label={teamOneName} ids={teamOne} activeColor={teamOneColor} offset={0} />
        <DraftGroup label={teamTwoName} ids={teamTwo} activeColor={teamTwoColor} offset={teamSize} />
        <DraftGroup label="Fila" ids={waiting} activeColor={queueColor} offset={teamSize * 2} min={teamSize} />
      </div>
    </div>
  );
}

import { useTournament } from "../context.jsx";
import ProgressDots from "../components/ProgressDots.jsx";
import PanelHeader from "../components/PanelHeader.jsx";

export default function DestinationPanel() {
  const { teamOneName, teamTwoName, teamOne, teamTwo, waiting, teamSize, teamOneColor, teamTwoColor, queueColor } = useTournament();

  return (
    <div className="bg-[#0b0b10]/95 border border-white/5 rounded-lg overflow-hidden">
      <PanelHeader title="Destino atual" />
      <div className="p-4 space-y-3">
        <div className="grid grid-cols-3 gap-3">
          <div className="bg-white/[0.02] border border-white/5 rounded-md p-2">
            <div className="text-[11px] uppercase tracking-[0.2em] text-white font-black mb-2 text-left">{teamOneName}</div>
            <ProgressDots count={teamOne.length} total={teamSize} activeColor={teamOneColor} />
          </div>
          <div className="bg-white/[0.02] border border-white/5 rounded-md p-2">
            <div className="text-[11px] uppercase tracking-[0.2em] text-white font-black mb-2 text-left">{teamTwoName}</div>
            <ProgressDots count={teamTwo.length} total={teamSize} activeColor={teamTwoColor} />
          </div>
          <div className="bg-white/[0.02] border border-white/5 rounded-md p-2">
            <div className="text-[11px] uppercase tracking-[0.2em] text-white font-black mb-2 text-left">Fila</div>
            <ProgressDots count={waiting.length} total={Math.max(teamSize, waiting.length)} activeColor={queueColor} />
          </div>
        </div>
      </div>
    </div>
  );
}

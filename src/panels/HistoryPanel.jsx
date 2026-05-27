import { Activity } from "lucide-react";
import { useTournament } from "../context.jsx";
import PanelHeader from "../components/PanelHeader.jsx";

export default function HistoryPanel() {
  const { history } = useTournament();

  return (
    <div className="bg-[#0b0b10]/95 border border-white/5 rounded-lg overflow-hidden">
      <PanelHeader icon={<Activity size={14} className="text-[#00ff95]" />} title="Histórico" />
      <div className="p-3 space-y-2 max-h-[280px] overflow-auto">
        {history.length ? history.map((item) => <div key={item.id} className="bg-white/[0.025] border border-white/5 rounded-md p-3 text-xs leading-relaxed text-zinc-400">{item.text}</div>) : <div className="text-zinc-500 text-sm text-center py-10">Ainda não há eventos.</div>}
      </div>
    </div>
  );
}

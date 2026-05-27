import { Settings } from "lucide-react";
import { useTournament } from "../context.jsx";
import PanelHeader from "../components/PanelHeader.jsx";

export default function ConfigPanel() {
  const { teamSize, setTeamSize } = useTournament();

  return (
    <div className="bg-[#0b0b10]/95 border border-white/5 rounded-lg overflow-hidden">
      <PanelHeader icon={<Settings size={14} className="text-[#6d28ff]" />} title="Configurações" />
      <div className="p-4 space-y-3">
        <div>
          <div className="text-[10px] uppercase tracking-[0.22em] text-zinc-500 mb-2">Tamanho do time</div>
          <select value={teamSize} onChange={(event) => setTeamSize(Number(event.target.value))} className="w-full bg-black/40 border border-white/10 rounded-md px-3 py-3 text-sm outline-none focus:border-[#6d28ff]">
            <option value={5}>5v5 + Fila</option>
            <option value={3}>3v3 + Fila</option>
            <option value={2}>2v2 + Fila</option>
          </select>
        </div>
      </div>
    </div>
  );
}

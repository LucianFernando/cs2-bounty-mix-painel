import { Users } from "lucide-react";
import { useTournament } from "../context.jsx";
import PanelHeader from "../components/PanelHeader.jsx";

export default function LastPickedPanel() {
  const { rouletteName, draftedIds, nextDraftTarget } = useTournament();

  return (
    <div className="bg-[#0b0b10]/95 border border-white/5 rounded-lg overflow-hidden text-center">
      <PanelHeader title="Último sorteado" />
      <div className="p-6">
        <div className="mx-auto w-20 h-20 rounded-full border-2 border-[#6d28ff] bg-[#6d28ff]/20 flex items-center justify-center shadow-[0_0_30px_rgba(109,40,255,0.45)]">
          <Users size={36} className="text-[#bda7ff]" />
        </div>
        <div className="mt-3 text-xl font-black">{rouletteName === "PRONTO" || rouletteName === "GIRANDO..." ? "Aguardando" : rouletteName}</div>
        <div className="mt-2 inline-flex text-[10px] uppercase tracking-[0.18em] text-[#bda7ff] bg-[#6d28ff]/20 border border-[#6d28ff]/20 px-3 py-1 rounded">
          {draftedIds.length ? `Foi para ${nextDraftTarget.split("·")[0]}` : "Nenhum sorteio ainda"}
        </div>
      </div>
    </div>
  );
}

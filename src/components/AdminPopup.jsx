import { useEffect } from "react";
import FormInput from "./FormInput.jsx";
import PointInput from "./PointInput.jsx";

export default function AdminPopup({ setShowAdminPopup, tournamentName, setTournamentName, teamOneName, setTeamOneName, teamTwoName, setTeamTwoName, tournamentDescription, setTournamentDescription, bannerUrl, setBannerUrl, teamOneColor, setTeamOneColor, teamTwoColor, setTeamTwoColor, queueColor, setQueueColor, pointsConfig, setPointsConfig }) {
  useEffect(() => {
    const handler = (e) => { if (e.key === "Escape") setShowAdminPopup(false); };
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, []);

  return (
    <div role="dialog" aria-modal="true" aria-label="Administração do torneio" className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-[#0b0b10] border border-[#6d28ff]/40 rounded-xl p-6 w-full max-w-2xl shadow-[0_0_80px_rgba(109,40,255,0.35)] max-h-[92vh] overflow-auto">
        <div className="flex items-start justify-between gap-4 mb-5">
          <div>
            <div className="text-[10px] uppercase tracking-[0.35em] text-[#00ff95] font-black">
              Admin
            </div>
            <h3 className="mt-1 text-3xl font-black uppercase tracking-tight">
              Editar textos / pontos
            </h3>
          </div>
          <button
            onClick={() => setShowAdminPopup(false)}
            aria-label="Fechar administração"
            className="bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 rounded-md px-4 py-2 text-xs font-black uppercase tracking-[0.16em]"
          >
            Fechar
          </button>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <FormInput label="Nome do torneio" value={tournamentName} setValue={setTournamentName} wide />
          <FormInput label="Nome do Time 1" value={teamOneName} setValue={setTeamOneName} />
          <FormInput label="Nome do Time 2" value={teamTwoName} setValue={setTeamTwoName} />
          <FormInput label="Descrição do torneio" value={tournamentDescription} setValue={setTournamentDescription} wide />
          <FormInput label="Banner 16:9 URL" value={bannerUrl} setValue={setBannerUrl} wide placeholder="Cole a URL da imagem. Se vazio, o banner não aparece." />
        </div>
        <div className="mt-6 border-t border-white/10 pt-5">
          <div className="text-[10px] uppercase tracking-[0.35em] text-[#00ff95] font-black mb-4">
            Pontuação / moedas
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <PointInput label="Vitória" field="win" pointsConfig={pointsConfig} setPointsConfig={setPointsConfig} />
            <PointInput label="Derrota" field="loss" pointsConfig={pointsConfig} setPointsConfig={setPointsConfig} />
            <PointInput label="Kill de faca" field="knifeKill" pointsConfig={pointsConfig} setPointsConfig={setPointsConfig} />
            <PointInput label="Morte por faca" field="knifeDeath" pointsConfig={pointsConfig} setPointsConfig={setPointsConfig} />
            <PointInput label="Kill de Zeus" field="zeusKill" pointsConfig={pointsConfig} setPointsConfig={setPointsConfig} />
            <PointInput label="Morte por Zeus" field="zeusDeath" pointsConfig={pointsConfig} setPointsConfig={setPointsConfig} />
            <PointInput label="ACE clutch" field="ace" pointsConfig={pointsConfig} setPointsConfig={setPointsConfig} />
            <PointInput label="Perdeu para ACE clutch" field="aceVictim" pointsConfig={pointsConfig} setPointsConfig={setPointsConfig} />
          </div>
        </div>
        <div className="mt-6 border-t border-white/10 pt-5">
          <div className="text-[10px] uppercase tracking-[0.35em] text-[#00ff95] font-black mb-4">
            Cores dos times (Destino / Ordem)
          </div>
          <div className="grid grid-cols-3 gap-3">
            <label className="flex flex-col gap-1.5">
              <span className="text-[9px] uppercase tracking-[0.18em] text-zinc-500">{teamOneName}</span>
              <input type="color" value={teamOneColor} onChange={(e) => setTeamOneColor(e.target.value)} className="w-full h-9 rounded-md border border-white/10 bg-black/40 cursor-pointer" />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="text-[9px] uppercase tracking-[0.18em] text-zinc-500">{teamTwoName}</span>
              <input type="color" value={teamTwoColor} onChange={(e) => setTeamTwoColor(e.target.value)} className="w-full h-9 rounded-md border border-white/10 bg-black/40 cursor-pointer" />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="text-[9px] uppercase tracking-[0.18em] text-zinc-500">Fila</span>
              <input type="color" value={queueColor} onChange={(e) => setQueueColor(e.target.value)} className="w-full h-9 rounded-md border border-white/10 bg-black/40 cursor-pointer" />
            </label>
          </div>
        </div>
        <button
          onClick={() => setShowAdminPopup(false)}
          className="mt-5 w-full bg-[#6d28ff] hover:bg-[#5b20db] rounded-md px-4 py-4 font-black uppercase tracking-[0.2em] text-xs transition-all"
        >
          Salvar alterações
        </button>
      </div>
    </div>
  );
}

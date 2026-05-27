import { motion, AnimatePresence } from "framer-motion";
import { useTournament } from "../context.jsx";
import InfoBox from "../components/InfoBox.jsx";

export default function PizzaRoulette() {
  const { wheelPlayers, highlightedWinner, setHighlightedWinner, isSpinning, wheelRotation, rouletteName, draftedIds, nextDraftTarget } = useTournament();

  const roulettePlayers = wheelPlayers;
  const segments = Math.max(roulettePlayers.length, 1);
  const colors = ["#25104f", "#32146d", "#421b91", "#5121b6", "#5b21b6", "#4f1d95", "#3b1a78", "#2e1065"];
  const center = 150;
  const radius = 140;
  const innerRadius = 39;
  const segmentAngle = 360 / segments;

  function pointOnCircle(angleDeg, r = radius) {
    const angleRad = (Math.PI / 180) * angleDeg;
    return { x: center + r * Math.cos(angleRad), y: center + r * Math.sin(angleRad) };
  }

  function createSlicePath(index) {
    const startAngle = index * segmentAngle;
    const endAngle = (index + 1) * segmentAngle;
    const start = pointOnCircle(startAngle);
    const end = pointOnCircle(endAngle);
    const largeArcFlag = segmentAngle > 180 ? 1 : 0;
    return [`M ${center} ${center}`, `L ${start.x} ${start.y}`, `A ${radius} ${radius} 0 ${largeArcFlag} 1 ${end.x} ${end.y}`, "Z"].join(" ");
  }

  function getPlayerLabelPosition(index) {
    const midAngle = index * segmentAngle + segmentAngle / 2;
    const point = pointOnCircle(midAngle, radius * 0.62);
    return { ...point, angle: midAngle };
  }

  return (
    <div className="relative bg-black/30 border border-white/5 rounded-lg p-4 sm:p-6 text-center overflow-hidden">
      <AnimatePresence>
        {highlightedWinner && (
          <motion.div
            key={highlightedWinner.name}
            initial={{ opacity: 0, scale: 0.72, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.85, y: -10 }}
            transition={{ type: "spring", stiffness: 220, damping: 18 }}
            className="absolute inset-0 z-40 flex items-center justify-center p-4 cursor-pointer bg-black/45 backdrop-blur-[2px]"
            onClick={() => setHighlightedWinner(null)}
          >
            <div className="relative text-center pointer-events-none">
              <motion.div
                initial={{ opacity: 0, scale: 0.7 }}
                animate={{ opacity: [0.25, 0.65, 0.25], scale: [1, 1.08, 1] }}
                transition={{ repeat: Infinity, duration: 1.6 }}
                className="absolute inset-[-42px] rounded-full bg-[#6d28ff]/30 blur-3xl"
              />
              <div className="relative bg-[#07070b]/95 border border-[#6d28ff]/50 rounded-2xl px-6 sm:px-8 py-6 shadow-[0_0_80px_rgba(109,40,255,0.55)] min-w-[240px] max-w-[92vw]">
                <div className="text-[10px] uppercase tracking-[0.35em] text-[#00ff95] font-black mb-3">
                  Player sorteado
                </div>
                <motion.div
                  initial={{ scale: 0.92 }}
                  animate={{ scale: [1, 1.06, 1] }}
                  transition={{ repeat: Infinity, duration: 1.1 }}
                  className="text-3xl sm:text-5xl font-black uppercase tracking-tight text-white drop-shadow-[4px_4px_0_rgba(109,40,255,0.55)] break-words"
                >
                  {highlightedWinner.name}
                </motion.div>
                <div className="mt-4 inline-flex rounded-md border border-[#6d28ff]/30 bg-[#6d28ff]/20 px-4 py-2 text-xs uppercase tracking-[0.18em] text-[#bda7ff] font-black">
                  {highlightedWinner.target}
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="relative mx-auto w-[min(82vw,420px)] h-[min(82vw,420px)] max-w-full">
        <div className="absolute -right-2 top-1/2 -translate-y-1/2 z-30 w-0 h-0 border-y-[14px] border-y-transparent border-r-[28px] border-r-[#00ff95] drop-shadow-[0_0_12px_rgba(0,255,149,0.9)]" />
        <motion.div animate={{ rotate: wheelRotation }} transition={{ duration: isSpinning ? 2.6 : 0.25, ease: isSpinning ? [0.12, 0.82, 0.22, 1] : "easeOut" }} className="relative w-full h-full rounded-full border-[12px] border-[#111118] shadow-[0_0_55px_rgba(109,40,255,0.35)] overflow-hidden bg-[#09090d]">
          <svg viewBox="0 0 300 300" role="img" aria-label="Roleta de sorteio de jogadores" className="absolute inset-0 w-full h-full">
            {roulettePlayers.length ? roulettePlayers.map((player, index) => {
              const label = getPlayerLabelPosition(index);
              const name = player.name.length > 14 ? `${player.name.slice(0, 13)}…` : player.name;
              return (
                <g key={player.id}>
                  <path d={createSlicePath(index)} fill={colors[index % colors.length]} stroke="rgba(255,255,255,0.12)" strokeWidth="1" />
                  <text x={label.x} y={label.y} textAnchor="middle" dominantBaseline="middle" transform={`rotate(${label.angle} ${label.x} ${label.y})`} fill="white" fontSize={segments > 14 ? "8" : segments > 10 ? "9" : "11"} fontWeight="900" letterSpacing="0.8" style={{ textShadow: "0 2px 4px rgba(0,0,0,0.95)" }}>
                    {name.toUpperCase()}
                  </text>
                </g>
              );
            }) : <circle cx={center} cy={center} r={radius} fill="#18181b" />}
            <circle cx={center} cy={center} r={radius} fill="none" stroke="rgba(255,255,255,0.18)" strokeWidth="2" />
            <circle cx={center} cy={center} r={innerRadius} fill="#050507" stroke="rgba(255,255,255,0.14)" strokeWidth="2" />
          </svg>
        </motion.div>
        <div className="absolute inset-[34%] rounded-full bg-[#050507]/95 border border-white/10 flex items-center justify-center text-center px-3 shadow-[0_0_28px_rgba(0,0,0,0.75)] z-20 pointer-events-none">
          <div>
            <div className="text-[8px] uppercase tracking-[0.28em] text-zinc-500">Resultado</div>
            <div className="mt-2 text-xs font-black uppercase tracking-[0.08em] text-[#bda7ff] break-words">{rouletteName}</div>
          </div>
        </div>
      </div>
      <div className="mt-4 grid grid-cols-3 gap-2 text-center">
        <InfoBox label="Fatias" value={roulettePlayers.length} />
        <InfoBox label="Sorteados" value={draftedIds.length} />
        <InfoBox label="Destino" value={nextDraftTarget} small />
      </div>
    </div>
  );
}

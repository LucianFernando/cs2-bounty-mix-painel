import { useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Plus, Minus, Trophy, RotateCcw, Trash2, Users, Activity, Shield, Edit3, GripVertical, Settings, Download, Upload } from "lucide-react";
import { POINTS, SPIN_DURATION_MS, SAVE_DEBOUNCE_MS, DEFAULT_SECTIONS, SECTION_LABELS } from "./constants.js";
import { secureRandom, createId, isValidBannerUrl, cx, normalizePlayer, normalizePlayerList, normalizeIdList, normalizeSectionOrder, normalizeAppState, loadAppState, saveAppState, exportAppState, importAppState, buildRankingFromPlayers, getPlayerNameMap, namesFromIds, hasDuplicatePlayerIdentity, statButtonClass, pointButtonClass } from "./utils.js";
import InfoBox from "./components/InfoBox.jsx";
import PanelHeader from "./components/PanelHeader.jsx";
import ProgressDots from "./components/ProgressDots.jsx";
import TeamHeader from "./components/TeamHeader.jsx";
import FormInput from "./components/FormInput.jsx";
import ConfirmModal from "./components/ConfirmModal.jsx";
import PointInput from "./components/PointInput.jsx";
import AdminPopup from "./components/AdminPopup.jsx";
import PlayersPanel from "./components/PlayersPanel.jsx";

const initialPlayers = [];

export default function CS2BountyArenaApp() {
  const savedState = normalizeAppState(loadAppState());

  const [players, setPlayers] = useState(() => {
    return savedState?.players ?? initialPlayers;
  });
  const [newName, setNewName] = useState("");
  const [buyin, setBuyin] = useState(() => savedState?.buyin ?? 60);
  const [teamSize, setTeamSize] = useState(() => savedState?.teamSize ?? 5);
  const [teamOne, setTeamOne] = useState(() => savedState?.teamOne ?? []);
  const [teamTwo, setTeamTwo] = useState(() => savedState?.teamTwo ?? []);
  const [waiting, setWaiting] = useState(() => savedState?.waiting ?? []);
  const [round, setRound] = useState(() => savedState?.round ?? 1);
  const [isSpinning, setIsSpinning] = useState(false);
  const [rouletteName, setRouletteName] = useState(() => savedState?.rouletteName ?? "PRONTO");
  const [highlightedWinner, setHighlightedWinner] = useState(null);
  const [draftedIds, setDraftedIds] = useState(() => savedState?.draftedIds ?? []);
  const [wheelRotation, setWheelRotation] = useState(() => savedState?.wheelRotation ?? 0);
  const [history, setHistory] = useState(() => savedState?.history ?? []);
  const [showAdminPopup, setShowAdminPopup] = useState(false);
  const [showTournamentResetConfirm, setShowTournamentResetConfirm] = useState(false);
  const [showOnlyActiveStats, setShowOnlyActiveStats] = useState(() => savedState?.showOnlyActiveStats ?? true);
  const [resetTargetId, setResetTargetId] = useState(null);
  const [layoutEditMode, setLayoutEditMode] = useState(() => savedState?.layoutEditMode ?? false);
  const [draggingSection, setDraggingSection] = useState(null);
  const [sectionOrder, setSectionOrder] = useState(() => normalizeSectionOrder(savedState?.sectionOrder));
  const [currentRoundPoolIds, setCurrentRoundPoolIds] = useState(() => savedState?.currentRoundPoolIds ?? savedState?.players?.map((player) => player.id) ?? []);
  const [roundRecords, setRoundRecords] = useState(() => savedState?.roundRecords ?? []);

  const [tournamentName, setTournamentName] = useState(() => savedState?.tournamentName ?? "TOTALE BOUNTY MIX");
  const [teamOneName, setTeamOneName] = useState(() => savedState?.teamOneName ?? "TEAM 1");
  const [teamTwoName, setTeamTwoName] = useState(() => savedState?.teamTwoName ?? "TEAM 2");
  const [tournamentDescription, setTournamentDescription] = useState(() => savedState?.tournamentDescription ?? "MIX BOUNTY EM LAN");
  const [bannerUrl, setBannerUrl] = useState(() => savedState?.bannerUrl ?? "");
  const [teamOneColor, setTeamOneColor] = useState(() => savedState?.teamOneColor ?? "#6d28ff");
  const [teamTwoColor, setTeamTwoColor] = useState(() => savedState?.teamTwoColor ?? "#00ff95");
  const [queueColor, setQueueColor] = useState(() => savedState?.queueColor ?? "#f59e0b");
  const [pointsConfig, setPointsConfig] = useState(() => savedState?.pointsConfig ?? POINTS);
  const [tournamentFinished, setTournamentFinished] = useState(() => savedState?.tournamentFinished ?? false);

  const saveTimeoutRef = useRef(null);
  const stateRef = useRef({
    players, buyin, teamSize, teamOne, teamTwo, waiting, round, rouletteName,
    draftedIds, wheelRotation, history, layoutEditMode, sectionOrder,
    showOnlyActiveStats, currentRoundPoolIds, roundRecords, tournamentName,
    teamOneName, teamTwoName, tournamentDescription, bannerUrl, teamOneColor, teamTwoColor, queueColor, pointsConfig,
    tournamentFinished,
  });

  stateRef.current = {
    players, buyin, teamSize, teamOne, teamTwo, waiting, round, rouletteName,
    draftedIds, wheelRotation, history, layoutEditMode, sectionOrder,
    showOnlyActiveStats, currentRoundPoolIds, roundRecords, tournamentName,
    teamOneName, teamTwoName, tournamentDescription, bannerUrl, teamOneColor, teamTwoColor, queueColor, pointsConfig,
    tournamentFinished,
  };

  useEffect(() => {
    if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
    saveTimeoutRef.current = setTimeout(() => {
      const s = stateRef.current;
      const normalizedPlayers = normalizePlayerList(s.players);
      const validIds = new Set(normalizedPlayers.map((p) => p.id));
      const safeTeamOne = normalizeIdList(s.teamOne, validIds);
      const safeTeamTwo = normalizeIdList(s.teamTwo, validIds).filter((id) => !safeTeamOne.includes(id));
      const safeWaiting = normalizeIdList(s.waiting, validIds).filter((id) => !safeTeamOne.includes(id) && !safeTeamTwo.includes(id));
      const safeDraftedIds = normalizeIdList([...safeTeamOne, ...safeTeamTwo, ...safeWaiting, ...s.draftedIds], validIds);
      const safeCurrentRoundPoolIds = normalizeIdList(s.currentRoundPoolIds.length ? s.currentRoundPoolIds : normalizedPlayers.map((p) => p.id), validIds);
      saveAppState({
        players: normalizedPlayers,
        buyin: s.buyin,
        teamSize: s.teamSize,
        teamOne: safeTeamOne,
        teamTwo: safeTeamTwo,
        waiting: safeWaiting,
        round: s.round,
        rouletteName: s.rouletteName,
        draftedIds: safeDraftedIds,
        wheelRotation: s.wheelRotation,
        history: s.history,
        layoutEditMode: s.layoutEditMode,
        sectionOrder: s.sectionOrder,
        showOnlyActiveStats: s.showOnlyActiveStats,
        currentRoundPoolIds: safeCurrentRoundPoolIds,
        roundRecords: s.roundRecords,
        tournamentName: s.tournamentName,
        teamOneName: s.teamOneName,
        teamTwoName: s.teamTwoName,
        tournamentDescription: s.tournamentDescription,
        bannerUrl: s.bannerUrl,
        teamOneColor: s.teamOneColor,
        teamTwoColor: s.teamTwoColor,
        queueColor: s.queueColor,
        pointsConfig: s.pointsConfig,
        tournamentFinished: s.tournamentFinished,
      });
    }, SAVE_DEBOUNCE_MS);

    return () => {
      if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
    };
  }, [players, buyin, teamSize, teamOne, teamTwo, waiting, round, rouletteName, draftedIds, wheelRotation, history, layoutEditMode, sectionOrder, showOnlyActiveStats, currentRoundPoolIds, roundRecords, tournamentName, teamOneName, teamTwoName, tournamentDescription, bannerUrl, teamOneColor, teamTwoColor, queueColor, pointsConfig, tournamentFinished]);

  const ranking = useMemo(() => buildRankingFromPlayers(players), [players]);
  const currentChampion = ranking[0] ?? null;

  const lockedIds = useMemo(() => new Set(players.filter((p) => p.locked).map((p) => p.id)), [players]);
  const activeRoundPoolIds = useMemo(() => {
    const validIds = new Set(players.filter((player) => !player.locked).map((player) => player.id));
    const cleanPool = normalizeIdList(currentRoundPoolIds, validIds);
    return cleanPool.length ? cleanPool : players.filter((player) => !player.locked).map((player) => player.id);
  }, [players, currentRoundPoolIds, lockedIds]);

  const activeRoundPool = useMemo(() => {
    const playerMap = new Map(players.map((player) => [player.id, player]));
    return activeRoundPoolIds.map((id) => playerMap.get(id)).filter(Boolean);
  }, [players, activeRoundPoolIds]);

  const draftedSet = useMemo(() => new Set(draftedIds), [draftedIds]);
  const wheelPlayers = useMemo(() => activeRoundPool.filter((player) => !draftedSet.has(player.id)), [activeRoundPool, draftedSet]);
  const allTeamsDrafted = teamOne.length >= teamSize && teamTwo.length >= teamSize;
  const roundReadyToClose = allTeamsDrafted && (teamOne.length + teamTwo.length) === Math.min(activeRoundPoolIds.length, teamSize * 2);

  const nextDraftTarget = useMemo(() => {
    const totalPicked = teamOne.length + teamTwo.length;
    if (totalPicked < teamSize * 2 && totalPicked < activeRoundPoolIds.length) {
      const isTeamOneTurn = totalPicked % 2 === 0;
      return isTeamOneTurn ? `${teamOneName} · Slot ${teamOne.length + 1}` : `${teamTwoName} · Slot ${teamTwo.length + 1}`;
    }
    return `Fila · Posição ${waiting.length + 1}`;
  }, [teamOne.length, teamTwo.length, waiting.length, teamSize, teamOneName, teamTwoName, activeRoundPoolIds.length]);

  const resetTarget = players.find((player) => player.id === resetTargetId);
  const liveDescription = tournamentDescription.replace("Rodada #1", `Rodada #${round}`);

  useEffect(() => {
    if (!allTeamsDrafted) return;

    const picked = new Set([...teamOne, ...teamTwo]);
    const benchFromCurrentPool = activeRoundPoolIds.filter((id) => !picked.has(id));
    const validIds = new Set(players.map((player) => player.id));

    setWaiting((current) => {
      const nextWaiting = normalizeIdList([...current, ...benchFromCurrentPool], validIds).filter((id) => !picked.has(id));
      if (current.length === nextWaiting.length && current.every((id, index) => id === nextWaiting[index])) return current;
      return nextWaiting;
    });
  }, [allTeamsDrafted, activeRoundPoolIds, teamOne, teamTwo, players]);

  function keepScrollPosition(callback) {
    const scrollX = window.scrollX;
    const scrollY = window.scrollY;
    callback();
    requestAnimationFrame(() => {
      window.scrollTo(scrollX, scrollY);
    });
  }

  function addHistory(text) {
    setHistory((current) => [{ id: createId(), text }, ...current.slice(0, 24)]);
  }

  function addPlayer() {
    const name = newName.trim();
    if (!name) return;

    if (hasDuplicatePlayerIdentity(players, name)) {
      addHistory(`Cadastro bloqueado: já existe um player com o mesmo nome ou número (${name}).`);
      setNewName("");
      return;
    }

    const newPlayer = normalizePlayer({
      id: createId(),
      name,
      buyin: Number(buyin || 0),
    });

    setPlayers((current) => [...current, newPlayer]);

    setCurrentRoundPoolIds((current) => {
      if (current.includes(newPlayer.id)) return current;
      return [...current, newPlayer.id];
    });
    setNewName("");
  }

  function removePlayer(id) {
    setPlayers((current) => current.filter((player) => player.id !== id));
    setTeamOne((current) => current.filter((playerId) => playerId !== id));
    setTeamTwo((current) => current.filter((playerId) => playerId !== id));
    setWaiting((current) => current.filter((playerId) => playerId !== id));
    setDraftedIds((current) => current.filter((playerId) => playerId !== id));
    setCurrentRoundPoolIds((current) => current.filter((playerId) => playerId !== id));
  }

  function togglePlayerLock(id) {
    const player = players.find((p) => p.id === id);
    if (!player) return;
    const wasLocked = player.locked;
    const lockedFromTeam = player.lockedFromTeam;

    if (wasLocked) {
      const hasTeams = teamOne.length > 0 || teamTwo.length > 0;
      const canRejoinTeam = lockedFromTeam && hasTeams && players.length <= 10 &&
        ((lockedFromTeam === "teamOne" && teamOne.length < teamSize) ||
         (lockedFromTeam === "teamTwo" && teamTwo.length < teamSize));

      setPlayers((current) => current.map((p) => p.id === id ? { ...p, locked: false, lockedFromTeam: null } : p));

      if (canRejoinTeam) {
        if (lockedFromTeam === "teamOne") {
          setTeamOne((current) => current.includes(id) ? current : [...current, id]);
        } else {
          setTeamTwo((current) => current.includes(id) ? current : [...current, id]);
        }
        setDraftedIds((current) => current.includes(id) ? current : [...current, id]);
        addHistory(`${player.name} foi destravado — volta para ${lockedFromTeam === "teamOne" ? teamOneName : teamTwoName}.`);
      } else if (hasTeams) {
        setWaiting((current) => current.includes(id) ? current : [...current, id]);
        addHistory(`${player.name} foi destravado — volta para a fila.`);
      } else {
        setCurrentRoundPoolIds((current) => current.includes(id) ? current : [...current, id]);
        addHistory(`${player.name} foi destravado — volta para a roleta.`);
      }
    } else {
      const wasInTeamOne = teamOne.includes(id);
      const wasInTeamTwo = teamTwo.includes(id);
      const fromTeam = wasInTeamOne ? "teamOne" : wasInTeamTwo ? "teamTwo" : null;

      setPlayers((current) => current.map((p) => p.id === id ? { ...p, locked: true, lockedFromTeam: fromTeam } : p));

      const cleanTeamOne = teamOne.filter((pid) => pid !== id);
      const cleanTeamTwo = teamTwo.filter((pid) => pid !== id);
      const usedIds = new Set([...cleanTeamOne, ...cleanTeamTwo]);

      let candidate1 = null;
      let candidate2 = null;
      if (wasInTeamOne || wasInTeamTwo) {
        for (const wid of waiting) {
          if (wid === id || usedIds.has(wid)) continue;
          if (!candidate1) { candidate1 = wid; usedIds.add(wid); continue; }
          if (!candidate2) { candidate2 = wid; break; }
        }
      }

      setTeamOne(() => {
        if (wasInTeamOne && candidate1 && cleanTeamOne.length < teamSize) return [...cleanTeamOne, candidate1];
        return cleanTeamOne;
      });
      setTeamTwo(() => {
        if (wasInTeamTwo && candidate2 && cleanTeamTwo.length < teamSize) return [...cleanTeamTwo, candidate2];
        if (wasInTeamTwo && !candidate2 && candidate1 && cleanTeamTwo.length < teamSize) return [...cleanTeamTwo, candidate1];
        return cleanTeamTwo;
      });
      setWaiting((current) => current.filter((pid) => pid !== id && pid !== candidate1 && pid !== candidate2));
      setDraftedIds((current) => current.filter((pid) => pid !== id));
      setCurrentRoundPoolIds((current) => current.filter((pid) => pid !== id));
      addHistory(`${player.name} foi travado — não participa mais dos sorteios.`);
    }
  }

  function shuffleArraySecure(arr) {
    const shuffled = [...arr];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = secureRandom(i + 1);
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled;
  }

  const drawingRef = useRef(false);

  function applyDrawWinner(winner, destination) {
    const totalPicked = teamOne.length + teamTwo.length;
    const shouldGoTeamOne = totalPicked % 2 === 0;

    if (totalPicked < teamSize * 2) {
      if (shouldGoTeamOne) {
        setTeamOne((current) => (current.includes(winner.id) ? current : [...current, winner.id]));
      } else {
        setTeamTwo((current) => (current.includes(winner.id) ? current : [...current, winner.id]));
      }
    }

    setDraftedIds((current) => (current.includes(winner.id) ? current : [...current, winner.id]));
    setRouletteName(winner.name);
    setHighlightedWinner({ name: winner.name, target: destination });
    addHistory(`Rodada ${round}: ${winner.name} foi sorteado para ${destination}.`);
  }

  function pickWheelWinner() {
    const winnerIndex = secureRandom(wheelPlayers.length);
    const winner = wheelPlayers[winnerIndex];
    const segmentAngle = 360 / Math.max(wheelPlayers.length, 1);
    const targetAngle = 360 - (winnerIndex * segmentAngle + segmentAngle / 2);
    const currentMod = ((wheelRotation % 360) + 360) % 360;
    let delta = targetAngle - currentMod;
    if (delta <= 0) delta += 360;
    const snapRotation = wheelRotation + delta;
    const spinRotation = wheelRotation + 360 * 6 + targetAngle;
    return { winner, destination: nextDraftTarget, snapRotation, spinRotation };
  }

  const drawDisabled = isSpinning || activeRoundPool.length < teamSize * 2 || wheelPlayers.length === 0 || allTeamsDrafted;

  function drawTeams(instant = false) {
    if (drawDisabled) return;

    const { winner, destination, snapRotation, spinRotation } = pickWheelWinner();
    setHighlightedWinner(null);

    if (instant) {
      setWheelRotation(snapRotation);
      applyDrawWinner(winner, destination);
      return;
    }

    setIsSpinning(true);
    setWheelRotation(spinRotation);
    setRouletteName("GIRANDO...");

    setTimeout(() => {
      applyDrawWinner(winner, destination);
      setIsSpinning(false);
      setWheelRotation((r) => ((r % 360) + 360) % 360);
    }, SPIN_DURATION_MS);
  }

  function closeRound(winnerSide) {
    if (!roundReadyToClose) return;

    const winnerIds = winnerSide === "teamOne" ? teamOne : teamTwo;
    const loserIds = winnerSide === "teamOne" ? teamTwo : teamOne;
    const winnerName = winnerSide === "teamOne" ? teamOneName : teamTwoName;
    const loserName = winnerSide === "teamOne" ? teamTwoName : teamOneName;
    const nameMap = getPlayerNameMap(players);
    const validIds = new Set(players.map((player) => player.id));

    const pickedIds = new Set([...teamOne, ...teamTwo]);
    const benchFromCurrentPool = activeRoundPoolIds.filter((id) => !pickedIds.has(id));
    const currentQueueIds = normalizeIdList([...waiting, ...benchFromCurrentPool], validIds).filter((id) => !pickedIds.has(id));

    const nextRoundPoolIds = normalizeIdList([...winnerIds, ...currentQueueIds], validIds);
    const nextWaitingIds = normalizeIdList(loserIds, validIds);

    setPlayers((current) => current.map((player) => {
      if (winnerIds.includes(player.id)) {
        return normalizePlayer({
          ...player,
          coins: player.coins + Number(pointsConfig.win || 0),
          wins: player.wins + 1,
        });
      }

      if (loserIds.includes(player.id)) {
        return normalizePlayer({
          ...player,
          coins: player.coins + Number(pointsConfig.loss || 0),
          losses: player.losses + 1,
        });
      }

      return player;
    }));

    const pointsApplied = [
      ...winnerIds.map((id) => ({
        id,
        name: nameMap.get(id) || "Player removido",
        team: winnerName,
        result: "win",
        points: Number(pointsConfig.win || 0),
      })),
      ...loserIds.map((id) => ({
        id,
        name: nameMap.get(id) || "Player removido",
        team: loserName,
        result: "loss",
        points: Number(pointsConfig.loss || 0),
      })),
    ];

    const record = {
      id: createId(),
      round,
      createdAt: new Date().toISOString(),
      teamOneName,
      teamTwoName,
      teamOne: namesFromIds(teamOne, nameMap),
      teamTwo: namesFromIds(teamTwo, nameMap),
      bench: namesFromIds(currentQueueIds, nameMap),
      nextPool: namesFromIds(nextRoundPoolIds, nameMap),
      nextWaiting: namesFromIds(nextWaitingIds, nameMap),
      winner: winnerName,
      loser: loserName,
      pointsApplied,
    };

    setRoundRecords((current) => [record, ...current]);
    addHistory(`Rodada ${round} encerrada: ${winnerName} venceu. Próximo sorteio: vencedor + fila. ${loserName} ficou na fila.`);

    setCurrentRoundPoolIds(nextRoundPoolIds);
    setWaiting(nextWaitingIds);
    setTeamOne([]);
    setTeamTwo([]);
    setDraftedIds([]);
    setWheelRotation(0);
    setRouletteName("PRONTO");
    setHighlightedWinner(null);
    setRound((current) => current + 1);
  }

  function resetRouletteDraft() {
    setTeamOne([]);
    setTeamTwo([]);
    setWaiting([]);
    setDraftedIds([]);
    setCurrentRoundPoolIds(players.map((player) => player.id));
    setWheelRotation(0);
    setRouletteName("PRONTO");
    setHighlightedWinner(null);
    addHistory(`Roleta resetada. A rodada ${round} será sorteada novamente.`);
  }

  function updatePlayer(id, patch) {
    setPlayers((current) => current.map((player) => (player.id === id ? normalizePlayer({ ...player, ...patch(normalizePlayer(player)) }) : player)));
  }

  function applyEvent(id, event) {
    const player = players.find((p) => p.id === id);
    if (!player || player.locked) return;
    const map = {
      win: { label: "vitória", coins: pointsConfig.win, field: "wins" },
      loss: { label: "derrota", coins: pointsConfig.loss, field: "losses" },
      knifeKill: { label: "kill de faca", coins: pointsConfig.knifeKill, field: "knifeKills" },
      knifeDeath: { label: "morte por faca", coins: pointsConfig.knifeDeath, field: "knifeDeaths" },
      zeusKill: { label: "kill de Zeus", coins: pointsConfig.zeusKill, field: "zeusKills" },
      zeusDeath: { label: "morte por Zeus", coins: pointsConfig.zeusDeath, field: "zeusDeaths" },
      ace: { label: "ACE clutch", coins: pointsConfig.ace, field: "aces" },
      aceVictim: { label: "morreu no ACE clutch", coins: pointsConfig.aceVictim, field: "aceDeaths" },
    };
    const action = map[event];
    if (!action) return;
    keepScrollPosition(() => {
      updatePlayer(id, (old) => ({ coins: old.coins + action.coins, [action.field]: old[action.field] + 1 }));
      addHistory(`${player.name}: ${action.label} (${action.coins > 0 ? "+" : ""}${action.coins} moedas).`);
    });
  }

  function adjustManualCoin(id, amount) {
    const player = players.find((p) => p.id === id);
    if (!player || player.locked) return;
    keepScrollPosition(() => {
      updatePlayer(id, (old) => ({ coins: old.coins + amount }));
      addHistory(`${player.name}: ajuste manual ${amount > 0 ? "+" : ""}${amount} moeda.`);
    });
  }

  function confirmResetPlayerCounter() {
    if (!resetTarget) return;
    updatePlayer(resetTarget.id, () => ({
      coins: 0,
      wins: 0,
      losses: 0,
      knifeKills: 0,
      knifeDeaths: 0,
      zeusKills: 0,
      zeusDeaths: 0,
      aces: 0,
      aceDeaths: 0,
    }));
    addHistory(`${resetTarget.name}: contador individual zerado.`);
    setResetTargetId(null);
  }

  function confirmResetTournament() {
    setShowTournamentResetConfirm(false);
    setPlayers([]);
    setTeamOne([]);
    setTeamTwo([]);
    setWaiting([]);
    setDraftedIds([]);
    setCurrentRoundPoolIds([]);
    setRoundRecords([]);
    setWheelRotation(0);
    setRound(1);
    setHistory([]);
    setRouletteName("PRONTO");
    setHighlightedWinner(null);
    setTournamentFinished(false);
  }

  function moveSection(fromId, toId) {
    if (!fromId || !toId || fromId === toId) return;
    setSectionOrder((current) => {
      const next = [...current];
      const fromIndex = next.indexOf(fromId);
      const toIndex = next.indexOf(toId);
      if (fromIndex < 0 || toIndex < 0) return current;
      const [removed] = next.splice(fromIndex, 1);
      next.splice(toIndex, 0, removed);
      return next;
    });
  }

  function SectionShell({ key, id, children }) {
    return (
      <motion.section
        key={key}
        layout
        id={`section-${id}`}
        draggable={layoutEditMode}
        onDragStart={() => setDraggingSection(id)}
        onDragOver={(event) => event.preventDefault()}
        onDrop={() => {
          moveSection(draggingSection, id);
          setDraggingSection(null);
        }}
        className={cx("scroll-mt-24", layoutEditMode && "cursor-move ring-1 ring-[#6d28ff]/40 rounded-xl")}
      >
        {layoutEditMode && (
          <div className="mb-2 flex flex-col items-center justify-center gap-2 rounded-lg border border-[#6d28ff]/30 bg-[#6d28ff]/10 px-3 py-2 text-xs font-black uppercase tracking-[0.18em] text-[#bda7ff]">
            <span>{SECTION_LABELS[id]}</span>
            <span className="flex items-center gap-2"><GripVertical size={16} /> Arraste para reordenar</span>
          </div>
        )}
        {children}
      </motion.section>
    );
  }

  function PizzaRoulette() {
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

  function RankingPanel({ compact = false } = {}) {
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

  function LastPickedPanel() {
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

  function DestinationPanel() {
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

  function ConfigPanel() {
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


  function DraftOrderPanel() {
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

  function DraftGroup({ label, ids, activeColor, offset, min }) {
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

  function ScoreboardTable() {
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

  function HistoryPanel() {
    return (
      <div className="bg-[#0b0b10]/95 border border-white/5 rounded-lg overflow-hidden">
        <PanelHeader icon={<Activity size={14} className="text-[#00ff95]" />} title="Histórico" />
        <div className="p-3 space-y-2 max-h-[280px] overflow-auto">
          {history.length ? history.map((item) => <div key={item.id} className="bg-white/[0.025] border border-white/5 rounded-md p-3 text-xs leading-relaxed text-zinc-400">{item.text}</div>) : <div className="text-zinc-500 text-sm text-center py-10">Ainda não há eventos.</div>}
        </div>
      </div>
    );
  }

  function RoundRecordsPanel() {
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

  const visibleSections = sectionOrder.filter(() => true);

  const SECTION_COMPONENTS = useMemo(() => ({
    roulette: <div className="bg-[#07070b]/80 border border-white/5 rounded-lg p-4 sm:p-6 min-h-[610px] flex flex-col justify-center overflow-hidden relative"><div className="absolute inset-0 pointer-events-none bg-[radial-gradient(circle_at_center,rgba(109,40,255,0.12),transparent_42%)]" /><button onClick={resetRouletteDraft} disabled={isSpinning} className="absolute top-3 right-3 z-20 text-[9px] uppercase tracking-[0.2em] text-zinc-600 hover:text-zinc-300 font-black px-2 py-1 rounded bg-white/[0.03] hover:bg-white/[0.06] border border-white/5 transition-all disabled:opacity-30"><RotateCcw size={11} className="inline mr-1" />Reset</button><div className="relative z-10 flex flex-col items-center"><div className="w-full max-w-[720px]"><PizzaRoulette /></div><div className="mt-4 w-full max-w-[720px] grid grid-cols-1 sm:grid-cols-2 gap-3"><button onClick={() => drawTeams(false)} disabled={drawDisabled} className="bg-[#6d28ff] hover:bg-[#5b20db] disabled:bg-zinc-900 disabled:text-zinc-500 rounded-md px-6 py-4 font-black uppercase tracking-[0.2em] text-xs transition-all active:scale-[0.99] shadow-[0_0_30px_rgba(109,40,255,0.45)]">{allTeamsDrafted ? "Rodada pronta" : isSpinning ? "Girando..." : "Girar roleta"}</button><button onClick={() => drawTeams(true)} disabled={drawDisabled} className="bg-[#00ff95]/15 hover:bg-[#00ff95]/25 disabled:bg-zinc-900 disabled:text-zinc-500 border border-[#00ff95]/25 rounded-md px-6 py-4 font-black uppercase tracking-[0.2em] text-xs text-[#00ff95] transition-all active:scale-[0.99]">{allTeamsDrafted ? "Rodada pronta" : "Sortear instantâneo"}</button></div></div></div>,
    lastPicked: <LastPickedPanel />,
    destination: <DestinationPanel />,
    config: <ConfigPanel />,
    players: <PlayersPanel newName={newName} setNewName={setNewName} buyin={buyin} setBuyin={setBuyin} players={players} addPlayer={addPlayer} removePlayer={removePlayer} togglePlayerLock={togglePlayerLock} />,
    draftOrder: <DraftOrderPanel />,
    stats: <ScoreboardTable />,
    ranking: <RankingPanel />,
    history: <HistoryPanel />,
    rounds: <RoundRecordsPanel />,
  }), [players, teamOne, teamTwo, waiting, round, rouletteName, draftedIds, wheelRotation, isSpinning, highlightedWinner, showOnlyActiveStats, teamSize, tournamentFinished, history, roundRecords, currentRoundPoolIds, pointsConfig, newName, buyin, ranking, wheelPlayers, nextDraftTarget, drawDisabled, allTeamsDrafted, layoutEditMode, draggingSection, sectionOrder, teamOneColor, teamTwoColor, queueColor, teamOneName, teamTwoName]);

  return (
    <div className="min-h-screen bg-[#040406] text-white font-sans overflow-x-hidden selection:bg-[#6d28ff]/40">
      <div className="fixed inset-0 pointer-events-none opacity-[0.06] bg-[radial-gradient(circle_at_center,#ffffff_1px,transparent_1px)] bg-[size:22px_22px]" />
      <div className="fixed inset-0 pointer-events-none bg-[radial-gradient(circle_at_50%_0%,rgba(109,40,255,0.16),transparent_36%),linear-gradient(180deg,transparent,rgba(0,0,0,0.65))]" />

      {showAdminPopup && <AdminPopup setShowAdminPopup={setShowAdminPopup} tournamentName={tournamentName} setTournamentName={setTournamentName} teamOneName={teamOneName} setTeamOneName={setTeamOneName} teamTwoName={teamTwoName} setTeamTwoName={setTeamTwoName} tournamentDescription={tournamentDescription} setTournamentDescription={setTournamentDescription} bannerUrl={bannerUrl} setBannerUrl={setBannerUrl} teamOneColor={teamOneColor} setTeamOneColor={setTeamOneColor} teamTwoColor={teamTwoColor} setTeamTwoColor={setTeamTwoColor} queueColor={queueColor} setQueueColor={setQueueColor} pointsConfig={pointsConfig} setPointsConfig={setPointsConfig} />}
      {showTournamentResetConfirm && <ConfirmModal title="Resetar campeonato?" text="Isso vai apagar os players e zerar moedas, estatísticas, times, fila, roleta, ranking e histórico do campeonato inteiro." onCancel={() => setShowTournamentResetConfirm(false)} onConfirm={confirmResetTournament} />}
      {resetTarget && <ConfirmModal title="Zerar contador?" text={`Isso vai zerar moedas, vitórias, derrotas, faca, Zeus, ACE clutch e perdas de ACE de ${resetTarget.name}.`} onCancel={() => setResetTargetId(null)} onConfirm={confirmResetPlayerCounter} />}

      <main className="relative z-10 p-3 sm:p-5 max-w-[1800px] mx-auto">
        <header className="relative border border-white/10 bg-[#050507]/90 rounded-lg overflow-hidden shadow-[0_0_80px_rgba(0,0,0,0.7)]">
          <div className="absolute top-2 left-2 w-3 h-3 border-l-2 border-t-2 border-[#6d28ff]" />
          <div className="absolute top-2 right-2 w-3 h-3 border-r-2 border-t-2 border-[#6d28ff]" />
          <div className="absolute bottom-2 left-2 w-3 h-3 border-l-2 border-b-2 border-[#6d28ff]" />
          <div className="absolute bottom-2 right-2 w-3 h-3 border-r-2 border-b-2 border-[#6d28ff]" />
          <div className="p-4 sm:p-6">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-6">
              <div className="inline-flex items-center gap-2 px-3 py-2 rounded-md bg-[#00ff95]/10 border border-[#00ff95]/20 text-[#00ff95] text-[10px] font-black uppercase tracking-[0.28em] w-fit"><span className="w-2 h-2 rounded-full bg-[#00ff95] animate-pulse" /> Picking Players</div>
              <div className="flex items-center gap-2 text-[10px] uppercase tracking-[0.25em] text-zinc-500"><Shield size={13} /> Sistema KNLS</div>
            </div>
            <div className="text-center mb-6">
              <div className="text-[10px] uppercase tracking-[0.5em] text-zinc-500 mb-2">Torneio</div>
              <h1 className="text-3xl sm:text-5xl lg:text-7xl font-black uppercase tracking-tight text-white drop-shadow-[5px_5px_0_rgba(109,40,255,0.35)]">{tournamentName}</h1>
            </div>
            <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 sm:gap-6">
              {TeamHeader({ side: "Lineup 1", name: teamOneName, tag: "T1" })}
              <div className="w-12 h-12 sm:w-16 sm:h-16 border border-white/10 bg-black/30 flex items-center justify-center text-sm sm:text-xl font-black tracking-[0.28em] text-zinc-300">VS</div>
              {TeamHeader({ side: "Lineup 2", name: teamTwoName, tag: "T2", right: true })}
            </div>
            <div className="mt-6 pt-4 border-t border-white/10 text-center text-[10px] uppercase tracking-[0.4em] text-zinc-500">{liveDescription}</div>
          </div>
        </header>

        {isValidBannerUrl(bannerUrl) && <section className="mt-4 rounded-lg overflow-hidden border border-white/5 bg-[#0b0b10]/95"><div className="aspect-video"><img src={bannerUrl} alt="Banner do torneio" className="w-full h-full object-cover" /></div></section>}

        <nav className="mt-4 bg-[#0b0b10]/80 border border-white/5 rounded-lg overflow-x-auto sticky top-2 z-30 backdrop-blur-md">
          <div className="flex flex-wrap justify-center px-3">
            {[
              { label: "Sorteio", sectionId: "roulette" },
              { label: "Player", sectionId: "players" },
              { label: "Rank", sectionId: "ranking" },
              { label: "Rodadas", sectionId: "rounds" },
              { label: "Estatísticas", sectionId: "stats" },
              { label: "Bounty Rank", sectionId: "ranking" },
              { label: "Histórico", sectionId: "history" },
              { label: "Configurações", sectionId: "config" },
            ].map((item) => (
              <button
                key={item.sectionId}
                onClick={() => document.getElementById(`section-${item.sectionId}`)?.scrollIntoView({ behavior: "smooth", block: "start" })}
                className="px-4 py-4 text-xs font-black uppercase tracking-[0.16em] border-b-2 border-transparent text-zinc-500 hover:text-zinc-300 transition-all"
              >
                {item.label}
              </button>
            ))}
          </div>
        </nav>

        {roundReadyToClose && (
          <section className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
            <button onClick={() => closeRound("teamOne")} className="w-full bg-[#00ff95]/10 hover:bg-[#00ff95]/20 border border-[#00ff95]/20 rounded-md p-4 font-black text-[#00ff95] transition-all uppercase tracking-[0.2em] text-xs">
              {teamOneName} venceu a rodada
            </button>
            <button onClick={() => closeRound("teamTwo")} className="w-full bg-[#6d28ff]/15 hover:bg-[#6d28ff]/25 border border-[#6d28ff]/25 rounded-md p-4 font-black text-[#bda7ff] transition-all uppercase tracking-[0.2em] text-xs">
              {teamTwoName} venceu a rodada
            </button>
          </section>
        )}

        <section className="mt-4 flex flex-col gap-4">
          {visibleSections.map((sectionId) => SectionShell({ key: sectionId, id: sectionId, children: SECTION_COMPONENTS[sectionId] }))}
        </section>

        <section className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
          <button onClick={() => setShowAdminPopup(true)} className="w-full bg-[#6d28ff]/15 hover:bg-[#6d28ff]/25 border border-[#6d28ff]/25 rounded-md p-4 font-black text-[#bda7ff] transition-all flex items-center justify-center gap-2 uppercase tracking-[0.2em] text-xs"><Edit3 size={16} /> Editar textos / pontos</button>
          <button onClick={() => setShowTournamentResetConfirm(true)} className="w-full bg-red-500/10 hover:bg-red-500/20 border border-red-500/20 rounded-md p-4 font-black text-red-200 transition-all flex items-center justify-center gap-2 uppercase tracking-[0.2em] text-xs"><RotateCcw size={16} /> Resetar campeonato</button>
        </section>
        <section className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
          <button onClick={exportAppState} className="w-full bg-[#00ff95]/10 hover:bg-[#00ff95]/20 border border-[#00ff95]/20 rounded-md p-4 font-black text-[#00ff95] transition-all flex items-center justify-center gap-2 uppercase tracking-[0.2em] text-xs"><Download size={16} /> Exportar backup</button>
          <label className="w-full bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 rounded-md p-4 font-black text-zinc-300 transition-all flex items-center justify-center gap-2 uppercase tracking-[0.2em] text-xs cursor-pointer">
            <Upload size={16} /> Importar backup
            <input type="file" accept=".json" className="hidden" onChange={async (e) => {
              const file = e.target.files?.[0];
              if (!file) return;
              try {
                const imported = await importAppState(file);
                const normalized = normalizeAppState(imported);
                if (normalized) {
                  window.localStorage.setItem("cs2-bounty-state", JSON.stringify({ ...normalized, _v: STATE_VERSION }));
                  window.location.reload();
                }
              } catch (err) {
                alert("Erro ao importar: " + err.message);
              }
              e.target.value = "";
            }} />
          </label>
        </section>

        <section className="mt-4 flex flex-col gap-4">
          <div className="bg-[#0b0b10]/95 border border-white/5 rounded-lg p-4 flex flex-col sm:flex-row gap-3 sm:items-center justify-between">
            <div><div className="text-[10px] uppercase tracking-[0.3em] text-[#00ff95] font-black">Layout</div><div className="text-sm text-zinc-400 mt-1">Ative o modo edição e arraste qualquer seção para mudar a ordem.</div></div>
            <div className="flex gap-2"><button onClick={() => setLayoutEditMode((current) => !current)} className={cx("rounded-md px-4 py-3 text-xs font-black uppercase tracking-[0.18em] border transition-all", layoutEditMode ? "bg-[#6d28ff] border-[#6d28ff] text-white" : "bg-white/[0.04] border-white/10 text-zinc-300 hover:bg-white/[0.08]")}>{layoutEditMode ? "Sair do modo edição" : "Editar layout"}</button><button onClick={() => setSectionOrder(DEFAULT_SECTIONS)} className="rounded-md px-4 py-3 text-xs font-black uppercase tracking-[0.18em] border bg-white/[0.04] border-white/10 text-zinc-300 hover:bg-white/[0.08]">Ordem padrão</button></div>
          </div>
        </section>
      </main>
    </div>
  );

}

import { useEffect, useMemo, useState, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Plus, Minus, Trophy, RotateCcw, Trash2, Users, Activity, Shield, Edit3, GripVertical, Settings } from "lucide-react";

const POINTS = {
  win: 8,
  loss: -8,
  knifeKill: 3,
  knifeDeath: -3,
  zeusKill: 3,
  zeusDeath: -3,
  ace: 5,
  aceVictim: -1,
};

function createId() {
  return `id-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

const initialPlayers = [];
const PLAYER_STAT_DEFAULTS = {
  coins: 0,
  wins: 0,
  losses: 0,
  knifeKills: 0,
  knifeDeaths: 0,
  zeusKills: 0,
  zeusDeaths: 0,
  aces: 0,
  aceDeaths: 0,
};
const DEFAULT_SECTIONS = [
  "roulette",
  "lastPicked",
  "destination",
  "players",
  "draftOrder",
  "stats",
  "winner",
  "ranking",
  "history",
  "rounds",
  "config",
];

const SECTION_LABELS = {
  roulette: "Roleta",
  lastPicked: "Último sorteado",
  destination: "Destino atual",
  config: "Configurações",
  players: "Players",
  draftOrder: "Ordem do sorteio",
  stats: "Estatísticas",
  winner: "Vencedor",
  ranking: "Ranking",
  history: "Histórico",
  rounds: "Rodadas jogadas",
};

function normalizeSectionOrder(order) {
  if (!Array.isArray(order)) return DEFAULT_SECTIONS;

  const validSections = new Set(DEFAULT_SECTIONS);
  const seen = new Set();

  const cleanOrder = order.filter((sectionId) => {
    if (!validSections.has(sectionId) || seen.has(sectionId)) return false;
    seen.add(sectionId);
    return true;
  });

  const missingSections = DEFAULT_SECTIONS.filter((sectionId) => !seen.has(sectionId));

  return [...cleanOrder, ...missingSections];
}


function cx(...classes) {
  return classes.filter(Boolean).join(" ");
}

function loadAppState() {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem("cs2-bounty-state");
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function toNumber(value, fallback = 0) {
  const number = Number(value);
  return Number.isFinite(number) ? number : fallback;
}

function normalizePlayer(player) {
  return {
    ...PLAYER_STAT_DEFAULTS,
    ...player,
    buyin: toNumber(player?.buyin, 0),
    coins: toNumber(player?.coins, PLAYER_STAT_DEFAULTS.coins),
    wins: toNumber(player?.wins, PLAYER_STAT_DEFAULTS.wins),
    losses: toNumber(player?.losses, PLAYER_STAT_DEFAULTS.losses),
    knifeKills: toNumber(player?.knifeKills, PLAYER_STAT_DEFAULTS.knifeKills),
    knifeDeaths: toNumber(player?.knifeDeaths, PLAYER_STAT_DEFAULTS.knifeDeaths),
    zeusKills: toNumber(player?.zeusKills, PLAYER_STAT_DEFAULTS.zeusKills),
    zeusDeaths: toNumber(player?.zeusDeaths, PLAYER_STAT_DEFAULTS.zeusDeaths),
    aces: toNumber(player?.aces, PLAYER_STAT_DEFAULTS.aces),
    aceDeaths: toNumber(player?.aceDeaths, PLAYER_STAT_DEFAULTS.aceDeaths),
  };
}

function normalizePlayerList(players) {
  if (!Array.isArray(players)) return initialPlayers;
  const seen = new Set();
  return players.filter((player) => {
    if (!player?.id || seen.has(player.id)) return false;
    seen.add(player.id);
    return true;
  }).map(normalizePlayer);
}

function normalizeIdList(ids, validIds) {
  if (!Array.isArray(ids)) return [];
  const seen = new Set();
  return ids.filter((id) => {
    if (!validIds.has(id) || seen.has(id)) return false;
    seen.add(id);
    return true;
  });
}

function normalizeAppState(state) {
  if (!state) return null;
  const players = normalizePlayerList(state.players);
  const validIds = new Set(players.map((player) => player.id));
  const teamOne = normalizeIdList(state.teamOne, validIds);
  const teamTwoTaken = new Set(teamOne);
  const teamTwo = normalizeIdList(state.teamTwo, validIds).filter((id) => !teamTwoTaken.has(id));
  const draftedTaken = new Set([...teamOne, ...teamTwo]);
  const waiting = normalizeIdList(state.waiting, validIds).filter((id) => !draftedTaken.has(id));
  const draftedIds = normalizeIdList([...teamOne, ...teamTwo, ...waiting, ...(state.draftedIds ?? [])], validIds);
  const currentRoundPoolIds = normalizeIdList(state.currentRoundPoolIds ?? players.map((player) => player.id), validIds);
  const roundRecords = Array.isArray(state.roundRecords) ? state.roundRecords : [];
  return {
    ...state,
    players,
    teamOne,
    teamTwo,
    waiting,
    draftedIds,
    currentRoundPoolIds,
    roundRecords,
    sectionOrder: normalizeSectionOrder(state.sectionOrder),
  };
}

function saveAppState(state) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem("cs2-bounty-state", JSON.stringify(state));
  } catch {
    // Ignore storage write errors
  }
}

function buildRankingFromPlayers(players = []) {
  return [...players].sort((a, b) => b.coins - a.coins || b.wins - a.wins || a.name.localeCompare(b.name));
}

function getPlayerNameMap(players = []) {
  return new Map(players.map((player) => [player.id, player.name]));
}

function namesFromIds(ids = [], nameMap = new Map()) {
  return ids.map((id) => nameMap.get(id) || "Player removido");
}

function normalizePlayerNameKey(name = "") {
  return String(name).trim().toLowerCase().replace(/\s+/g, " ");
}

function normalizePlayerNumberKey(name = "") {
  const onlyDigits = String(name).replace(/\D/g, "");
  return onlyDigits || null;
}

function hasDuplicatePlayerIdentity(players = [], name = "") {
  const nameKey = normalizePlayerNameKey(name);
  const numberKey = normalizePlayerNumberKey(name);

  return players.some((player) => {
    const existingNameKey = normalizePlayerNameKey(player.name);
    const existingNumberKey = normalizePlayerNumberKey(player.name);

    if (existingNameKey === nameKey) return true;
    if (numberKey && existingNumberKey && existingNumberKey === numberKey) return true;

    return false;
  });
}

const HUD_API_PATH = "/api/hud";
const HUD_POLL_MS = 1500;

function saveHudState(payload) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem("cs2-bounty-hud", JSON.stringify(payload));
  } catch {
    // Ignore storage write errors
  }
}

function getRankingFromHudPayload(payload) {
  if (!payload) return null;
  if (Array.isArray(payload.ranking)) return payload.ranking;
  if (Array.isArray(payload.players)) return buildRankingFromPlayers(payload.players);
  return null;
}

async function publishHudState(payload) {
  saveHudState(payload);
  try {
    const response = await fetch(HUD_API_PATH, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    return response.ok;
  } catch {
    return false;
  }
}

function getHudPageUrl() {
  if (typeof window === "undefined") return "";
  return `${window.location.origin}${window.location.pathname}?hud=1`;
}

function loadHudState() {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem("cs2-bounty-hud");
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function statButtonClass(type = "default") {
  const base = "min-h-9 rounded-md px-2 py-2 text-[10px] font-black uppercase tracking-[0.12em] transition-all border active:scale-95 leading-tight";
  if (type === "plus") return `${base} bg-[#00ff95]/10 text-[#00ff95] border-[#00ff95]/20 hover:bg-[#00ff95]/20`;
  if (type === "minus") return `${base} bg-red-500/10 text-red-300 border-red-500/20 hover:bg-red-500/20`;
  if (type === "purple") return `${base} bg-[#6d28ff]/15 text-[#bda7ff] border-[#6d28ff]/25 hover:bg-[#6d28ff]/25`;
  return `${base} bg-white/[0.04] text-zinc-300 border-white/10 hover:bg-white/[0.08]`;
}

export default function CS2BountyArenaApp() {
  const savedState = normalizeAppState(loadAppState());
  const isHudPage = typeof window !== "undefined" && new URLSearchParams(window.location.search).get("hud") === "1";

  useEffect(() => {
    if (!isHudPage || typeof document === "undefined") return undefined;
    document.documentElement.classList.add("obs-hud");
    document.body.classList.add("obs-hud");
    document.title = "CS2 Bounty HUD";
    return () => {
      document.documentElement.classList.remove("obs-hud");
      document.body.classList.remove("obs-hud");
    };
  }, [isHudPage]);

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
  const [showRankHud, setShowRankHud] = useState(false);
  const [showAdminPopup, setShowAdminPopup] = useState(false);
  const [showTournamentResetConfirm, setShowTournamentResetConfirm] = useState(false);
  const [showWinnerPopup, setShowWinnerPopup] = useState(false);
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
  const [pointsConfig, setPointsConfig] = useState(() => savedState?.pointsConfig ?? POINTS);

  useEffect(() => {
    if (isHudPage) return;

    const normalizedPlayers = normalizePlayerList(players);
    const validIds = new Set(normalizedPlayers.map((player) => player.id));
    const safeTeamOne = normalizeIdList(teamOne, validIds);
    const safeTeamTwo = normalizeIdList(teamTwo, validIds).filter((id) => !safeTeamOne.includes(id));
    const safeWaiting = normalizeIdList(waiting, validIds).filter((id) => !safeTeamOne.includes(id) && !safeTeamTwo.includes(id));
    const safeDraftedIds = normalizeIdList([...safeTeamOne, ...safeTeamTwo, ...safeWaiting, ...draftedIds], validIds);
    const safeCurrentRoundPoolIds = normalizeIdList(currentRoundPoolIds.length ? currentRoundPoolIds : normalizedPlayers.map((player) => player.id), validIds);

    saveAppState({
      players: normalizedPlayers,
      buyin,
      teamSize,
      teamOne: safeTeamOne,
      teamTwo: safeTeamTwo,
      waiting: safeWaiting,
      round,
      rouletteName,
      draftedIds: safeDraftedIds,
      wheelRotation,
      history,
      layoutEditMode,
      sectionOrder,
      showOnlyActiveStats,
      currentRoundPoolIds: safeCurrentRoundPoolIds,
      roundRecords,
      tournamentName,
      teamOneName,
      teamTwoName,
      tournamentDescription,
      bannerUrl,
      pointsConfig,
    });
  }, [isHudPage, players, buyin, teamSize, teamOne, teamTwo, waiting, round, rouletteName, draftedIds, wheelRotation, history, layoutEditMode, sectionOrder, showOnlyActiveStats, currentRoundPoolIds, roundRecords, tournamentName, teamOneName, teamTwoName, tournamentDescription, bannerUrl, pointsConfig]);

  const ranking = useMemo(() => buildRankingFromPlayers(players), [players]);
  const currentChampion = ranking[0] ?? null;

  const championBreakdown = useMemo(() => {
    if (!currentChampion) return [];

    return [
      {
        label: "Vitórias",
        count: currentChampion.wins,
        points: currentChampion.wins * Number(pointsConfig.win || 0),
        value: Number(pointsConfig.win || 0),
        positive: Number(pointsConfig.win || 0) >= 0,
      },
      {
        label: "Derrotas",
        count: currentChampion.losses,
        points: currentChampion.losses * Number(pointsConfig.loss || 0),
        value: Number(pointsConfig.loss || 0),
        positive: Number(pointsConfig.loss || 0) >= 0,
      },
      {
        label: "Kills de faca",
        count: currentChampion.knifeKills,
        points: currentChampion.knifeKills * Number(pointsConfig.knifeKill || 0),
        value: Number(pointsConfig.knifeKill || 0),
        positive: Number(pointsConfig.knifeKill || 0) >= 0,
      },
      {
        label: "Mortes por faca",
        count: currentChampion.knifeDeaths,
        points: currentChampion.knifeDeaths * Number(pointsConfig.knifeDeath || 0),
        value: Number(pointsConfig.knifeDeath || 0),
        positive: Number(pointsConfig.knifeDeath || 0) >= 0,
      },
      {
        label: "Kills de Zeus",
        count: currentChampion.zeusKills,
        points: currentChampion.zeusKills * Number(pointsConfig.zeusKill || 0),
        value: Number(pointsConfig.zeusKill || 0),
        positive: Number(pointsConfig.zeusKill || 0) >= 0,
      },
      {
        label: "Mortes por Zeus",
        count: currentChampion.zeusDeaths,
        points: currentChampion.zeusDeaths * Number(pointsConfig.zeusDeath || 0),
        value: Number(pointsConfig.zeusDeath || 0),
        positive: Number(pointsConfig.zeusDeath || 0) >= 0,
      },
      {
        label: "ACE clutch",
        count: currentChampion.aces,
        points: currentChampion.aces * Number(pointsConfig.ace || 0),
        value: Number(pointsConfig.ace || 0),
        positive: Number(pointsConfig.ace || 0) >= 0,
      },
      {
        label: "Morreu para ACE",
        count: currentChampion.aceDeaths,
        points: currentChampion.aceDeaths * Number(pointsConfig.aceVictim || 0),
        value: Number(pointsConfig.aceVictim || 0),
        positive: Number(pointsConfig.aceVictim || 0) >= 0,
      },
    ];
  }, [currentChampion, pointsConfig]);

  const activeRoundPoolIds = useMemo(() => {
    const validIds = new Set(players.map((player) => player.id));
    const cleanPool = normalizeIdList(currentRoundPoolIds, validIds);
    return cleanPool.length ? cleanPool : players.map((player) => player.id);
  }, [players, currentRoundPoolIds]);

  const activeRoundPool = useMemo(() => {
    const playerMap = new Map(players.map((player) => [player.id, player]));
    return activeRoundPoolIds.map((id) => playerMap.get(id)).filter(Boolean);
  }, [players, activeRoundPoolIds]);

  const wheelPlayers = useMemo(() => activeRoundPool.filter((player) => !draftedIds.includes(player.id)), [activeRoundPool, draftedIds]);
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
    if (isHudPage || !allTeamsDrafted) return;

    // Quando a rodada fica pronta, quem não foi sorteado dentro do pool atual
    // permanece/entra na fila. Mantemos também a fila que já estava esperando
    // de rodadas anteriores, removendo qualquer player que esteja nos times.
    const picked = new Set([...teamOne, ...teamTwo]);
    const benchFromCurrentPool = activeRoundPoolIds.filter((id) => !picked.has(id));
    const validIds = new Set(players.map((player) => player.id));

    setWaiting((current) => {
      const nextWaiting = normalizeIdList([...current, ...benchFromCurrentPool], validIds).filter((id) => !picked.has(id));
      if (current.length === nextWaiting.length && current.every((id, index) => id === nextWaiting[index])) return current;
      return nextWaiting;
    });
  }, [isHudPage, allTeamsDrafted, activeRoundPoolIds, teamOne, teamTwo, players]);
  const [externalRanking, setExternalRanking] = useState(() => loadHudState()?.ranking ?? ranking);
  const [hudSyncOnline, setHudSyncOnline] = useState(null);
  const hudChannelRef = useRef(null);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const applyHudPayload = (payload) => {
      const nextRanking = getRankingFromHudPayload(payload);
      if (nextRanking) setExternalRanking(nextRanking);
    };

    applyHudPayload(loadHudState());
    const appState = loadAppState();
    if (appState?.players) setExternalRanking(buildRankingFromPlayers(appState.players));

    if ("BroadcastChannel" in window) {
      hudChannelRef.current = new BroadcastChannel("cs2-bounty-web");
      const handleMessage = (event) => {
        if (event.data?.type === "ranking-update") applyHudPayload(event.data);
        if (event.data?.type === "request-ranking" && !isHudPage) {
          hudChannelRef.current?.postMessage({
            type: "ranking-update",
            ranking,
            players,
            updatedAt: Date.now(),
          });
        }
      };
      hudChannelRef.current.addEventListener("message", handleMessage);
      if (isHudPage) hudChannelRef.current.postMessage({ type: "request-ranking" });
      return () => {
        hudChannelRef.current?.removeEventListener("message", handleMessage);
        hudChannelRef.current?.close();
      };
    }

    const handleStorage = (event) => {
      if (event.key !== "cs2-bounty-hud" && event.key !== "cs2-bounty-state") return;
      try {
        const state = event.newValue ? JSON.parse(event.newValue) : null;
        applyHudPayload(state);
      } catch {
        // ignore invalid payload
      }
    };

    window.addEventListener("storage", handleStorage);
    return () => window.removeEventListener("storage", handleStorage);
  }, [isHudPage, players, ranking]);

  useEffect(() => {
    if (!isHudPage) return undefined;

    let cancelled = false;

    const pollHudApi = async () => {
      try {
        const response = await fetch(HUD_API_PATH, { cache: "no-store" });
        if (cancelled) return;
        if (response.status === 503) {
          setHudSyncOnline(false);
          return;
        }
        if (!response.ok) {
          setHudSyncOnline(false);
          return;
        }
        const payload = await response.json();
        if (payload?.error) {
          setHudSyncOnline(false);
          return;
        }
        setHudSyncOnline(true);
        const nextRanking = getRankingFromHudPayload(payload);
        if (nextRanking?.length) setExternalRanking(nextRanking);
      } catch {
        if (!cancelled) setHudSyncOnline(false);
      }
    };

    pollHudApi();
    const intervalId = window.setInterval(pollHudApi, HUD_POLL_MS);
    return () => {
      cancelled = true;
      window.clearInterval(intervalId);
    };
  }, [isHudPage]);

  useEffect(() => {
    if (isHudPage) return;

    const payload = {
      type: "ranking-update",
      ranking,
      players,
      tournamentName,
      updatedAt: Date.now(),
    };

    publishHudState(payload).then((ok) => setHudSyncOnline(ok));
    setExternalRanking(ranking);
    hudChannelRef.current?.postMessage(payload);
  }, [ranking, players, tournamentName, isHudPage]);

  function openHudPage() {
    if (typeof window === "undefined") return;
    const payload = { type: "ranking-update", ranking, players, tournamentName, updatedAt: Date.now() };
    publishHudState(payload);
    window.open(getHudPageUrl(), "_blank", "popup=yes,width=1920,height=260");
  }

  async function copyObsHudLink() {
    if (typeof window === "undefined") return;
    const url = getHudPageUrl();
    const payload = { type: "ranking-update", ranking, players, tournamentName, updatedAt: Date.now() };
    await publishHudState(payload);
    try {
      await navigator.clipboard.writeText(url);
      window.alert(
        `Link copiado para o OBS:\n\n${url}\n\nFonte de Navegador:\n- Largura: 1920 / Altura: 120\n- Marque "Fundo personalizado" (transparência)\n\nMantenha o painel principal aberto em segundo plano.`,
      );
    } catch {
      window.prompt("Copie o link do HUD para o OBS:", url);
    }
  }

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
      const tournamentAlreadyStarted = teamOne.length || teamTwo.length || draftedIds.length || roundRecords.length || round > 1;
      if (tournamentAlreadyStarted) return current;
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
    const winnerIndex = Math.floor(Math.random() * wheelPlayers.length);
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
    }, 2600);
  }

  function closeRound(winnerSide) {
    if (!roundReadyToClose) return;

    const winnerIds = winnerSide === "teamOne" ? teamOne : teamTwo;
    const loserIds = winnerSide === "teamOne" ? teamTwo : teamOne;
    const winnerName = winnerSide === "teamOne" ? teamOneName : teamTwoName;
    const loserName = winnerSide === "teamOne" ? teamTwoName : teamOneName;
    const nameMap = getPlayerNameMap(players);
    const validIds = new Set(players.map((player) => player.id));

    // Fila real no momento em que a rodada termina:
    // inclui quem já estava esperando + quem sobrou do pool atual depois do sorteio.
    const pickedIds = new Set([...teamOne, ...teamTwo]);
    const benchFromCurrentPool = activeRoundPoolIds.filter((id) => !pickedIds.has(id));
    const currentQueueIds = normalizeIdList([...waiting, ...benchFromCurrentPool], validIds).filter((id) => !pickedIds.has(id));

    // Próximo sorteio SEMPRE usa: time vencedor + fila atual.
    // O time perdedor fica esperando fora do próximo pool.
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
    if (!player) return;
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
    keepScrollPosition(() => {
      updatePlayer(id, (old) => ({ coins: old.coins + action.coins, [action.field]: old[action.field] + 1 }));
      addHistory(`${player.name}: ${action.label} (${action.coins > 0 ? "+" : ""}${action.coins} moedas).`);
    });
  }

  function adjustManualCoin(id, amount) {
    const player = players.find((p) => p.id === id);
    if (!player) return;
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
            <svg viewBox="0 0 300 300" className="absolute inset-0 w-full h-full">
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
            <div className="absolute inset-[34%] rounded-full bg-[#050507]/95 border border-white/10 flex items-center justify-center text-center px-3 shadow-[0_0_28px_rgba(0,0,0,0.75)] z-20 pointer-events-none">
              <div>
                <div className="text-[8px] uppercase tracking-[0.28em] text-zinc-600">Resultado</div>
                <div className="mt-2 text-xs font-black uppercase tracking-[0.08em] text-[#bda7ff] break-words">{rouletteName}</div>
              </div>
            </div>
          </motion.div>
        </div>
        <div className="mt-4 grid grid-cols-3 gap-2 text-center">
          <InfoBox label="Fatias" value={roulettePlayers.length} />
          <InfoBox label="Sorteados" value={draftedIds.length} />
          <InfoBox label="Destino" value={nextDraftTarget} small />
        </div>
      </div>
    );
  }

  function InfoBox({ label, value, small }) {
    return (
      <div className="bg-white/[0.03] border border-white/5 rounded-md p-2">
        <div className="text-[9px] uppercase tracking-[0.18em] text-zinc-600">{label}</div>
        <div className={cx("font-black", small ? "text-[11px] text-[#00ff95] truncate" : "text-lg")}>{value}</div>
      </div>
    );
  }

  function RankingPanel({ compact = false } = {}) {
    return (
      <div className="bg-[#0b0b10]/95 border border-white/5 rounded-lg overflow-hidden min-w-0">
        <PanelHeader icon={<Trophy size={14} className="text-[#6d28ff]" />} title="Ranking" />
        <div className={cx("p-3 space-y-2 overflow-auto", compact ? "max-h-[360px]" : "max-h-[520px]")}> 
          {ranking.map((player, index) => (
            <motion.div layout key={player.id} className="grid grid-cols-[34px_1fr_64px] items-center gap-2 bg-white/[0.025] border border-white/5 rounded-md px-3 py-2">
              <div className="text-zinc-600 font-black text-xs">#{index + 1}</div>
              <div className="min-w-0">
                <div className="font-black text-sm truncate">{player.name}</div>
                <div className="text-[10px] uppercase tracking-[0.15em] text-zinc-600">{player.wins}V / {player.losses}D</div>
              </div>
              <div className="text-right text-[#bda7ff] font-black text-lg">{player.coins}</div>
            </motion.div>
          ))}
        </div>
      </div>
    );
  }

  function PanelHeader({ icon, title }) {
    return (
      <div className="px-4 py-3 border-b border-white/5 flex items-center justify-center">
        <h2 className="text-[11px] uppercase tracking-[0.25em] text-zinc-400 font-black flex items-center gap-2">{icon}{title}</h2>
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
        <div className="p-4 space-y-4">
          <div className="flex items-center gap-3 text-[#6d28ff]"><Users size={28} /><div className="text-2xl font-black uppercase">{nextDraftTarget.split("·")[0]}</div></div>
          <ProgressDots label={teamOneName} count={teamOne.length} total={teamSize} color="purple" />
          <ProgressDots label={teamTwoName} count={teamTwo.length} total={teamSize} color="blue" />
          <ProgressDots label="Fila" count={waiting.length} total={Math.max(teamSize, waiting.length)} color="amber" />
        </div>
      </div>
    );
  }

  function ProgressDots({ label, count, total, color }) {
    const active = color === "blue" ? "bg-blue-500 border-blue-500" : color === "amber" ? "bg-amber-500 border-amber-500" : "bg-[#6d28ff] border-[#6d28ff]";
    const inactive = color === "blue" ? "border-blue-500/40" : color === "amber" ? "border-amber-500/40" : "border-[#6d28ff]/40";
    return (
      <div>
        <div className="flex justify-between text-xs uppercase tracking-[0.18em] text-zinc-500 mb-2"><span>{label}</span><span>{count}/{total}</span></div>
        <div className="flex gap-1 flex-wrap">{Array.from({ length: total }).map((_, i) => <span key={i} className={cx("w-4 h-4 rounded-full border", i < count ? active : inactive)} />)}</div>
      </div>
    );
  }

  function ConfigPanel() {
    return (
      <div className="bg-[#0b0b10]/95 border border-white/5 rounded-lg overflow-hidden">
        <PanelHeader icon={<Settings size={14} className="text-[#6d28ff]" />} title="Configurações" />
        <div className="p-4 space-y-3">
          <select value={teamSize} onChange={(event) => setTeamSize(Number(event.target.value))} className="w-full bg-black/40 border border-white/10 rounded-md px-3 py-3 text-sm outline-none focus:border-[#6d28ff]">
            <option value={5}>5v5 + Fila</option>
            <option value={3}>3v3 + Fila</option>
            <option value={2}>2v2 + Fila</option>
          </select>
          <button onClick={resetRouletteDraft} disabled={isSpinning} className="w-full bg-white/[0.04] hover:bg-white/[0.08] disabled:opacity-40 border border-white/10 rounded-md px-4 py-4 font-black uppercase tracking-[0.2em] text-xs transition-all">Reiniciar sorteio</button>
        </div>
      </div>
    );
  }

  function PlayersPanel() {
    return (
      <div className="bg-[#0b0b10]/95 border border-white/5 rounded-lg overflow-hidden">
        <PanelHeader title="Players" />
        <div className="p-4 space-y-3">
          <div className="grid grid-cols-[1fr_82px] gap-2">
            <input value={newName} onChange={(event) => setNewName(event.target.value)} onKeyDown={(event) => event.key === "Enter" && addPlayer()} placeholder="Nome" className="bg-black/40 border border-white/10 rounded-md px-3 py-3 text-sm outline-none focus:border-[#6d28ff] min-w-0" />
            <input value={buyin} onChange={(event) => setBuyin(event.target.value)} type="number" placeholder="Buy-in" className="bg-black/40 border border-white/10 rounded-md px-3 py-3 text-sm outline-none focus:border-[#6d28ff] min-w-0" />
          </div>
          <button onClick={addPlayer} className="w-full bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 rounded-md px-4 py-3 font-black uppercase tracking-[0.18em] text-xs transition-all">Adicionar</button>
          <div className="max-h-48 overflow-auto space-y-1 pr-1">
            {players.map((player) => <div key={player.id} className="grid grid-cols-[1fr_auto] items-center gap-2 bg-white/[0.025] border border-white/5 rounded-md px-3 py-2"><div className="min-w-0"><div className="font-bold text-sm truncate">{player.name}</div><div className="text-[10px] text-zinc-600 uppercase tracking-[0.16em]">R$ {player.buyin} · {player.coins} moedas</div></div><button onClick={() => removePlayer(player.id)} className="text-zinc-600 hover:text-red-300 transition-all"><Trash2 size={16} /></button></div>)}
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
          <DraftGroup label={teamOneName} ids={teamOne} color="purple" offset={0} />
          <DraftGroup label={teamTwoName} ids={teamTwo} color="blue" offset={teamSize} />
          <DraftGroup label="Fila" ids={waiting} color="amber" offset={teamSize * 2} min={teamSize} />
        </div>
      </div>
    );
  }

  function DraftGroup({ label, ids, color, offset, min }) {
    const colorClass = color === "blue" ? "text-blue-300 bg-blue-500/20 border-blue-500/20" : color === "amber" ? "text-amber-300 bg-amber-500/20 border-amber-500/20" : "text-[#bda7ff] bg-[#6d28ff]/20 border-[#6d28ff]/20";
    const size = Math.max(min || teamSize, ids.length);
    return (
      <div>
        <div className="text-[10px] uppercase tracking-[0.22em] text-zinc-600 mb-2">{label}</div>
        <div className="space-y-1">
          {Array.from({ length: size }).map((_, index) => {
            const player = players.find((p) => p.id === ids[index]);
            return <div key={`${label}-${index}`} className="grid grid-cols-[34px_1fr_auto] items-center gap-2 bg-white/[0.025] border border-white/5 rounded-md px-3 py-2"><div className="text-zinc-600 font-black text-xs">{offset + index + 1}</div><div className="text-sm font-bold truncate text-zinc-300">{player?.name || "A definir"}</div><div className={`text-[9px] uppercase tracking-[0.16em] border px-2 py-1 rounded ${colorClass}`}>{label}</div></div>;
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
            <div className="mt-1 text-xs text-zinc-600">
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
          <div className="p-6 text-center text-sm text-zinc-600">
            Nenhum player em partida no momento. Sorteie os times ou clique em “Mostrar todos”.
          </div>
        )}

        <div className="overflow-x-auto">
          <table className="w-full min-w-[920px] text-sm">
            <thead><tr className="bg-white/[0.025] border-b border-white/5 text-zinc-500 text-[10px] uppercase tracking-[0.18em]"><th className="text-left p-3 w-[180px]">Player</th><th className="text-center p-3">Moedas</th><th className="text-center p-3">W/L</th><th className="text-center p-3">Faca</th><th className="text-center p-3">Zeus</th><th className="text-center p-3">Ace</th><th className="text-center p-3">Manual</th><th className="text-center p-3">Eventos</th></tr></thead>
            <tbody>{statsVisiblePlayers.map((player) => <tr key={player.id} className="border-b border-white/5 hover:bg-white/[0.025] transition-colors"><td className="p-3"><div className="font-black text-zinc-200 truncate max-w-[170px]">{player.name}</div><div className="text-[10px] uppercase tracking-[0.15em] text-zinc-600">Buy-in R$ {player.buyin}</div></td><td className="p-3 text-center"><div className="text-xl font-black text-[#bda7ff]">{player.coins}</div></td><td className="p-3 text-center text-zinc-300">{player.wins}/{player.losses}</td><td className="p-3 text-center text-zinc-300">{player.knifeKills}/{player.knifeDeaths}</td><td className="p-3 text-center text-zinc-300">{player.zeusKills}/{player.zeusDeaths}</td><td className="p-3 text-center text-zinc-300">{player.aces}/{player.aceDeaths}</td><td className="p-3"><div className="grid grid-cols-3 gap-1"><button onClick={() => adjustManualCoin(player.id, 1)} className={statButtonClass("plus")}><Plus size={12} className="mx-auto" /></button><button onClick={() => adjustManualCoin(player.id, -1)} className={statButtonClass("minus")}><Minus size={12} className="mx-auto" /></button><button onClick={() => setResetTargetId(player.id)} className={statButtonClass()}>Zerar</button></div></td><td className="p-3"><div className="grid grid-cols-4 gap-1"><button onClick={() => applyEvent(player.id, "win")} className={statButtonClass("plus")}>Win {pointsConfig.win > 0 ? "+" : ""}{pointsConfig.win}</button><button onClick={() => applyEvent(player.id, "loss")} className={statButtonClass("minus")}>Loss {pointsConfig.loss > 0 ? "+" : ""}{pointsConfig.loss}</button><button onClick={() => applyEvent(player.id, "knifeKill")} className={statButtonClass("purple")}>Faca {pointsConfig.knifeKill > 0 ? "+" : ""}{pointsConfig.knifeKill}</button><button onClick={() => applyEvent(player.id, "knifeDeath")} className={statButtonClass("minus")}>Faca {pointsConfig.knifeDeath > 0 ? "+" : ""}{pointsConfig.knifeDeath}</button><button onClick={() => applyEvent(player.id, "zeusKill")} className={statButtonClass("purple")}>Zeus {pointsConfig.zeusKill > 0 ? "+" : ""}{pointsConfig.zeusKill}</button><button onClick={() => applyEvent(player.id, "zeusDeath")} className={statButtonClass("minus")}>Zeus {pointsConfig.zeusDeath > 0 ? "+" : ""}{pointsConfig.zeusDeath}</button><button onClick={() => applyEvent(player.id, "ace")} className={statButtonClass("plus")}>Ace {pointsConfig.ace > 0 ? "+" : ""}{pointsConfig.ace}</button><button onClick={() => applyEvent(player.id, "aceVictim")} className={statButtonClass("minus")}>Ace {pointsConfig.aceVictim > 0 ? "+" : ""}{pointsConfig.aceVictim}</button></div></td></tr>)}</tbody>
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
          {history.length ? history.map((item) => <div key={item.id} className="bg-white/[0.025] border border-white/5 rounded-md p-3 text-xs leading-relaxed text-zinc-400">{item.text}</div>) : <div className="text-zinc-600 text-sm text-center py-10">Ainda não há eventos.</div>}
        </div>
      </div>
    );
  }

  function WinnerBox() {
    const bestPlayer = currentChampion;

    return (
      <div className="bg-[#0b0b10]/95 border border-white/5 rounded-lg overflow-hidden">
        <PanelHeader icon={<Trophy size={14} className="text-[#ffd700]" />} title="Vencedor do campeonato" />

        <div className="p-5 grid grid-cols-1 lg:grid-cols-[1fr_auto] gap-4 items-center">
          <div className="min-w-0">
            <div className="text-[10px] uppercase tracking-[0.28em] text-[#00ff95] font-black">
              Líder atual do ranking
            </div>

            {bestPlayer ? (
              <>
                <div className="mt-2 text-3xl sm:text-4xl font-black uppercase text-[#ffd700] truncate drop-shadow-[4px_4px_0_rgba(109,40,255,0.35)]">
                  {bestPlayer.name}
                </div>
                <div className="mt-2 flex flex-wrap gap-2">
                  <span className="rounded border border-[#ffd700]/25 bg-[#ffd700]/10 px-3 py-1 text-xs font-black uppercase tracking-[0.16em] text-[#ffd700]">
                    {bestPlayer.coins} moedas
                  </span>
                  <span className="rounded border border-white/10 bg-white/[0.04] px-3 py-1 text-xs font-black uppercase tracking-[0.16em] text-zinc-400">
                    {bestPlayer.wins}V / {bestPlayer.losses}D
                  </span>
                </div>
              </>
            ) : (
              <div className="mt-2 text-zinc-500 text-sm">
                Nenhum player cadastrado ainda.
              </div>
            )}
          </div>

          <button
            onClick={() => bestPlayer && setShowWinnerPopup(true)}
            disabled={!bestPlayer}
            className="w-full lg:w-auto bg-[#ffd700]/15 hover:bg-[#ffd700]/25 disabled:bg-zinc-900 disabled:text-zinc-600 disabled:border-white/5 border border-[#ffd700]/30 rounded-md px-6 py-4 font-black text-[#ffd700] uppercase tracking-[0.18em] text-xs transition-all"
          >
            Mostrar vencedor
          </button>
        </div>
      </div>
    );
  }

  function WinnerPopup() {
    const bestPlayer = currentChampion;

    if (!bestPlayer) return null;

    return (
      <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0, scale: 0.92, y: 18 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.92, y: 18 }}
          className="relative w-full max-w-3xl overflow-hidden rounded-2xl border border-[#ffd700]/35 bg-[#08080d] shadow-[0_0_100px_rgba(255,215,0,0.18)]"
        >
          <div className="absolute inset-0 pointer-events-none bg-[radial-gradient(circle_at_top,rgba(255,215,0,0.16),transparent_38%),radial-gradient(circle_at_bottom_right,rgba(109,40,255,0.18),transparent_34%)]" />

          <div className="relative p-6 sm:p-8">
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="text-[10px] uppercase tracking-[0.35em] text-[#00ff95] font-black">
                  Campeão atual
                </div>
                <h3 className="mt-2 text-4xl sm:text-6xl font-black uppercase tracking-tight text-[#ffd700] drop-shadow-[5px_5px_0_rgba(109,40,255,0.35)] break-words">
                  {bestPlayer.name}
                </h3>
              </div>

              <button
                onClick={() => setShowWinnerPopup(false)}
                className="shrink-0 bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 rounded-md px-4 py-2 text-xs font-black uppercase tracking-[0.16em] text-zinc-300"
              >
                Fechar
              </button>
            </div>

            <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="rounded-xl border border-[#ffd700]/25 bg-[#ffd700]/10 p-4 text-center">
                <div className="text-[10px] uppercase tracking-[0.22em] text-[#ffd700] font-black">Pontuação total</div>
                <div className="mt-2 text-5xl font-black text-white">{bestPlayer.coins}</div>
              </div>

              <div className="rounded-xl border border-white/10 bg-white/[0.04] p-4 text-center">
                <div className="text-[10px] uppercase tracking-[0.22em] text-zinc-500 font-black">Vitórias</div>
                <div className="mt-2 text-4xl font-black text-[#00ff95]">{bestPlayer.wins}</div>
              </div>

              <div className="rounded-xl border border-white/10 bg-white/[0.04] p-4 text-center">
                <div className="text-[10px] uppercase tracking-[0.22em] text-zinc-500 font-black">Derrotas</div>
                <div className="mt-2 text-4xl font-black text-red-300">{bestPlayer.losses}</div>
              </div>
            </div>

            <div className="mt-6">
              <div className="text-[10px] uppercase tracking-[0.3em] text-zinc-500 font-black mb-3">
                Pontuação individual por evento
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {championBreakdown.map((item) => (
                  <div key={item.label} className="grid grid-cols-[1fr_auto_auto] items-center gap-3 rounded-lg border border-white/5 bg-white/[0.025] px-4 py-3">
                    <div className="min-w-0">
                      <div className="text-sm font-black text-zinc-200 truncate">{item.label}</div>
                      <div className="text-[10px] uppercase tracking-[0.16em] text-zinc-600">
                        {item.count}x · valor {item.value > 0 ? "+" : ""}{item.value}
                      </div>
                    </div>

                    <div className="text-zinc-500 text-xs font-black uppercase">
                      {item.count}
                    </div>

                    <div className={cx("text-lg font-black", item.points >= 0 ? "text-[#00ff95]" : "text-red-300")}>
                      {item.points > 0 ? "+" : ""}{item.points}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </motion.div>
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
                  <div className="text-[10px] uppercase tracking-[0.2em] text-zinc-600 mb-2">{record.teamOneName}</div>
                  <div className="text-xs text-zinc-300 leading-relaxed">{record.teamOne.join(", ")}</div>
                </div>
                <div>
                  <div className="text-[10px] uppercase tracking-[0.2em] text-zinc-600 mb-2">{record.teamTwoName}</div>
                  <div className="text-xs text-zinc-300 leading-relaxed">{record.teamTwo.join(", ")}</div>
                </div>
                <div>
                  <div className="text-[10px] uppercase tracking-[0.2em] text-zinc-600 mb-2">Fila da rodada</div>
                  <div className="text-xs text-zinc-300 leading-relaxed">{record.bench.length ? record.bench.join(", ") : "Sem fila"}</div>
                </div>
              </div>
              <div className="mt-3 border-t border-white/5 pt-3">
                <div className="text-[10px] uppercase tracking-[0.2em] text-zinc-600 mb-2">Pontuação aplicada</div>
                <div className="flex flex-wrap gap-2">
                  {record.pointsApplied.map((item) => (
                    <span key={`${record.id}-${item.id}-${item.result}`} className={cx("rounded border px-2 py-1 text-[10px] font-black uppercase tracking-[0.14em]", item.result === "win" ? "border-[#00ff95]/20 bg-[#00ff95]/10 text-[#00ff95]" : "border-red-500/20 bg-red-500/10 text-red-300")}>
                      {item.name} {item.points > 0 ? "+" : ""}{item.points}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          )) : <div className="text-zinc-600 text-sm text-center py-10">Nenhuma rodada encerrada ainda.</div>}
        </div>
      </div>
    );
  }

  const SECTION_COMPONENTS = {
    roulette: <div className="bg-[#07070b]/80 border border-white/5 rounded-lg p-4 sm:p-6 min-h-[610px] flex flex-col justify-center overflow-hidden relative"><div className="absolute inset-0 pointer-events-none bg-[radial-gradient(circle_at_center,rgba(109,40,255,0.12),transparent_42%)]" /><div className="relative z-10 flex flex-col items-center"><div className="w-full max-w-[720px]">{PizzaRoulette()}</div><div className="mt-4 w-full max-w-[720px] grid grid-cols-1 sm:grid-cols-2 gap-3"><button onClick={() => drawTeams(false)} disabled={drawDisabled} className="bg-[#6d28ff] hover:bg-[#5b20db] disabled:bg-zinc-900 disabled:text-zinc-600 rounded-md px-6 py-4 font-black uppercase tracking-[0.2em] text-xs transition-all active:scale-[0.99] shadow-[0_0_30px_rgba(109,40,255,0.45)]">{allTeamsDrafted ? "Rodada pronta" : isSpinning ? "Girando..." : "Girar roleta"}</button><button onClick={() => drawTeams(true)} disabled={drawDisabled} className="bg-[#00ff95]/15 hover:bg-[#00ff95]/25 disabled:bg-zinc-900 disabled:text-zinc-600 border border-[#00ff95]/25 rounded-md px-6 py-4 font-black uppercase tracking-[0.2em] text-xs text-[#00ff95] transition-all active:scale-[0.99]">{allTeamsDrafted ? "Rodada pronta" : "Sortear instantâneo"}</button></div></div></div>,
    lastPicked: LastPickedPanel(),
    destination: DestinationPanel(),
    config: ConfigPanel(),
    players: PlayersPanel(),
    draftOrder: DraftOrderPanel(),
    stats: ScoreboardTable(),
    winner: WinnerBox(),
    ranking: RankingPanel(),
    history: HistoryPanel(),
    rounds: RoundRecordsPanel(),
  };

  if (isHudPage) {
    return (
      <div className="obs-overlay-root w-screen h-screen overflow-hidden bg-transparent text-white font-sans pointer-events-none">
        {hudSyncOnline === false && (
          <div className="absolute top-2 left-1/2 -translate-x-1/2 z-[60] rounded-md border border-amber-500/30 bg-amber-500/10 px-4 py-2 text-[10px] uppercase tracking-[0.2em] text-amber-200 font-black">
            HUD offline — configure Upstash Redis na Vercel
          </div>
        )}
        {HudTicker({ hideCloseButton: true, transparent: true, activeRanking: externalRanking, obsMode: true })}
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#040406] text-white font-sans overflow-x-hidden selection:bg-[#6d28ff]/40">
      <div className="fixed inset-0 pointer-events-none opacity-[0.06] bg-[radial-gradient(circle_at_center,#ffffff_1px,transparent_1px)] bg-[size:22px_22px]" />
      <div className="fixed inset-0 pointer-events-none bg-[radial-gradient(circle_at_50%_0%,rgba(109,40,255,0.16),transparent_36%),linear-gradient(180deg,transparent,rgba(0,0,0,0.65))]" />

      {showRankHud && HudTicker()}
      {showAdminPopup && AdminPopup()}
      {showTournamentResetConfirm && ConfirmModal({ title: "Resetar campeonato?", text: "Isso vai apagar os players e zerar moedas, estatísticas, times, fila, roleta, ranking e histórico do campeonato inteiro.", onCancel: () => setShowTournamentResetConfirm(false), onConfirm: confirmResetTournament })}
      {showWinnerPopup && WinnerPopup()}
      {resetTarget && ConfirmModal({ title: "Zerar contador?", text: `Isso vai zerar moedas, vitórias, derrotas, faca, Zeus, ACE clutch e perdas de ACE de ${resetTarget.name}.`, onCancel: () => setResetTargetId(null), onConfirm: confirmResetPlayerCounter })}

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
              <div className="text-[10px] uppercase tracking-[0.5em] text-zinc-600 mb-2">Torneio</div>
              <h1 className="text-3xl sm:text-5xl lg:text-7xl font-black uppercase tracking-tight text-white drop-shadow-[5px_5px_0_rgba(109,40,255,0.35)]">{tournamentName}</h1>
            </div>
            <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 sm:gap-6">
              {TeamHeader({ side: "Lineup 1", name: teamOneName, tag: "T1" })}
              <div className="w-12 h-12 sm:w-16 sm:h-16 border border-white/10 bg-black/30 flex items-center justify-center text-sm sm:text-xl font-black tracking-[0.28em] text-zinc-300">VS</div>
              {TeamHeader({ side: "Lineup 2", name: teamTwoName, tag: "T2", right: true })}
            </div>
            <div className="mt-6 pt-4 border-t border-white/10 text-center text-[10px] uppercase tracking-[0.4em] text-zinc-600">{liveDescription}</div>
          </div>
        </header>

        {bannerUrl.trim() && <section className="mt-4 rounded-lg overflow-hidden border border-white/5 bg-[#0b0b10]/95"><div className="aspect-video"><img src={bannerUrl} alt="Banner do torneio" className="w-full h-full object-cover" /></div></section>}
        {allTeamsDrafted && <section className="mt-4">{RankingPanel()}</section>}

        <nav className="mt-4 bg-[#0b0b10]/80 border border-white/5 rounded-lg overflow-x-auto sticky top-2 z-30 backdrop-blur-md">
          <div className="flex flex-wrap justify-center px-3">
            {[
              { label: "Sorteio", sectionId: "roulette" },
              { label: "Player", sectionId: "players" },
              { label: "Rank", sectionId: "ranking" },
              { label: "Rodadas", sectionId: "rounds" },
              { label: "Estatísticas", sectionId: "stats" },
              { label: "Vencedor", sectionId: "winner" },
              { label: "Histórico", sectionId: "history" },
              { label: "Configurações", sectionId: "config" },
            ].map((item) => (
              <button
                key={item.sectionId}
                onClick={() => document.getElementById(`section-${item.sectionId}`)?.scrollIntoView({ behavior: "smooth", block: "start" })}
                className="px-4 py-4 text-xs font-black uppercase tracking-[0.16em] border-b-2 border-transparent text-zinc-600 hover:text-zinc-300 transition-all"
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
          {sectionOrder.map((sectionId) => SectionShell({ key: sectionId, id: sectionId, children: SECTION_COMPONENTS[sectionId] }))}
        </section>

        <section className="mt-4 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
          <button onClick={() => setShowAdminPopup(true)} className="w-full bg-[#6d28ff]/15 hover:bg-[#6d28ff]/25 border border-[#6d28ff]/25 rounded-md p-4 font-black text-[#bda7ff] transition-all flex items-center justify-center gap-2 uppercase tracking-[0.2em] text-xs"><Edit3 size={16} /> Editar textos / pontos</button>
          <button onClick={() => setShowRankHud(true)} className="w-full bg-[#00ff95]/10 hover:bg-[#00ff95]/20 border border-[#00ff95]/20 rounded-md p-4 font-black text-[#00ff95] transition-all flex items-center justify-center gap-2 uppercase tracking-[0.2em] text-xs"><Activity size={16} /> Abrir HUD Ranking</button>
          <button onClick={openHudPage} className="w-full bg-[#10b981]/10 hover:bg-[#10b981]/20 border border-[#10b981]/20 rounded-md p-4 font-black text-[#10b981] transition-all flex items-center justify-center gap-2 uppercase tracking-[0.2em] text-xs"><Activity size={16} /> Abrir HUD externa</button>
          <button onClick={copyObsHudLink} className="w-full bg-[#10b981]/10 hover:bg-[#10b981]/20 border border-[#10b981]/20 rounded-md p-4 font-black text-[#10b981] transition-all flex items-center justify-center gap-2 uppercase tracking-[0.2em] text-xs"><Activity size={16} /> Copiar link OBS</button>
          <button onClick={() => setShowTournamentResetConfirm(true)} className="w-full bg-red-500/10 hover:bg-red-500/20 border border-red-500/20 rounded-md p-4 font-black text-red-200 transition-all flex items-center justify-center gap-2 uppercase tracking-[0.2em] text-xs md:col-span-2 xl:col-span-4"><RotateCcw size={16} /> Resetar campeonato</button>
        </section>
        <p className="mt-2 text-center text-[10px] uppercase tracking-[0.22em] text-zinc-500">
          OBS overlay: <span className="text-zinc-300">{getHudPageUrl() || "?hud=1"}</span> — fundo transparente, 1920×120, ative &quot;Fundo personalizado&quot; na fonte.
        </p>
        {hudSyncOnline === false && (
          <p className="mt-1 text-center text-[10px] uppercase tracking-[0.18em] text-amber-400 font-black">
            Deploy Vercel: conecte Upstash Redis (Storage) para o OBS receber o ranking ao vivo.
          </p>
        )}
        {hudSyncOnline === true && (
          <p className="mt-1 text-center text-[10px] uppercase tracking-[0.18em] text-[#00ff95] font-black">
            Sync OBS online — ranking publicado na API.
          </p>
        )}

        <section className="mt-4 flex flex-col gap-4">
          <div className="bg-[#0b0b10]/95 border border-white/5 rounded-lg p-4 flex flex-col sm:flex-row gap-3 sm:items-center justify-between">
            <div><div className="text-[10px] uppercase tracking-[0.3em] text-[#00ff95] font-black">Layout</div><div className="text-sm text-zinc-400 mt-1">Ative o modo edição e arraste qualquer seção para mudar a ordem.</div></div>
            <div className="flex gap-2"><button onClick={() => setLayoutEditMode((current) => !current)} className={cx("rounded-md px-4 py-3 text-xs font-black uppercase tracking-[0.18em] border transition-all", layoutEditMode ? "bg-[#6d28ff] border-[#6d28ff] text-white" : "bg-white/[0.04] border-white/10 text-zinc-300 hover:bg-white/[0.08]")}>{layoutEditMode ? "Sair do modo edição" : "Editar layout"}</button><button onClick={() => setSectionOrder(DEFAULT_SECTIONS)} className="rounded-md px-4 py-3 text-xs font-black uppercase tracking-[0.18em] border bg-white/[0.04] border-white/10 text-zinc-300 hover:bg-white/[0.08]">Ordem padrão</button></div>
          </div>
        </section>
      </main>
    </div>
  );

  function TeamHeader({ side, name, tag, right }) {
    return <div className={cx("min-w-0", right && "text-right")}><div className="text-[10px] uppercase tracking-[0.4em] text-zinc-600 mb-1 sm:mb-2">{side}</div><div className={cx("flex items-center gap-3 min-w-0", right && "justify-end")}><div className={cx("hidden sm:flex h-12 w-12 border border-[#6d28ff]/50 bg-[#6d28ff]/10 items-center justify-center text-[10px] text-[#bda7ff] uppercase tracking-[0.2em]", right && "order-2")}>{tag}</div><h2 className="text-3xl sm:text-5xl lg:text-6xl font-black tracking-tight truncate drop-shadow-[4px_4px_0_rgba(109,40,255,0.35)]">{name}</h2></div></div>;
  }

  function HudTicker({ hideCloseButton = false, transparent = false, activeRanking = ranking, obsMode = false } = {}) {
    const safeRanking = Array.isArray(activeRanking) ? activeRanking : [];
    const duplicatedRanking = safeRanking.length ? [...safeRanking, ...safeRanking] : [];

    return (
      <div className="fixed left-0 right-0 bottom-0 z-50 pointer-events-none">
        <div className={cx("mx-auto max-w-[1920px]", obsMode ? "px-0 pb-0" : "px-4 pb-4")}>
          <div
            className={cx(
              "relative overflow-hidden rounded-xl border border-[#6d28ff]/40",
              obsMode
                ? "bg-[#050507]/90 shadow-[0_8px_32px_rgba(0,0,0,0.45)]"
                : transparent
                  ? "bg-transparent"
                  : "bg-[#050507]/92 backdrop-blur-md shadow-[0_0_50px_rgba(109,40,255,0.25)]",
            )}
          >
            <div className={cx("grid items-center min-h-[78px]", hideCloseButton ? "grid-cols-[190px_1fr]" : "grid-cols-[190px_1fr_96px]")}>
              <div
                className={cx(
                  "relative z-10 h-full flex flex-col justify-center px-5 border-r border-white/10",
                  obsMode ? "bg-[#6d28ff]/30" : transparent ? "bg-[#6d28ff]/35" : "bg-[#6d28ff]/18",
                )}
              >
                <div className="text-[10px] uppercase tracking-[0.32em] text-[#00ff95] font-black">Live rank</div>
                <div className="text-2xl font-black uppercase tracking-tight text-white">Bounty</div>
              </div>

              <div className="relative overflow-hidden whitespace-nowrap h-full flex items-center">
                {safeRanking.length ? (
                  <motion.div
                    key={safeRanking.map((p) => `${p.id}-${p.coins}-${p.wins}-${p.losses}`).join("|")}
                    className="flex items-center gap-8 px-8 min-w-max"
                    initial={{ x: "0%" }}
                    animate={{ x: "-50%" }}
                    transition={{ repeat: Infinity, repeatType: "loop", duration: Math.max(18, safeRanking.length * 3.2), ease: "linear" }}
                  >
                    {duplicatedRanking.map((player, index) => (
                      <div key={`${player.id}-${index}`} className="inline-flex items-center gap-3">
                        <span className="text-zinc-500 text-sm font-black">#{(index % safeRanking.length) + 1}</span>
                        <span className="text-white text-xl font-black uppercase tracking-wide">{player.name}</span>
                        <span className="text-[#00ff95] text-2xl font-black">{player.coins}</span>
                        <span className="text-[10px] uppercase tracking-[0.2em] text-zinc-500">moedas</span>
                        <span className="text-zinc-700">•</span>
                        <span className="text-[11px] uppercase tracking-[0.18em] text-zinc-400">{player.wins}V/{player.losses}D</span>
                        <span className="text-zinc-700">|</span>
                      </div>
                    ))}
                  </motion.div>
                ) : (
                  <div className="px-8 text-[12px] uppercase tracking-[0.24em] text-zinc-500 font-black">
                    Aguardando players no ranking
                  </div>
                )}
              </div>

              {!hideCloseButton && (
                <button
                  onClick={() => setShowRankHud(false)}
                  className="relative z-20 pointer-events-auto h-full border-l border-white/10 bg-white/[0.04] hover:bg-white/[0.1] text-[10px] uppercase tracking-[0.18em] font-black text-zinc-400 hover:text-white transition-all"
                >
                  Fechar
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  function AdminPopup() {
    return (
      <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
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
              className="bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 rounded-md px-4 py-2 text-xs font-black uppercase tracking-[0.16em]"
            >
              Fechar
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {FormInput({ label: "Nome do torneio", value: tournamentName, setValue: setTournamentName, wide: true })}
            {FormInput({ label: "Nome do Time 1", value: teamOneName, setValue: setTeamOneName })}
            {FormInput({ label: "Nome do Time 2", value: teamTwoName, setValue: setTeamTwoName })}
            {FormInput({ label: "Descrição do torneio", value: tournamentDescription, setValue: setTournamentDescription, wide: true })}
            {FormInput({ label: "Banner 16:9 URL", value: bannerUrl, setValue: setBannerUrl, wide: true, placeholder: "Cole a URL da imagem. Se vazio, o banner não aparece." })}
          </div>

          <div className="mt-6 border-t border-white/10 pt-5">
            <div className="text-[10px] uppercase tracking-[0.35em] text-[#00ff95] font-black mb-4">
              Pontuação / moedas
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {PointInput({ label: "Vitória", field: "win" })}
              {PointInput({ label: "Derrota", field: "loss" })}
              {PointInput({ label: "Kill de faca", field: "knifeKill" })}
              {PointInput({ label: "Morte por faca", field: "knifeDeath" })}
              {PointInput({ label: "Kill de Zeus", field: "zeusKill" })}
              {PointInput({ label: "Morte por Zeus", field: "zeusDeath" })}
              {PointInput({ label: "ACE clutch", field: "ace" })}
              {PointInput({ label: "Perdeu para ACE clutch", field: "aceVictim" })}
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

  function FormInput({ label, value, setValue, wide, placeholder }) {
    return (
      <label className={cx("space-y-2 flex flex-col", wide && "md:col-span-2")}>
        <span className="text-[10px] uppercase tracking-[0.22em] text-zinc-500">
          {label}
        </span>

        <input
          type="text"
          value={value}
          onClick={(event) => event.stopPropagation()}
          onChange={(event) => {
            setValue(event.target.value);
          }}
          placeholder={placeholder}
          className="w-full bg-black/40 border border-white/10 rounded-md px-3 py-3 text-sm outline-none focus:border-[#6d28ff]"
        />
      </label>
    );
  }

  function PointInput({ label, field }) {
    return (
      <label className="space-y-2 flex flex-col">
        <span className="text-[10px] uppercase tracking-[0.22em] text-zinc-500">
          {label}
        </span>

        <input
          type="number"
          value={pointsConfig[field]}
          onClick={(event) => event.stopPropagation()}
          onChange={(event) => {
            const raw = event.target.value;
            setPointsConfig((current) => ({
              ...current,
              [field]: raw === "" ? 0 : Number(raw),
            }));
          }}
          className="w-full bg-black/40 border border-white/10 rounded-md px-3 py-3 text-sm outline-none focus:border-[#6d28ff]"
        />
      </label>
    );
  }

  function ConfirmModal({ title, text, onCancel, onConfirm }) {
    return <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"><div className="bg-[#0b0b10] border border-red-500/30 rounded-lg p-6 w-full max-w-md shadow-2xl"><h3 className="text-2xl font-black text-red-300 mb-3 uppercase tracking-wide">{title}</h3><p className="text-zinc-300 mb-5 text-sm leading-relaxed">{text}</p><div className="grid grid-cols-2 gap-3"><button onClick={onCancel} className="bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 rounded-md px-4 py-3 font-black uppercase tracking-[0.15em] text-xs transition-all">Cancelar</button><button onClick={onConfirm} className="bg-red-500/80 hover:bg-red-400 rounded-md px-4 py-3 font-black uppercase tracking-[0.15em] text-xs transition-all">Confirmar</button></div></div></div>;
  }
}

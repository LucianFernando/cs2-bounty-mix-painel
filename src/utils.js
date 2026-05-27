import { STATE_VERSION, PLAYER_STAT_DEFAULTS, DEFAULT_SECTIONS } from "./constants.js";

export function secureRandom(max) {
  const array = new Uint32Array(1);
  crypto.getRandomValues(array);
  return array[0] % max;
}

export function createId() {
  return `id-${crypto.randomUUID()}`;
}

export function isValidBannerUrl(url) {
  if (!url || !url.trim()) return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:";
  } catch {
    return false;
  }
}

export function cx(...classes) {
  return classes.filter(Boolean).join(" ");
}

export function toNumber(value, fallback = 0) {
  const number = Number(value);
  return Number.isFinite(number) ? number : fallback;
}

export function normalizePlayer(player) {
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

export function normalizePlayerList(players) {
  if (!Array.isArray(players)) return [];
  const seen = new Set();
  return players.filter((player) => {
    if (!player?.id || seen.has(player.id)) return false;
    seen.add(player.id);
    return true;
  }).map(normalizePlayer);
}

export function normalizeIdList(ids, validIds) {
  if (!Array.isArray(ids)) return [];
  const seen = new Set();
  return ids.filter((id) => {
    if (!validIds.has(id) || seen.has(id)) return false;
    seen.add(id);
    return true;
  });
}

export function normalizeSectionOrder(order) {
  if (!Array.isArray(order)) return DEFAULT_SECTIONS;

  const validSections = new Set(DEFAULT_SECTIONS);
  const seen = new Set();

  const cleanOrder = order.filter((sectionId) => {
    if (!validSections.has(sectionId) || seen.has(sectionId)) return false;
    seen.add(sectionId);
    return true;
  });

  const missingSections = DEFAULT_SECTIONS.filter((sectionId) => !seen.has(sectionId));
  const fullOrder = [...cleanOrder, ...missingSections];

  const rouletteIdx = fullOrder.indexOf("roulette");
  const playersIdx = fullOrder.indexOf("players");
  if (rouletteIdx >= 0 && playersIdx >= 0 && playersIdx !== rouletteIdx + 1) {
    const filtered = fullOrder.filter((id) => id !== "players");
    filtered.splice(rouletteIdx + 1, 0, "players");
    return filtered;
  }

  return fullOrder;
}

export function normalizeAppState(state) {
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
    tournamentFinished: state.tournamentFinished ?? false,
  };
}

export function loadAppState() {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem("cs2-bounty-state");
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed._v || parsed._v < STATE_VERSION) {
      return { ...parsed, _v: STATE_VERSION };
    }
    return parsed;
  } catch {
    return null;
  }
}

export function saveAppState(state) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem("cs2-bounty-state", JSON.stringify({ ...state, _v: STATE_VERSION }));
  } catch (err) {
    console.error("Erro ao salvar estado:", err);
  }
}

export function exportAppState() {
  const data = JSON.stringify(loadAppState(), null, 2);
  const blob = new Blob([data], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `cs2-bounty-backup-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

export const MAX_IMPORT_SIZE = 5 * 1024 * 1024; // 5MB

export function importAppState(file) {
  return new Promise((resolve, reject) => {
    if (file.size > MAX_IMPORT_SIZE) {
      reject(new Error("Arquivo muito grande (máx 5MB)"));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      try {
        resolve(JSON.parse(reader.result));
      } catch {
        reject(new Error("Arquivo JSON inválido"));
      }
    };
    reader.onerror = () => reject(new Error("Erro ao ler arquivo"));
    reader.readAsText(file);
  });
}

export function buildRankingFromPlayers(players = []) {
  return [...players].sort((a, b) => b.coins - a.coins || b.wins - a.wins || a.name.localeCompare(b.name));
}

export function getPlayerNameMap(players = []) {
  return new Map(players.map((player) => [player.id, player.name]));
}

export function namesFromIds(ids = [], nameMap = new Map()) {
  return ids.map((id) => nameMap.get(id) || "Player removido");
}

export function normalizePlayerNameKey(name = "") {
  return String(name).trim().toLowerCase().replace(/\s+/g, " ");
}

export function normalizePlayerNumberKey(name = "") {
  const onlyDigits = String(name).replace(/\D/g, "");
  return onlyDigits || null;
}

export function hasDuplicatePlayerIdentity(players = [], name = "") {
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

export function statButtonClass(type = "default") {
  const base = "min-h-9 rounded-md px-2 py-2 text-[10px] font-black uppercase tracking-[0.12em] transition-all border active:scale-95 leading-tight disabled:opacity-30 disabled:cursor-not-allowed disabled:active:scale-100";
  if (type === "plus") return `${base} bg-[#00ff95]/10 text-[#00ff95] border-[#00ff95]/20 hover:bg-[#00ff95]/20`;
  if (type === "minus") return `${base} bg-red-500/10 text-red-300 border-red-500/20 hover:bg-red-500/20`;
  if (type === "zero") return `${base} bg-white/[0.04] text-zinc-400 border-white/10 hover:bg-white/[0.08]`;
  return `${base} bg-white/[0.04] text-zinc-300 border-white/10 hover:bg-white/[0.08]`;
}

export function pointButtonClass(value) {
  if (value > 0) return statButtonClass("plus");
  if (value < 0) return statButtonClass("minus");
  return statButtonClass("zero");
}

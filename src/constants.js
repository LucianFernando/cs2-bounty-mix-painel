export const POINTS = {
  win: 8,
  loss: -8,
  knifeKill: 3,
  knifeDeath: -3,
  zeusKill: 3,
  zeusDeath: -3,
  ace: 5,
  aceVictim: -1,
};

export const STATE_VERSION = 3;
export const SPIN_DURATION_MS = 2600;
export const SAVE_DEBOUNCE_MS = 500;

export const PLAYER_STAT_DEFAULTS = {
  coins: 0,
  wins: 0,
  losses: 0,
  knifeKills: 0,
  knifeDeaths: 0,
  zeusKills: 0,
  zeusDeaths: 0,
  aces: 0,
  aceDeaths: 0,
  locked: false,
  lockedFromTeam: null,
};

export const DEFAULT_SECTIONS = [
  "roulette",
  "players",
  "lastPicked",
  "destination",
  "draftOrder",
  "stats",
  "ranking",
  "history",
  "rounds",
  "config",
];

export const SECTION_LABELS = {
  roulette: "Roleta",
  lastPicked: "Último sorteado",
  destination: "Destino atual",
  config: "Configurações",
  players: "Players",
  draftOrder: "Ordem do sorteio",
  stats: "Estatísticas",
  ranking: "Bounty Rank",
  history: "Histórico",
  rounds: "Rodadas jogadas",
};

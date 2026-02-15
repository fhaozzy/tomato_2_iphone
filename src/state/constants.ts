export const APP_TITLE = "TomatoDango";

export const STORAGE_KEYS = {
  settings: "td_settings",
  profile: "td_profile",
  history: "td_history",
  planner: "td_planner",
  inviteApplied: "td_invite_applied"
} as const;

export const DURATION_DEFAULTS = {
  workMinutes: 25,
  breakMinutes: 5,
  longBreakMinutes: 15
} as const;

export const TIMER_INTERVAL_MS = 250;
export const PLAN_CHECK_INTERVAL_MS = 15_000;

export const LONG_PRESS = {
  pauseMs: 2000,
  exitMs: 3000
} as const;

export const AUDIO = {
  fadeMs: 300,
  sampleRate: 44100,
  noiseBufferSeconds: 10,
  stopFadeMs: 420,
  defaultEnabled: false,
  defaultMasterVolume: 0.56,
  defaultSceneVolume: 0.5,
  masterLowpassHz: 13500,
  masterHighshelfHz: 4200,
  masterHighshelfGainDb: -3.5,
  compressorThresholdDb: -20,
  compressorKneeDb: 24,
  compressorRatio: 3,
  compressorAttack: 0.01,
  compressorRelease: 0.2,
  defaultScene: "pink"
} as const;

export const REWARD_RULES = {
  coinsPerFiveMinutes: 1,
  xpPerMinute: 10,
  noPauseBonusCoins: 2,
  levelXpStep: 1000,
  makeupTokenPerWeek: 1
} as const;

export const SHOP_COUNTS = {
  accessories: 12,
  backgrounds: 8,
  stickers: 12,
  achievements: 12
} as const;

export const LEVEL_UNLOCK_ORDER = [
  "roundGlasses",
  "starPin",
  "leafCrown",
  "sleepCap",
  "blushMore",
  "tinyMustache",
  "musicNote",
  "heartBand",
  "catEars",
  "rainHood",
  "strawberryHat"
] as const;

export const UI_TEXT = {
  working: "专心中…",
  break: "休息一下",
  paused: "等你回来",
  idle: "准备开始",
  longBreak: "长休息时间"
} as const;

export const THEME_DEFAULT = "strawberry-dawn";

export const APP_COLORS = {
  bgTop: "#FFECEC",
  bgBot: "#FFF7F7"
} as const;

export const HAPTIC_CHECKPOINT = 0.6;

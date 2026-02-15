import { AUDIO, DURATION_DEFAULTS, REWARD_RULES, STORAGE_KEYS, THEME_DEFAULT } from "./constants";
import { type History, type PlannerState, type Profile, type Settings } from "./types";

function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return { ...fallback, ...(JSON.parse(raw) as object) } as T;
  } catch {
    return fallback;
  }
}

export function loadSettings(): Settings {
  const fallback: Settings = {
    workMinutes: DURATION_DEFAULTS.workMinutes,
    breakMinutes: DURATION_DEFAULTS.breakMinutes,
    longBreakMinutes: DURATION_DEFAULTS.longBreakMinutes,
    autoBreak: false,
    longBreakEnabled: true,
    soundEnabled: AUDIO.defaultEnabled,
    masterVolume: AUDIO.defaultMasterVolume,
    sceneVolume: AUDIO.defaultSceneVolume,
    selectedScene: AUDIO.defaultScene,
    themeId: THEME_DEFAULT
  };
  return loadJson<Settings>(STORAGE_KEYS.settings, fallback);
}

export function loadProfile(): Profile {
  const fallback: Profile = {
    coins: 0,
    xp: 0,
    level: 1,
    streakDays: 0,
    makeupToken: REWARD_RULES.makeupTokenPerWeek,
    makeupWeekKey: "",
    totalWorkSessions: 0,
    totalWorkMinutes: 0,
    noPauseRun: 0,
    ownedAccessories: ["bow"],
    ownedBackgrounds: ["strawberry-dawn"],
    ownedStickers: ["spark-star"],
    equippedAccessory: "bow",
    equippedBackground: "strawberry-dawn",
    achievements: [],
    placedStickers: []
  };
  return loadJson<Profile>(STORAGE_KEYS.profile, fallback);
}

export function loadHistory(): History {
  const fallback: History = {
    daily: {},
    sceneMinutes: {
      white: 0,
      pink: 0,
      brown: 0,
      fan: 0,
      hum: 0,
      rain: 0
    }
  };
  return loadJson<History>(STORAGE_KEYS.history, fallback);
}

export function loadPlanner(): PlannerState {
  const fallback: PlannerState = {
    items: []
  };
  return loadJson<PlannerState>(STORAGE_KEYS.planner, fallback);
}

export function saveSettings(settings: Settings): void {
  localStorage.setItem(STORAGE_KEYS.settings, JSON.stringify(settings));
}

export function saveProfile(profile: Profile): void {
  localStorage.setItem(STORAGE_KEYS.profile, JSON.stringify(profile));
}

export function saveHistory(history: History): void {
  localStorage.setItem(STORAGE_KEYS.history, JSON.stringify(history));
}

export function savePlanner(planner: PlannerState): void {
  localStorage.setItem(STORAGE_KEYS.planner, JSON.stringify(planner));
}

export type SessionType = "WORK" | "BREAK" | "LONG_BREAK";
export type TimerState = "IDLE" | "WORKING" | "BREAK" | "LONG_BREAK" | "PAUSED" | "SETTLEMENT";
export type SceneId = "white" | "pink" | "brown" | "fan" | "hum" | "rain";
export type PageId = "timer" | "planner" | "rewards" | "stats" | "onboarding";
export type PlanScope = "today" | "tomorrow" | "day_after" | "week" | "month";
export type PlanStatus = "pending" | "running" | "completed" | "missed";

export interface TimerSession {
  id: string;
  type: SessionType;
  state: TimerState;
  startedAt: number;
  endsAt: number;
  pausedAt?: number;
  pausedTotalMs: number;
  durationMs: number;
  cycleIndex: number;
}

export interface Settings {
  workMinutes: number;
  breakMinutes: number;
  longBreakMinutes: number;
  autoBreak: boolean;
  longBreakEnabled: boolean;
  soundEnabled: boolean;
  masterVolume: number;
  sceneVolume: number;
  selectedScene: SceneId;
  themeId: string;
}

export type AchievementId =
  | "first_focus"
  | "streak_3"
  | "streak_7"
  | "total_10"
  | "total_30"
  | "total_100"
  | "deep_50"
  | "week_10"
  | "no_pause_5"
  | "early_bird"
  | "night_owl"
  | "sound_120";

export interface Profile {
  inviteUid?: string;
  coins: number;
  xp: number;
  level: number;
  streakDays: number;
  makeupToken: number;
  makeupWeekKey: string;
  lastCompletedDate?: string;
  totalWorkSessions: number;
  totalWorkMinutes: number;
  noPauseRun: number;
  ownedAccessories: string[];
  ownedBackgrounds: string[];
  ownedStickers: string[];
  equippedAccessory?: string;
  equippedBackground?: string;
  achievements: AchievementId[];
  placedStickers: StickerPlacement[];
}

export interface DailyHistory {
  workCount: number;
  workMinutes: number;
}

export interface History {
  daily: Record<string, DailyHistory>;
  sceneMinutes: Record<SceneId, number>;
}

export interface SettlementInfo {
  workMinutes: number;
  baseCoins: number;
  bonusCoins: number;
  coins: number;
  xp: number;
  uninterrupted: boolean;
  streakBefore: number;
  streakAfter: number;
  streakIncreased: boolean;
  usedMakeupToken: boolean;
  unlockedAchievements: AchievementId[];
  cycleIndex: number;
  longBreakNext: boolean;
}

export interface TimerSnapshot {
  state: TimerState;
  remainingMs: number;
  session: TimerSession | null;
  hadPauseInWork: boolean;
  settlement: SettlementInfo | null;
}

export interface FocusPlan {
  id: string;
  title: string;
  scope: PlanScope;
  startAt: number;
  durationMinutes: number;
  autoLock: boolean;
  status: PlanStatus;
  createdAt: number;
  triggeredAt?: number;
  completedAt?: number;
}

export interface StickerPlacement {
  id: string;
  stickerId: string;
  x: number;
  y: number;
  scale: number;
  rotation: number;
}

export interface PlannerState {
  items: FocusPlan[];
}

export interface UiState {
  page: PageId;
  soundDrawerOpen: boolean;
  showExitConfirm: boolean;
  lockMode: boolean;
  lockPlanId: string | null;
  lockNotice: string;
}

export interface AppState {
  settings: Settings;
  profile: Profile;
  history: History;
  planner: PlannerState;
  timer: TimerSnapshot;
  ui: UiState;
}

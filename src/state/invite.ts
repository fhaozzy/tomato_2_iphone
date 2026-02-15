import { BACKGROUND_BY_ID } from "../assets/themes";
import { STORAGE_KEYS } from "./constants";
import { createPlanFromDraft } from "./plans";
import { store } from "./store";
import { type AppState, type PlanScope, type SceneId } from "./types";

const INVITE_KEYS = [
  "seed",
  "uid",
  "theme",
  "gift",
  "coins",
  "scene",
  "sound",
  "work",
  "break",
  "long",
  "autoBreak",
  "longBreak",
  "planTitle",
  "planScope",
  "planTime",
  "planDate",
  "planDuration",
  "planLock",
  "force"
] as const;

const SCENES: SceneId[] = ["white", "pink", "brown", "fan", "hum", "rain"];
const PLAN_SCOPES: PlanScope[] = ["today", "tomorrow", "day_after", "week", "month"];

function toInt(v: string | null, min: number, max: number): number | null {
  if (!v) return null;
  const n = Number(v);
  if (!Number.isFinite(n)) return null;
  const rounded = Math.round(n);
  if (rounded < min || rounded > max) return null;
  return rounded;
}

function toBool(v: string | null): boolean | null {
  if (!v) return null;
  const s = v.trim().toLowerCase();
  if (s === "1" || s === "true" || s === "on" || s === "yes") return true;
  if (s === "0" || s === "false" || s === "off" || s === "no") return false;
  return null;
}

function normalizeUid(raw: string | null): string | null {
  if (!raw) return null;
  const uid = raw.trim().slice(0, 48);
  return uid ? uid : null;
}

export interface InvitePayload {
  seed: string;
  settingsPatch: Partial<AppState["settings"]>;
  profilePatch: Partial<AppState["profile"]>;
  shouldAddThemeOwnership: string | null;
  planDraft:
    | {
        title: string;
        scope: PlanScope;
        time: string;
        date?: string;
        durationMinutes: number;
        autoLock: boolean;
      }
    | null;
}

export function parseInviteQuery(search: string, state: AppState): InvitePayload | null {
  const params = new URLSearchParams(search);
  const hasInviteKey = INVITE_KEYS.some((key) => params.has(key));
  if (!hasInviteKey) return null;

  const settingsPatch: Partial<AppState["settings"]> = {};
  const profilePatch: Partial<AppState["profile"]> = {};
  let themeToOwn: string | null = null;

  const uid = normalizeUid(params.get("uid"));
  if (uid) profilePatch.inviteUid = uid;

  const gift = toInt(params.get("gift") ?? params.get("coins"), 0, 100000);
  if (gift !== null) profilePatch.coins = state.profile.coins + gift;

  const scene = params.get("scene");
  if (scene && SCENES.includes(scene as SceneId)) {
    settingsPatch.selectedScene = scene as SceneId;
  }

  const sound = toBool(params.get("sound"));
  if (sound !== null) settingsPatch.soundEnabled = sound;

  const work = toInt(params.get("work"), 1, 180);
  if (work !== null) settingsPatch.workMinutes = work;
  const breakMinutes = toInt(params.get("break"), 1, 60);
  if (breakMinutes !== null) settingsPatch.breakMinutes = breakMinutes;
  const longBreak = toInt(params.get("long"), 1, 90);
  if (longBreak !== null) settingsPatch.longBreakMinutes = longBreak;

  const autoBreak = toBool(params.get("autoBreak"));
  if (autoBreak !== null) settingsPatch.autoBreak = autoBreak;
  const longBreakEnabled = toBool(params.get("longBreak"));
  if (longBreakEnabled !== null) settingsPatch.longBreakEnabled = longBreakEnabled;

  const theme = params.get("theme")?.trim();
  if (theme && BACKGROUND_BY_ID[theme]) {
    settingsPatch.themeId = theme;
    profilePatch.equippedBackground = theme;
    if (!state.profile.ownedBackgrounds.includes(theme)) themeToOwn = theme;
  }

  let planDraft: InvitePayload["planDraft"] = null;
  const planTitle = params.get("planTitle")?.trim();
  const planTime = params.get("planTime")?.trim();
  const planScopeRaw = params.get("planScope")?.trim() as PlanScope | undefined;
  if (planTitle && planTime && planScopeRaw && PLAN_SCOPES.includes(planScopeRaw)) {
    planDraft = {
      title: planTitle.slice(0, 32),
      scope: planScopeRaw,
      time: planTime,
      date: params.get("planDate")?.trim() || undefined,
      durationMinutes: toInt(params.get("planDuration"), 5, 180) ?? state.settings.workMinutes,
      autoLock: toBool(params.get("planLock")) ?? true
    };
  }

  const seed = normalizeUid(params.get("seed")) ?? uid ?? "invite-default";
  return {
    seed,
    settingsPatch,
    profilePatch,
    shouldAddThemeOwnership: themeToOwn,
    planDraft
  };
}

function cleanupInviteQuery(): void {
  if (!window.location.search) return;
  const url = `${window.location.pathname}${window.location.hash}`;
  window.history.replaceState({}, "", url);
}

export function applyInviteBootstrapOnce(): { applied: boolean; reason: string } {
  const state = store.getState();
  const payload = parseInviteQuery(window.location.search, state);
  if (!payload) return { applied: false, reason: "no_invite_query" };

  const force = toBool(new URLSearchParams(window.location.search).get("force")) === true;
  const appliedSeed = localStorage.getItem(STORAGE_KEYS.inviteApplied);
  if (appliedSeed && !force) return { applied: false, reason: "already_applied" };

  if (Object.keys(payload.settingsPatch).length > 0) store.setSettings(payload.settingsPatch);

  let nextProfile = store.getState().profile;
  if (payload.shouldAddThemeOwnership && !nextProfile.ownedBackgrounds.includes(payload.shouldAddThemeOwnership)) {
    nextProfile = {
      ...nextProfile,
      ownedBackgrounds: [...nextProfile.ownedBackgrounds, payload.shouldAddThemeOwnership]
    };
  }
  if (Object.keys(payload.profilePatch).length > 0) {
    nextProfile = { ...nextProfile, ...payload.profilePatch };
  }
  if (nextProfile !== store.getState().profile) store.setProfile(nextProfile);

  if (payload.planDraft) {
    const created = createPlanFromDraft(payload.planDraft, Date.now());
    if (created.plan) store.upsertPlan(created.plan);
  }

  localStorage.setItem(STORAGE_KEYS.inviteApplied, payload.seed);
  cleanupInviteQuery();
  return { applied: true, reason: "ok" };
}


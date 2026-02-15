import { LEVEL_UNLOCK_ORDER, REWARD_RULES } from "./constants";
import { type AchievementId, type History, type Profile, type SceneId, type SettlementInfo } from "./types";
import { dayDiff, inHourRange, toDayKey, weekKey } from "../utils/date";

function levelFromXp(xp: number): number {
  return Math.floor(xp / REWARD_RULES.levelXpStep) + 1;
}

function weekWorkCount(history: History, now: Date): number {
  const nowWeek = weekKey(now);
  return Object.entries(history.daily).reduce((acc, [day, d]) => {
    if (weekKey(new Date(`${day}T00:00:00`)) === nowWeek) return acc + d.workCount;
    return acc;
  }, 0);
}

function addAchievement(profile: Profile, id: AchievementId, list: AchievementId[]): void {
  if (!profile.achievements.includes(id) && !list.includes(id)) list.push(id);
}

function unlockAchievements(
  profile: Profile,
  history: History,
  now: Date,
  workMinutes: number,
  unlocked: AchievementId[]
): void {
  if (profile.totalWorkSessions >= 1) addAchievement(profile, "first_focus", unlocked);
  if (profile.streakDays >= 3) addAchievement(profile, "streak_3", unlocked);
  if (profile.streakDays >= 7) addAchievement(profile, "streak_7", unlocked);
  if (profile.totalWorkSessions >= 10) addAchievement(profile, "total_10", unlocked);
  if (profile.totalWorkSessions >= 30) addAchievement(profile, "total_30", unlocked);
  if (profile.totalWorkSessions >= 100) addAchievement(profile, "total_100", unlocked);
  if (workMinutes >= 50) addAchievement(profile, "deep_50", unlocked);
  if (weekWorkCount(history, now) >= 10) addAchievement(profile, "week_10", unlocked);
  if (profile.noPauseRun >= 5) addAchievement(profile, "no_pause_5", unlocked);
  if (inHourRange(now, 7, 10)) addAchievement(profile, "early_bird", unlocked);
  if (inHourRange(now, 22, 1)) addAchievement(profile, "night_owl", unlocked);

  const sceneMinutesTotal = Object.values(history.sceneMinutes).reduce((a, b) => a + b, 0);
  if (sceneMinutesTotal >= 120) addAchievement(profile, "sound_120", unlocked);
}

export interface RewardResult {
  profile: Profile;
  history: History;
  settlement: SettlementInfo;
}

export function applyWorkCompletionReward(input: {
  profile: Profile;
  history: History;
  workMinutes: number;
  hadPause: boolean;
  cycleIndex: number;
  longBreakNext: boolean;
  selectedScene?: SceneId;
  now?: Date;
}): RewardResult {
  const now = input.now ?? new Date();
  const today = toDayKey(now);
  const profile: Profile = structuredClone(input.profile);
  const history: History = structuredClone(input.history);
  const streakBefore = profile.streakDays;
  const unlocked: AchievementId[] = [];

  const baseCoins = Math.floor((input.workMinutes / 5) * REWARD_RULES.coinsPerFiveMinutes);
  const bonusCoins = input.hadPause ? 0 : REWARD_RULES.noPauseBonusCoins;
  const coins = baseCoins + bonusCoins;
  const xp = input.workMinutes * REWARD_RULES.xpPerMinute;

  const currentWeek = weekKey(now);
  if (profile.makeupWeekKey !== currentWeek) {
    profile.makeupWeekKey = currentWeek;
    profile.makeupToken = REWARD_RULES.makeupTokenPerWeek;
  }

  let usedMakeupToken = false;
  const firstWorkToday = profile.lastCompletedDate !== today;

  if (firstWorkToday) {
    if (!profile.lastCompletedDate) {
      profile.streakDays = 1;
    } else {
      const gap = dayDiff(profile.lastCompletedDate, today);
      if (gap === 1) {
        profile.streakDays += 1;
      } else if (gap > 1) {
        if (gap === 2 && profile.makeupToken > 0) {
          profile.makeupToken -= 1;
          usedMakeupToken = true;
        } else {
          profile.streakDays = 1;
        }
      }
    }
    profile.lastCompletedDate = today;
  }

  const prevLevel = profile.level;
  profile.coins += coins;
  profile.xp += xp;
  profile.level = levelFromXp(profile.xp);
  if (profile.level > prevLevel) {
    for (let lv = prevLevel + 1; lv <= profile.level; lv += 1) {
      const unlockId = LEVEL_UNLOCK_ORDER[lv - 2];
      if (unlockId && !profile.ownedAccessories.includes(unlockId)) {
        profile.ownedAccessories.push(unlockId);
      }
    }
  }
  profile.totalWorkSessions += 1;
  profile.totalWorkMinutes += input.workMinutes;
  profile.noPauseRun = input.hadPause ? 0 : profile.noPauseRun + 1;

  if (!history.daily[today]) {
    history.daily[today] = { workCount: 0, workMinutes: 0 };
  }
  history.daily[today].workCount += 1;
  history.daily[today].workMinutes += input.workMinutes;

  if (input.selectedScene) {
    history.sceneMinutes[input.selectedScene] += input.workMinutes;
  }

  unlockAchievements(profile, history, now, input.workMinutes, unlocked);
  for (const id of unlocked) profile.achievements.push(id);

  return {
    profile,
    history,
    settlement: {
      workMinutes: input.workMinutes,
      baseCoins,
      bonusCoins,
      coins,
      xp,
      uninterrupted: !input.hadPause,
      streakBefore,
      streakAfter: profile.streakDays,
      streakIncreased: profile.streakDays > streakBefore,
      usedMakeupToken,
      unlockedAchievements: unlocked,
      cycleIndex: input.cycleIndex,
      longBreakNext: input.longBreakNext
    }
  };
}

export function emergencyExitClearsRewards(): { coins: 0; xp: 0 } {
  return { coins: 0, xp: 0 };
}

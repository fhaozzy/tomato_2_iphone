import { type AchievementId } from "./types";

export interface AchievementDef {
  id: AchievementId;
  name: string;
  desc: string;
}

export const ACHIEVEMENTS: AchievementDef[] = [
  { id: "first_focus", name: "初次专注", desc: "完成第 1 次 WORK" },
  { id: "streak_3", name: "三连", desc: "连续 3 天" },
  { id: "streak_7", name: "一周", desc: "连续 7 天" },
  { id: "total_10", name: "十颗", desc: "累计 10 次 WORK" },
  { id: "total_30", name: "三十颗", desc: "累计 30 次 WORK" },
  { id: "total_100", name: "一百颗", desc: "累计 100 次 WORK" },
  { id: "deep_50", name: "深度", desc: "单次 WORK >= 50min" },
  { id: "week_10", name: "稳定", desc: "本周完成 >= 10 次 WORK" },
  { id: "no_pause_5", name: "不打断", desc: "连续 5 次 WORK 无暂停" },
  { id: "early_bird", name: "早起", desc: "07:00-10:00 完成 1 次 WORK" },
  { id: "night_owl", name: "夜航", desc: "22:00-01:00 完成 1 次 WORK" },
  { id: "sound_120", name: "声景控", desc: "任意音景累计播放 >= 120min" }
];

export const ACHIEVEMENT_BY_ID = Object.fromEntries(ACHIEVEMENTS.map((x) => [x.id, x]));

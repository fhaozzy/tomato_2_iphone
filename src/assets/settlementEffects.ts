import { type SettlementInfo } from "../state/types";

export type SettlementFxId =
  | "starburst"
  | "confetti"
  | "firework"
  | "streak_flame"
  | "coin_rain"
  | "halo_pulse";

export interface SettlementFxPreset {
  id: SettlementFxId;
  name: string;
  svg: string;
}

const LIBRARY: Record<SettlementFxId, SettlementFxPreset> = {
  starburst: {
    id: "starburst",
    name: "\u661f\u5149\u7206\u53d1",
    svg: `
      <g class="settle-fx settle-fx-starburst" transform="translate(100 58)">
        <polygon class="sfx-star sfx-star-a" points="0,-20 5,-7 19,-7 8,1 12,15 0,7 -12,15 -8,1 -19,-7 -5,-7"></polygon>
        <polygon class="sfx-star sfx-star-b" points="-36,-4 -32,4 -24,4 -31,9 -28,16 -36,11 -44,16 -41,9 -48,4 -40,4"></polygon>
        <polygon class="sfx-star sfx-star-c" points="36,-4 40,4 48,4 41,9 44,16 36,11 28,16 31,9 24,4 32,4"></polygon>
      </g>
    `
  },
  confetti: {
    id: "confetti",
    name: "\u5f69\u7eb8\u98de\u821e",
    svg: `
      <g class="settle-fx settle-fx-confetti">
        <rect class="sfx-confetti c1" x="58" y="22" width="6" height="10" rx="2"></rect>
        <rect class="sfx-confetti c2" x="76" y="16" width="6" height="10" rx="2"></rect>
        <rect class="sfx-confetti c3" x="95" y="20" width="6" height="10" rx="2"></rect>
        <rect class="sfx-confetti c4" x="114" y="14" width="6" height="10" rx="2"></rect>
        <rect class="sfx-confetti c5" x="132" y="18" width="6" height="10" rx="2"></rect>
      </g>
    `
  },
  firework: {
    id: "firework",
    name: "\u70df\u706b\u7efd\u653e",
    svg: `
      <g class="settle-fx settle-fx-firework" transform="translate(100 56)">
        <circle class="sfx-fire-core" cx="0" cy="0" r="4"></circle>
        <path class="sfx-fire-ray r1" d="M0 0 L0 -24"></path>
        <path class="sfx-fire-ray r2" d="M0 0 L17 -17"></path>
        <path class="sfx-fire-ray r3" d="M0 0 L24 0"></path>
        <path class="sfx-fire-ray r4" d="M0 0 L17 17"></path>
        <path class="sfx-fire-ray r5" d="M0 0 L0 24"></path>
        <path class="sfx-fire-ray r6" d="M0 0 L-17 17"></path>
        <path class="sfx-fire-ray r7" d="M0 0 L-24 0"></path>
        <path class="sfx-fire-ray r8" d="M0 0 L-17 -17"></path>
      </g>
    `
  },
  streak_flame: {
    id: "streak_flame",
    name: "\u8fde\u80dc\u706b\u82d7",
    svg: `
      <g class="settle-fx settle-fx-streak" transform="translate(100 56)">
        <path class="sfx-flame f1" d="M-14 18 C-8 10,-2 6,-4 -4 C4 4,7 12,3 18 C1 22,-4 24,-8 24 C-12 24,-15 22,-14 18Z"></path>
        <path class="sfx-flame f2" d="M2 20 C8 10,12 2,10 -8 C18 0,20 10,16 18 C13 23,8 26,3 26 C-1 26,-3 23,2 20Z"></path>
      </g>
    `
  },
  coin_rain: {
    id: "coin_rain",
    name: "\u91d1\u5e01\u96e8",
    svg: `
      <g class="settle-fx settle-fx-coinrain">
        <circle class="sfx-coin k1" cx="70" cy="18" r="7"></circle>
        <circle class="sfx-coin k2" cx="92" cy="12" r="7"></circle>
        <circle class="sfx-coin k3" cx="114" cy="16" r="7"></circle>
        <circle class="sfx-coin k4" cx="132" cy="10" r="7"></circle>
      </g>
    `
  },
  halo_pulse: {
    id: "halo_pulse",
    name: "\u5149\u73af\u8109\u51b2",
    svg: `
      <g class="settle-fx settle-fx-halo" transform="translate(100 110)">
        <circle class="sfx-halo h1" cx="0" cy="0" r="70"></circle>
        <circle class="sfx-halo h2" cx="0" cy="0" r="70"></circle>
      </g>
    `
  }
};

const ROTATION: SettlementFxId[] = ["confetti", "coin_rain", "halo_pulse", "starburst"];

export function pickSettlementFx(settlement: SettlementInfo): SettlementFxPreset {
  if (settlement.unlockedAchievements.length > 0) return LIBRARY.firework;
  if (settlement.streakIncreased) return LIBRARY.streak_flame;
  if (settlement.uninterrupted) return LIBRARY.starburst;
  if (settlement.longBreakNext) return LIBRARY.coin_rain;
  const id = ROTATION[(Math.max(1, settlement.cycleIndex) - 1) % ROTATION.length];
  return LIBRARY[id];
}

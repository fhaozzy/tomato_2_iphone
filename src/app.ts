import { WebAudioEngine } from "./audio/audio";
import { ACCESSORY_BY_ID } from "./assets/accessories";
import { STICKER_BY_ID } from "./assets/stickers";
import { BACKGROUND_BY_ID } from "./assets/themes";
import { APP_TITLE, PLAN_CHECK_INTERVAL_MS, REWARD_RULES } from "./state/constants";
import { applyInviteBootstrapOnce } from "./state/invite";
import { createPlanFromDraft, getDuePlans, markOverdueAsMissed } from "./state/plans";
import { applyWorkCompletionReward } from "./state/rewards";
import { store } from "./state/store";
import { type AppState, type FocusPlan, type PageId, type TimerState } from "./state/types";
import { TimerEngine } from "./timer/timer";
import { OnboardingView } from "./ui/onboarding";
import { PlannerView } from "./ui/plannerView";
import { RewardsView } from "./ui/rewardsView";
import { SoundDrawerView } from "./ui/soundDrawer";
import { StatsView } from "./ui/statsView";
import { TimerView } from "./ui/timerView";
import { clamp, uid } from "./utils/math";

const SCENE_DISPLAY: Record<AppState["settings"]["selectedScene"], string> = {
  white: "白噪",
  pink: "粉噪",
  brown: "棕噪",
  fan: "风扇",
  hum: "低频嗡鸣",
  rain: "小雨"
};

function isFocusState(state: TimerState): boolean {
  return state === "WORKING" || state === "BREAK" || state === "LONG_BREAK";
}

function canPlaySound(state: AppState): boolean {
  return state.settings.soundEnabled && isFocusState(state.timer.state);
}

function mountPage(page: PageId, views: Record<PageId, HTMLElement>): void {
  for (const [id, node] of Object.entries(views)) {
    node.classList.toggle("hidden", id !== page);
  }
}

function applyTheme(state: AppState): void {
  const bgId = state.profile.equippedBackground ?? state.settings.themeId;
  const bg = BACKGROUND_BY_ID[bgId] ?? BACKGROUND_BY_ID["strawberry-dawn"];
  document.documentElement.style.setProperty("--bg-top", bg.top);
  document.documentElement.style.setProperty("--bg-bot", bg.bottom);
  document.documentElement.style.setProperty("--accent", bg.accent);
}

function openSettingsDialog(state: AppState): void {
  const work = window.prompt("Work minutes", String(state.settings.workMinutes));
  const brk = window.prompt("Break minutes", String(state.settings.breakMinutes));
  const longBrk = window.prompt("Long break minutes", String(state.settings.longBreakMinutes));
  if (!work || !brk || !longBrk) return;
  const nextWork = Math.max(1, Number(work));
  const nextBreak = Math.max(1, Number(brk));
  const nextLong = Math.max(1, Number(longBrk));
  const autoBreak = window.confirm("Enable auto break?");
  const longBreakEnabled = window.confirm("Enable long break every 4 focus sessions?");
  store.setSettings({
    workMinutes: nextWork,
    breakMinutes: nextBreak,
    longBreakMinutes: nextLong,
    autoBreak,
    longBreakEnabled
  });
}

export function initApp(container: HTMLElement): void {
  applyInviteBootstrapOnce();

  const audio = new WebAudioEngine();
  let timer!: TimerEngine;
  let activePlanId: string | null = null;

  const tryFullscreen = (): void => {
    if (document.fullscreenElement) return;
    const target = document.documentElement as HTMLElement & { requestFullscreen?: () => Promise<void> };
    target.requestFullscreen?.().catch(() => {
      /* iOS/PWA may ignore fullscreen requests */
    });
  };

  const setLockForPlan = (plan: FocusPlan): void => {
    store.setLockMode(plan.autoLock, plan.autoLock ? plan.id : null, `\u8ba1\u5212\u5230\u70b9\uff1a${plan.title}`);
    if (plan.autoLock) tryFullscreen();
  };

  const clearPlanLock = (): void => {
    store.setLockMode(false, null, "");
  };

  const startPlanNow = (plan: FocusPlan): boolean => {
    const s = store.getState();
    if (s.timer.state !== "IDLE") return false;
    const cycleIndex = (s.profile.totalWorkSessions % 4) + 1;
    timer.startWork(Math.max(5, plan.durationMinutes) * 60000, cycleIndex);
    activePlanId = plan.id;
    store.updatePlan(plan.id, { status: "running", triggeredAt: Date.now() });
    store.setPage("timer");
    store.setSoundDrawerOpen(false);
    setLockForPlan(plan);
    return true;
  };

  const checkPlans = (): void => {
    const s = store.getState();
    const now = Date.now();
    const cleaned = markOverdueAsMissed(s.planner.items, now);
    if (cleaned.some((item, idx) => item !== s.planner.items[idx])) store.setPlans(cleaned);
    if (activePlanId) return;
    const due = getDuePlans(cleaned, now);
    if (!due.length) return;
    startPlanNow(due[0]);
  };

  const goBreakFromSettlement = (): void => {
    const s = store.getState();
    if (s.timer.state !== "SETTLEMENT" || !s.timer.settlement) return;
    const longBreak = s.settings.longBreakEnabled && s.timer.settlement.longBreakNext;
    const durationMs = (longBreak ? s.settings.longBreakMinutes : s.settings.breakMinutes) * 60000;
    timer.startBreak(durationMs, longBreak);
    store.patchTimer({ settlement: null });
  };

  timer = new TimerEngine({
    onTick: (snapshot) => {
      store.setTimerState({
        state: snapshot.state,
        remainingMs: snapshot.remainingMs,
        session: snapshot.session,
        hadPauseInWork: snapshot.hadPauseInWork
      });
      const s = store.getState();
      if (s.settings.soundEnabled && isFocusState(snapshot.state)) {
        if (audio.isReady()) audio.playScene(s.settings.selectedScene);
      } else {
        audio.stopScene();
      }
    },
    onWorkCompleted: (payload) => {
      const s = store.getState();
      const reward = applyWorkCompletionReward({
        profile: s.profile,
        history: s.history,
        workMinutes: payload.workMinutes,
        hadPause: payload.hadPause,
        cycleIndex: payload.cycleIndex,
        longBreakNext: payload.longBreakNext,
        selectedScene: s.settings.soundEnabled ? (audio.currentScene() ?? s.settings.selectedScene) : undefined
      });
      store.setProfile(reward.profile);
      store.setHistory(reward.history);
      store.patchTimer({ settlement: reward.settlement });
      if (activePlanId) {
        store.updatePlan(activePlanId, { status: "completed", completedAt: Date.now() });
        activePlanId = null;
        clearPlanLock();
      }

      if (s.settings.autoBreak) {
        window.setTimeout(() => {
          const latest = store.getState();
          if (latest.timer.state === "SETTLEMENT") goBreakFromSettlement();
        }, 500);
      }
    },
    onBreakCompleted: () => {
      store.patchTimer({ settlement: null });
      clearPlanLock();
    }
  });

  const timerView = new TimerView({
    onOpenRewards: () => store.setPage("rewards"),
    onOpenStats: () => store.setPage("stats"),
    onOpenPlanner: () => store.setPage("planner"),
    onOpenSettings: () => openSettingsDialog(store.getState()),
    onOpenOnboarding: () => store.setPage("onboarding"),
    onToggleSound: () => {
      const s = store.getState();
      store.setSoundDrawerOpen(!s.ui.soundDrawerOpen);
    },
    onMainAction: () => {
      const s = store.getState();
      if (s.timer.state === "IDLE") {
        audio.initFromUserGesture().then(() => {
          audio.setMasterVolume(s.settings.masterVolume);
          audio.setSceneVolume(s.settings.sceneVolume);
          if (s.settings.soundEnabled) audio.playScene(s.settings.selectedScene);
        });
        const cycleIndex = (s.profile.totalWorkSessions % 4) + 1;
        timer.startWork(s.settings.workMinutes * 60000, cycleIndex);
        return;
      }
      if (s.timer.state === "PAUSED") timer.resumeWork();
    },
    onLongPressPause: () => timer.pauseWork(),
    onLongPressExit: () => {
      const confirmExit = window.confirm("Exit current focus? Current reward will be cleared.");
      if (!confirmExit) return;
      timer.emergencyExitToIdle();
      store.patchTimer({ settlement: null, hadPauseInWork: false });
      if (activePlanId) {
        store.updatePlan(activePlanId, { status: "missed" });
        activePlanId = null;
      }
      clearPlanLock();
      window.alert("Exited. Current reward cleared.");
    },
    onGoBreakFromSettlement: () => goBreakFromSettlement(),
    onBackHomeFromSettlement: () => {
      timer.finishSettlementToIdle();
      store.patchTimer({ settlement: null });
    }
  });

  const plannerView = new PlannerView({
    onBack: () => store.setPage("timer"),
    onCreatePlan: (draft) => {
      const created = createPlanFromDraft(draft);
      if (!created.plan || created.error) {
        window.alert(created.error ?? "\u521b\u5efa\u5931\u8d25");
        return;
      }
      store.upsertPlan(created.plan);
    },
    onDeletePlan: (id) => {
      if (activePlanId === id) {
        window.alert("\u8be5\u8ba1\u5212\u6b63\u5728\u6267\u884c\u4e2d");
        return;
      }
      store.removePlan(id);
    },
    onRunPlanNow: (id) => {
      const s = store.getState();
      const plan = s.planner.items.find((item) => item.id === id);
      if (!plan) return;
      const started = startPlanNow(plan);
      if (!started) window.alert("\u5f53\u524d\u5df2\u5728\u4e13\u6ce8\uff0c\u65e0\u6cd5\u7acb\u5373\u6267\u884c");
    }
  });

  const soundDrawer = new SoundDrawerView({
    onClose: () => store.setSoundDrawerOpen(false),
    onToggleEnabled: (enabled) => {
      store.setSettings({ soundEnabled: enabled });
      const s = store.getState();
      if (!enabled) {
        audio.stopScene();
        return;
      }
      if (!canPlaySound(s)) return;
      audio
        .initFromUserGesture()
        .then(() => {
          audio.setMasterVolume(s.settings.masterVolume);
          audio.setSceneVolume(s.settings.sceneVolume);
          audio.playScene(s.settings.selectedScene);
        })
        .catch(() => {
          /* ignore gesture policy errors */
        });
    },
    onSelectScene: (scene) => {
      store.setSettings({ selectedScene: scene });
      const s = store.getState();
      if (canPlaySound(s) && audio.isReady()) audio.playScene(scene);
    },
    onMasterVolume: (value) => {
      store.setSettings({ masterVolume: value });
      audio.setMasterVolume(value);
    },
    onSceneVolume: (value) => {
      store.setSettings({ sceneVolume: value });
      audio.setSceneVolume(value);
    }
  });

  const rewardsView = new RewardsView({
    onBack: () => store.setPage("timer"),
    onBuyAccessory: (id) => {
      const s = store.getState();
      const item = ACCESSORY_BY_ID[id];
      if (!item) return;
      if (s.profile.ownedAccessories.includes(id)) return;
      if (s.profile.coins < item.price) {
        window.alert("Not enough coins");
        return;
      }
      store.setProfile({
        ...s.profile,
        coins: s.profile.coins - item.price,
        ownedAccessories: [...s.profile.ownedAccessories, id]
      });
    },
    onEquipAccessory: (id) => {
      const s = store.getState();
      if (!s.profile.ownedAccessories.includes(id)) return;
      store.setProfile({ ...s.profile, equippedAccessory: id });
    },
    onBuyBackground: (id) => {
      const s = store.getState();
      const price = 10;
      if (s.profile.ownedBackgrounds.includes(id)) return;
      if (s.profile.coins < price) {
        window.alert("Not enough coins");
        return;
      }
      store.setProfile({
        ...s.profile,
        coins: s.profile.coins - price,
        ownedBackgrounds: [...s.profile.ownedBackgrounds, id]
      });
    },
    onEquipBackground: (id) => {
      const s = store.getState();
      if (!s.profile.ownedBackgrounds.includes(id)) return;
      store.setProfile({ ...s.profile, equippedBackground: id });
      store.setSettings({ themeId: id });
    },
    onBuySticker: (id) => {
      const s = store.getState();
      const sticker = STICKER_BY_ID[id];
      if (!sticker || s.profile.ownedStickers.includes(id)) return;
      if (s.profile.coins < sticker.price) {
        window.alert("Not enough coins");
        return;
      }
      store.setProfile({
        ...s.profile,
        coins: s.profile.coins - sticker.price,
        ownedStickers: [...s.profile.ownedStickers, id]
      });
    },
    onPlaceSticker: (stickerId) => {
      const s = store.getState();
      if (!s.profile.ownedStickers.includes(stickerId)) return;
      const placement = {
        id: uid("sticker"),
        stickerId,
        x: 0.4 + Math.random() * 0.2,
        y: 0.36 + Math.random() * 0.26,
        scale: 1,
        rotation: Math.round((Math.random() * 2 - 1) * 12)
      };
      store.setProfile({
        ...s.profile,
        placedStickers: [...s.profile.placedStickers, placement]
      });
    },
    onMovePlacedSticker: (placementId, x, y) => {
      const s = store.getState();
      store.setProfile({
        ...s.profile,
        placedStickers: s.profile.placedStickers.map((item) =>
          item.id === placementId ? { ...item, x: clamp(x, 0.03, 0.97), y: clamp(y, 0.04, 0.96) } : item
        )
      });
    },
    onRemovePlacedSticker: (placementId) => {
      const s = store.getState();
      store.setProfile({
        ...s.profile,
        placedStickers: s.profile.placedStickers.filter((item) => item.id !== placementId)
      });
    },
    onClearPlacedStickers: () => {
      const s = store.getState();
      store.setProfile({ ...s.profile, placedStickers: [] });
    }
  });

  const statsView = new StatsView({ onBack: () => store.setPage("timer") });
  const onboardingView = new OnboardingView({ onBack: () => store.setPage("timer") });

  const pages: Record<PageId, HTMLElement> = {
    timer: timerView.root,
    planner: plannerView.root,
    rewards: rewardsView.root,
    stats: statsView.root,
    onboarding: onboardingView.root
  };

  container.className = "app-shell";
  container.appendChild(timerView.root);
  container.appendChild(plannerView.root);
  container.appendChild(rewardsView.root);
  container.appendChild(statsView.root);
  container.appendChild(onboardingView.root);
  container.appendChild(soundDrawer.root);

  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) {
      timer.syncNow();
      checkPlans();
    }
  });
  window.addEventListener("focus", () => {
    timer.syncNow();
    checkPlans();
  });
  window.setInterval(checkPlans, PLAN_CHECK_INTERVAL_MS);

  store.subscribe((state) => {
    applyTheme(state);
    mountPage(state.ui.page, pages);

    const idleDefaultMs = state.settings.workMinutes * 60000;
    timerView.render({
      title: APP_TITLE,
      state: state.timer.state,
      remainingMs: state.timer.state === "IDLE" ? idleDefaultMs : state.timer.remainingMs,
      canOpenSettings: state.timer.state === "IDLE",
      soundLabel: state.settings.soundEnabled ? `音景：${SCENE_DISPLAY[state.settings.selectedScene]}` : "音景：关闭",
      accessorySvg: state.profile.equippedAccessory ? ACCESSORY_BY_ID[state.profile.equippedAccessory]?.svg : undefined,
      accessoryId: state.profile.equippedAccessory,
      soundEnabled: state.settings.soundEnabled,
      selectedScene: state.settings.selectedScene,
      settlement: state.timer.state === "SETTLEMENT" ? state.timer.settlement : null,
      lockMode: state.ui.lockMode,
      lockNotice: state.ui.lockNotice,
      placedStickers: state.profile.placedStickers
    });

    soundDrawer.render({
      open: state.ui.soundDrawerOpen && state.ui.page === "timer",
      soundEnabled: state.settings.soundEnabled,
      selectedScene: state.settings.selectedScene,
      masterVolume: state.settings.masterVolume,
      sceneVolume: state.settings.sceneVolume
    });

    rewardsView.render(state);
    plannerView.render({
      plans: state.planner.items,
      lockMode: state.ui.lockMode,
      lockPlanId: state.ui.lockPlanId,
      lockNotice: state.ui.lockNotice
    });
    statsView.render(state);

    if (!canPlaySound(state) || state.timer.state === "PAUSED" || state.timer.state === "SETTLEMENT") {
      audio.stopScene();
    }
  });

  const initial = store.getState();
  console.assert(REWARD_RULES.xpPerMinute === 10, "reward constant self-check failed");
  applyTheme(initial);
}

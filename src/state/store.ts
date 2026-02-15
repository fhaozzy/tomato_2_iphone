import {
  loadHistory,
  loadPlanner,
  loadProfile,
  loadSettings,
  saveHistory,
  savePlanner,
  saveProfile,
  saveSettings
} from "./persistence";
import { type AppState, type FocusPlan, type PageId, type SettlementInfo, type TimerSession, type TimerState } from "./types";

type Listener = (state: AppState) => void;

class AppStore {
  private state: AppState;

  private listeners = new Set<Listener>();

  constructor() {
    this.state = {
      settings: loadSettings(),
      profile: loadProfile(),
      history: loadHistory(),
      planner: loadPlanner(),
      timer: {
        state: "IDLE",
        remainingMs: 0,
        session: null,
        hadPauseInWork: false,
        settlement: null
      },
      ui: {
        page: "timer",
        soundDrawerOpen: false,
        showExitConfirm: false,
        lockMode: false,
        lockPlanId: null,
        lockNotice: ""
      }
    };
  }

  getState(): AppState {
    return this.state;
  }

  subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    listener(this.state);
    return () => this.listeners.delete(listener);
  }

  private emit(): void {
    for (const listener of this.listeners) listener(this.state);
  }

  setSettings(partial: Partial<AppState["settings"]>): void {
    this.state = { ...this.state, settings: { ...this.state.settings, ...partial } };
    saveSettings(this.state.settings);
    this.emit();
  }

  setProfile(profile: AppState["profile"]): void {
    this.state = { ...this.state, profile };
    saveProfile(profile);
    this.emit();
  }

  setHistory(history: AppState["history"]): void {
    this.state = { ...this.state, history };
    saveHistory(history);
    this.emit();
  }

  setPlanner(planner: AppState["planner"]): void {
    this.state = { ...this.state, planner };
    savePlanner(planner);
    this.emit();
  }

  setPlans(items: FocusPlan[]): void {
    this.state = { ...this.state, planner: { ...this.state.planner, items } };
    savePlanner(this.state.planner);
    this.emit();
  }

  upsertPlan(plan: FocusPlan): void {
    const items = this.state.planner.items.slice();
    const idx = items.findIndex((item) => item.id === plan.id);
    if (idx >= 0) items[idx] = plan;
    else items.unshift(plan);
    this.state = { ...this.state, planner: { ...this.state.planner, items } };
    savePlanner(this.state.planner);
    this.emit();
  }

  updatePlan(id: string, partial: Partial<FocusPlan>): void {
    const items = this.state.planner.items.map((item) => (item.id === id ? { ...item, ...partial } : item));
    this.state = { ...this.state, planner: { ...this.state.planner, items } };
    savePlanner(this.state.planner);
    this.emit();
  }

  removePlan(id: string): void {
    const items = this.state.planner.items.filter((item) => item.id !== id);
    this.state = { ...this.state, planner: { ...this.state.planner, items } };
    savePlanner(this.state.planner);
    this.emit();
  }

  patchTimer(next: Partial<AppState["timer"]>): void {
    this.state = { ...this.state, timer: { ...this.state.timer, ...next } };
    this.emit();
  }

  setTimerState(payload: {
    state: TimerState;
    remainingMs: number;
    session: TimerSession | null;
    hadPauseInWork?: boolean;
    settlement?: SettlementInfo | null;
  }): void {
    this.state = {
      ...this.state,
      timer: {
        ...this.state.timer,
        state: payload.state,
        remainingMs: Math.max(0, payload.remainingMs),
        session: payload.session,
        hadPauseInWork: payload.hadPauseInWork ?? this.state.timer.hadPauseInWork,
        settlement: payload.settlement ?? this.state.timer.settlement
      }
    };
    this.emit();
  }

  setPage(page: PageId): void {
    this.state = { ...this.state, ui: { ...this.state.ui, page } };
    this.emit();
  }

  setSoundDrawerOpen(open: boolean): void {
    this.state = { ...this.state, ui: { ...this.state.ui, soundDrawerOpen: open } };
    this.emit();
  }

  setExitConfirm(open: boolean): void {
    this.state = { ...this.state, ui: { ...this.state.ui, showExitConfirm: open } };
    this.emit();
  }

  setLockMode(active: boolean, planId: string | null, notice = ""): void {
    this.state = {
      ...this.state,
      ui: {
        ...this.state.ui,
        lockMode: active,
        lockPlanId: planId,
        lockNotice: active ? notice : ""
      }
    };
    this.emit();
  }
}

export const store = new AppStore();

console.assert(store.getState().settings.workMinutes > 0, "settings self-check: work duration should be > 0");

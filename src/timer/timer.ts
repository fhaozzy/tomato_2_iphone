import { TIMER_INTERVAL_MS } from "../state/constants";
import { type SessionType, type TimerSession, type TimerState } from "../state/types";
import { uid } from "../utils/math";
import { assertTransition, canTransition } from "./fsm";

export function calcRemainingRunning(endsAt: number, pausedTotalMs: number, now: number): number {
  return endsAt + pausedTotalMs - now;
}

export function calcRemainingPaused(endsAt: number, pausedTotalMs: number, pausedAt: number): number {
  return endsAt + pausedTotalMs - pausedAt;
}

interface TickSnapshot {
  state: TimerState;
  session: TimerSession | null;
  remainingMs: number;
  hadPauseInWork: boolean;
}

export interface WorkCompletedPayload {
  workMinutes: number;
  cycleIndex: number;
  hadPause: boolean;
  longBreakNext: boolean;
}

interface TimerEngineHandlers {
  onTick: (snapshot: TickSnapshot) => void;
  onWorkCompleted: (payload: WorkCompletedPayload) => void;
  onBreakCompleted: () => void;
}

export class TimerEngine {
  private state: TimerState = "IDLE";

  private session: TimerSession | null = null;

  private hadPauseInWork = false;

  private remainingMs = 0;

  private tickId: number | null = null;

  private handlers: TimerEngineHandlers;

  constructor(handlers: TimerEngineHandlers) {
    this.handlers = handlers;
  }

  getState(): TickSnapshot {
    return {
      state: this.state,
      session: this.session,
      remainingMs: this.remainingMs,
      hadPauseInWork: this.hadPauseInWork
    };
  }

  startWork(durationMs: number, cycleIndex: number): void {
    if (!canTransition(this.state, "WORKING") && this.state !== "IDLE") return;
    assertTransition(this.state, "WORKING");
    this.hadPauseInWork = false;
    this.session = this.createSession("WORK", "WORKING", durationMs, cycleIndex);
    this.state = "WORKING";
    this.startTicking();
    this.pushTick();
  }

  startBreak(durationMs: number, longBreak: boolean): void {
    const target: TimerState = longBreak ? "LONG_BREAK" : "BREAK";
    if (!canTransition(this.state, target)) return;
    assertTransition(this.state, target);
    const type: SessionType = longBreak ? "LONG_BREAK" : "BREAK";
    this.session = this.createSession(type, target, durationMs, this.session?.cycleIndex ?? 1);
    this.state = target;
    this.startTicking();
    this.pushTick();
  }

  pauseWork(): void {
    if (this.state !== "WORKING" || !this.session) return;
    assertTransition(this.state, "PAUSED");
    this.state = "PAUSED";
    this.session.state = "PAUSED";
    this.session.pausedAt = Date.now();
    this.hadPauseInWork = true;
    this.stopTicking();
    this.pushTick();
  }

  resumeWork(): void {
    if (this.state !== "PAUSED" || !this.session || !this.session.pausedAt) return;
    assertTransition(this.state, "WORKING");
    const now = Date.now();
    this.session.pausedTotalMs += now - this.session.pausedAt;
    this.session.pausedAt = undefined;
    this.session.state = "WORKING";
    this.state = "WORKING";
    this.startTicking();
    this.pushTick();
  }

  emergencyExitToIdle(): void {
    if (this.state !== "PAUSED") return;
    assertTransition(this.state, "IDLE");
    this.stopTicking();
    this.session = null;
    this.remainingMs = 0;
    this.state = "IDLE";
    this.hadPauseInWork = false;
    this.pushTick();
  }

  finishSettlementToIdle(): void {
    if (this.state !== "SETTLEMENT") return;
    assertTransition(this.state, "IDLE");
    this.session = null;
    this.remainingMs = 0;
    this.state = "IDLE";
    this.hadPauseInWork = false;
    this.pushTick();
  }

  syncNow(): void {
    this.updateRemaining();
    this.pushTick();
  }

  private createSession(type: SessionType, state: TimerState, durationMs: number, cycleIndex: number): TimerSession {
    const now = Date.now();
    return {
      id: uid(type.toLowerCase()),
      type,
      state,
      startedAt: now,
      endsAt: now + durationMs,
      pausedTotalMs: 0,
      durationMs,
      cycleIndex
    };
  }

  private startTicking(): void {
    this.stopTicking();
    this.tickId = window.setInterval(() => {
      this.updateRemaining();
      if (this.remainingMs <= 0) this.completeCurrentSession();
      this.pushTick();
    }, TIMER_INTERVAL_MS);
  }

  private stopTicking(): void {
    if (this.tickId !== null) window.clearInterval(this.tickId);
    this.tickId = null;
  }

  private updateRemaining(): void {
    if (!this.session) {
      this.remainingMs = 0;
      return;
    }
    if (this.state === "PAUSED" && this.session.pausedAt) {
      this.remainingMs = calcRemainingPaused(this.session.endsAt, this.session.pausedTotalMs, this.session.pausedAt);
      return;
    }
    if (this.state === "WORKING" || this.state === "BREAK" || this.state === "LONG_BREAK") {
      this.remainingMs = calcRemainingRunning(this.session.endsAt, this.session.pausedTotalMs, Date.now());
      return;
    }
    this.remainingMs = 0;
  }

  private completeCurrentSession(): void {
    if (!this.session) return;
    const completedSession = this.session;
    this.stopTicking();
    this.remainingMs = 0;

    if (completedSession.type === "WORK") {
      assertTransition(this.state, "SETTLEMENT");
      this.state = "SETTLEMENT";
      this.session = {
        ...completedSession,
        state: "SETTLEMENT"
      };
      const workMinutes = Math.round(completedSession.durationMs / 60000);
      const longBreakNext = completedSession.cycleIndex === 4;
      this.handlers.onWorkCompleted({
        workMinutes,
        cycleIndex: completedSession.cycleIndex,
        hadPause: this.hadPauseInWork,
        longBreakNext
      });
      return;
    }

    assertTransition(this.state, "IDLE");
    this.state = "IDLE";
    this.session = null;
    this.hadPauseInWork = false;
    this.handlers.onBreakCompleted();
  }

  private pushTick(): void {
    this.handlers.onTick(this.getState());
  }
}

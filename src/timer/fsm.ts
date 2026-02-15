import { type TimerState } from "../state/types";

const transitions: Record<TimerState, TimerState[]> = {
  IDLE: ["WORKING"],
  WORKING: ["PAUSED", "SETTLEMENT"],
  BREAK: ["IDLE"],
  LONG_BREAK: ["IDLE"],
  PAUSED: ["WORKING", "IDLE"],
  SETTLEMENT: ["BREAK", "LONG_BREAK", "IDLE"]
};

export function canTransition(from: TimerState, to: TimerState): boolean {
  return transitions[from].includes(to);
}

export function assertTransition(from: TimerState, to: TimerState): void {
  console.assert(canTransition(from, to), `invalid transition: ${from} -> ${to}`);
}

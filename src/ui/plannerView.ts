import { type FocusPlan, type PlanScope } from "../state/types";
import { scopeLabel } from "../state/plans";

interface PlannerDeps {
  onBack: () => void;
  onCreatePlan: (draft: {
    title: string;
    scope: PlanScope;
    time: string;
    date?: string;
    durationMinutes: number;
    autoLock: boolean;
  }) => void;
  onDeletePlan: (id: string) => void;
  onRunPlanNow: (id: string) => void;
}

export interface PlannerViewModel {
  plans: FocusPlan[];
  lockMode: boolean;
  lockPlanId: string | null;
  lockNotice: string;
}

function statusLabel(status: FocusPlan["status"]): string {
  if (status === "pending") return "\u5f85\u6267\u884c";
  if (status === "running") return "\u8fdb\u884c\u4e2d";
  if (status === "completed") return "\u5df2\u5b8c\u6210";
  return "\u5df2\u8d85\u65f6";
}

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

function toDateValue(ts: number): string {
  const d = new Date(ts);
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

function toTimeValue(ts: number): string {
  const d = new Date(ts);
  return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}

function formatDateTime(ts: number): string {
  const d = new Date(ts);
  return `${d.getMonth() + 1}/${d.getDate()} ${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}

function formatRemaining(ts: number): string {
  const diff = ts - Date.now();
  if (diff <= 0) return "\u5230\u70b9";
  const mins = Math.ceil(diff / 60000);
  if (mins < 60) return `${mins}\u5206\u949f\u540e`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return `${h}\u5c0f\u65f6${m}\u5206\u540e`;
}

export class PlannerView {
  readonly root: HTMLElement;

  private deps: PlannerDeps;

  private titleInput: HTMLInputElement;

  private scopeSelect: HTMLSelectElement;

  private timeInput: HTMLInputElement;

  private dateInput: HTMLInputElement;

  private durationInput: HTMLInputElement;

  private autoLockInput: HTMLInputElement;

  private plansWrap: HTMLElement;

  private lockState: HTMLElement;

  constructor(deps: PlannerDeps) {
    this.deps = deps;
    const now = Date.now() + 10 * 60 * 1000;
    this.root = document.createElement("section");
    this.root.className = "page page-planner hidden";
    this.root.innerHTML = `
      <header class="topbar topbar-solid">
        <button id="plannerBack" class="icon-btn">\u8fd4\u56de</button>
        <h2>\u8ba1\u5212\u4e2d\u5fc3</h2>
        <span class="spark-dot">*</span>
      </header>

      <section class="planner-hero card">
        <h3>\u4eca\u5929\u3001\u660e\u5929\u3001\u540e\u5929\uff0c\u4e5f\u53ef\u4ee5\u5b89\u6392\u5230\u672c\u5468/\u672c\u6708</h3>
        <p>\u5230\u70b9\u540e\u53ef\u81ea\u52a8\u8fdb\u5165\u9501\u5b9a\u4e13\u6ce8\u6a21\u5f0f\uff08\u5e94\u7528\u5185\uff09\u3002</p>
        <p id="plannerLockState" class="planner-lock-state"></p>
      </section>

      <form id="plannerForm" class="planner-form card">
        <label>\u8ba1\u5212\u540d\u79f0
          <input id="planTitle" type="text" maxlength="24" placeholder="\u6bd4\u5982\uff1a\u6570\u5b66\u4f5c\u4e1a / \u5199\u4f5c\u8bad\u7ec3" />
        </label>

        <div class="planner-row">
          <label>\u8303\u56f4
            <select id="planScope">
              <option value="today">\u4eca\u5929</option>
              <option value="tomorrow">\u660e\u5929</option>
              <option value="day_after">\u540e\u5929</option>
              <option value="week">\u672c\u5468</option>
              <option value="month">\u672c\u6708</option>
            </select>
          </label>
          <label>\u65f6\u95f4
            <input id="planTime" type="time" value="${toTimeValue(now)}" required />
          </label>
        </div>

        <div class="planner-row">
          <label>\u65e5\u671f\uff08\u672c\u5468/\u672c\u6708\uff09
            <input id="planDate" type="date" value="${toDateValue(now)}" />
          </label>
          <label>\u4e13\u6ce8\u65f6\u957f\uff08\u5206\u949f\uff09
            <input id="planDuration" type="number" min="5" max="180" step="5" value="25" required />
          </label>
        </div>

        <label class="planner-check">
          <input id="planAutoLock" type="checkbox" checked />
          <span>\u5230\u70b9\u81ea\u52a8\u9501\u5b9a\u4e13\u6ce8\u754c\u9762</span>
        </label>

        <button type="submit" class="main-btn">\u521b\u5efa\u8ba1\u5212</button>
      </form>

      <section class="planner-list card">
        <div class="block-head">
          <h3>\u8ba1\u5212\u5217\u8868</h3>
          <p id="plannerCount"></p>
        </div>
        <div id="plannerItems"></div>
      </section>
    `;

    this.titleInput = this.root.querySelector("#planTitle") as HTMLInputElement;
    this.scopeSelect = this.root.querySelector("#planScope") as HTMLSelectElement;
    this.timeInput = this.root.querySelector("#planTime") as HTMLInputElement;
    this.dateInput = this.root.querySelector("#planDate") as HTMLInputElement;
    this.durationInput = this.root.querySelector("#planDuration") as HTMLInputElement;
    this.autoLockInput = this.root.querySelector("#planAutoLock") as HTMLInputElement;
    this.plansWrap = this.root.querySelector("#plannerItems") as HTMLElement;
    this.lockState = this.root.querySelector("#plannerLockState") as HTMLElement;

    this.bind();
    this.syncDateInput();
  }

  private bind(): void {
    (this.root.querySelector("#plannerBack") as HTMLButtonElement).addEventListener("click", this.deps.onBack);

    this.scopeSelect.addEventListener("change", () => this.syncDateInput());
    (this.root.querySelector("#plannerForm") as HTMLFormElement).addEventListener("submit", (event) => {
      event.preventDefault();
      this.deps.onCreatePlan({
        title: this.titleInput.value,
        scope: this.scopeSelect.value as PlanScope,
        time: this.timeInput.value,
        date: this.dateInput.value,
        durationMinutes: Number(this.durationInput.value),
        autoLock: this.autoLockInput.checked
      });
      this.titleInput.value = "";
    });

    this.plansWrap.addEventListener("click", (event) => {
      const target = event.target as HTMLElement;
      const action = target.getAttribute("data-action");
      const id = target.getAttribute("data-id");
      if (!id || !action) return;
      if (action === "delete") this.deps.onDeletePlan(id);
      if (action === "run") this.deps.onRunPlanNow(id);
    });
  }

  private syncDateInput(): void {
    const scope = this.scopeSelect.value as PlanScope;
    const needsDate = scope === "week" || scope === "month";
    this.dateInput.disabled = !needsDate;
  }

  render(model: PlannerViewModel): void {
    const countNode = this.root.querySelector("#plannerCount") as HTMLElement;
    countNode.textContent = `${model.plans.length}\u6761`;

    this.lockState.textContent = model.lockMode
      ? `${model.lockNotice || "\u5f53\u524d\u6b63\u5728\u9501\u5b9a\u4e13\u6ce8"}`
      : "\u5f53\u524d\u672a\u9501\u5b9a";
    this.lockState.classList.toggle("is-active", model.lockMode);

    const sorted = model.plans.slice().sort((a, b) => a.startAt - b.startAt);
    if (!sorted.length) {
      this.plansWrap.innerHTML = `<p class="planner-empty">\u8fd8\u6ca1\u6709\u8ba1\u5212\uff0c\u5148\u5efa\u4e00\u4e2a\u3002</p>`;
      return;
    }

    this.plansWrap.innerHTML = sorted
      .map((item) => {
        const running = item.status === "running";
        const pending = item.status === "pending";
        const actionDisabled = running ? "disabled" : "";
        return `
          <article class="planner-item ${running ? "is-running" : ""}">
            <div class="planner-item-top">
              <h4>${item.title}</h4>
              <span class="chip">${statusLabel(item.status)}</span>
            </div>
            <p class="planner-meta">
              ${scopeLabel(item.scope)} | ${formatDateTime(item.startAt)} | ${item.durationMinutes}\u5206\u949f
              ${item.autoLock ? " | \u81ea\u52a8\u9501\u5b9a" : ""}
            </p>
            <p class="planner-remain">${pending ? formatRemaining(item.startAt) : "\u65f6\u95f4\u5df2\u8bb0\u5f55"}</p>
            <div class="planner-actions">
              <button class="sub-btn" data-action="run" data-id="${item.id}" ${actionDisabled}>\u7acb\u5373\u6267\u884c</button>
              <button class="sub-btn" data-action="delete" data-id="${item.id}">\u5220\u9664</button>
            </div>
          </article>
        `;
      })
      .join("");
  }
}


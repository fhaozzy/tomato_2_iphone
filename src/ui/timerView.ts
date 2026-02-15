import { DANGO_BASE_SVG, NORMAL_EYES, WORKING_EYES } from "../assets/dango";
import { pickSettlementFx } from "../assets/settlementEffects";
import { LONG_PRESS, UI_TEXT } from "../state/constants";
import { STICKER_BY_ID } from "../assets/stickers";
import { type SceneId, type SettlementInfo, type StickerPlacement, type TimerState } from "../state/types";
import { attachLongPress } from "../timer/longPress";
import { formatClock } from "./components";

interface TimerViewDeps {
  onOpenRewards: () => void;
  onOpenStats: () => void;
  onOpenPlanner: () => void;
  onOpenSettings: () => void;
  onOpenOnboarding: () => void;
  onToggleSound: () => void;
  onMainAction: () => void;
  onLongPressPause: () => void;
  onLongPressExit: () => void;
  onGoBreakFromSettlement: () => void;
  onBackHomeFromSettlement: () => void;
}

export interface TimerViewModel {
  title: string;
  state: TimerState;
  remainingMs: number;
  canOpenSettings: boolean;
  soundLabel: string;
  accessorySvg?: string;
  accessoryId?: string;
  soundEnabled: boolean;
  selectedScene: SceneId;
  settlement: SettlementInfo | null;
  lockMode: boolean;
  lockNotice: string;
  placedStickers: StickerPlacement[];
}

export class TimerView {
  readonly root: HTMLElement;

  private mainButton: HTMLButtonElement;

  private rewardsBtn: HTMLButtonElement;

  private statsBtn: HTMLButtonElement;

  private subtitleEl: HTMLElement;

  private timeEl: HTMLElement;

  private settingsBtn: HTMLButtonElement;

  private soundBtn: HTMLButtonElement;

  private plannerBtn: HTMLButtonElement;

  private longPressCleanup: (() => void) | null = null;

  private pressRing: SVGCircleElement;

  private pressTriggered = false;

  private currentState: TimerState = "IDLE";

  private settlementLayer: HTMLElement;

  private settlementTitle: HTMLElement;

  private settlementCards: HTMLElement;

  private lockBanner: HTMLElement;

  private stickerLayer: HTMLElement;

  private deps: TimerViewDeps;

  constructor(deps: TimerViewDeps) {
    this.deps = deps;
    this.root = document.createElement("section");
    this.root.className = "page page-timer state-idle";
    this.root.innerHTML = `
      <header class="topbar">
        <button id="btnRewards" class="icon-btn" aria-label="rewards">背包</button>
        <h1 id="title">TomatoDango</h1>
        <button id="btnStats" class="icon-btn" aria-label="stats">统计</button>
      </header>
      <main class="timer-main">
        <div id="dangoWrap" class="dango-wrap">${DANGO_BASE_SVG}</div>
        <div id="stickerLayer" class="timer-sticker-layer"></div>
        <div class="timer-text" id="timerText">25:00</div>
        <div class="timer-sub" id="timerSub">${UI_TEXT.idle}</div>
      </main>
      <footer class="controls">
        <div class="main-btn-wrap">
          <svg class="press-ring" viewBox="0 0 64 64" aria-hidden="true">
            <circle cx="32" cy="32" r="26"></circle>
          </svg>
          <button id="mainBtn" class="main-btn">开始专注</button>
        </div>
        <div id="lockBanner" class="lock-banner hidden"></div>
        <div class="sub-controls">
          <button id="soundBtn" class="sub-btn">音景</button>
          <button id="plannerBtn" class="sub-btn">计划</button>
          <button id="settingsBtn" class="sub-btn">设置</button>
        </div>
        <button id="onboardingBtn" class="link-btn">锁定说明</button>
      </footer>
      <section id="settlementLayer" class="settlement hidden">
        <div class="settlement-panel">
          <h2 id="settlementTitle"></h2>
          <div id="settlementCards" class="settlement-cards"></div>
          <div class="settlement-actions">
            <button id="goBreakBtn" class="main-btn">进入休息</button>
            <button id="goHomeBtn" class="sub-btn">回到首页</button>
          </div>
        </div>
      </section>
    `;

    this.mainButton = this.root.querySelector("#mainBtn") as HTMLButtonElement;
    this.rewardsBtn = this.root.querySelector("#btnRewards") as HTMLButtonElement;
    this.statsBtn = this.root.querySelector("#btnStats") as HTMLButtonElement;
    this.subtitleEl = this.root.querySelector("#timerSub") as HTMLElement;
    this.timeEl = this.root.querySelector("#timerText") as HTMLElement;
    this.settingsBtn = this.root.querySelector("#settingsBtn") as HTMLButtonElement;
    this.soundBtn = this.root.querySelector("#soundBtn") as HTMLButtonElement;
    this.plannerBtn = this.root.querySelector("#plannerBtn") as HTMLButtonElement;
    this.pressRing = this.root.querySelector(".press-ring circle") as SVGCircleElement;
    this.settlementLayer = this.root.querySelector("#settlementLayer") as HTMLElement;
    this.settlementTitle = this.root.querySelector("#settlementTitle") as HTMLElement;
    this.settlementCards = this.root.querySelector("#settlementCards") as HTMLElement;
    this.lockBanner = this.root.querySelector("#lockBanner") as HTMLElement;
    this.stickerLayer = this.root.querySelector("#stickerLayer") as HTMLElement;

    this.bind();
  }

  private bind(): void {
    this.rewardsBtn.addEventListener("click", this.deps.onOpenRewards);
    this.statsBtn.addEventListener("click", this.deps.onOpenStats);
    this.plannerBtn.addEventListener("click", this.deps.onOpenPlanner);
    (this.root.querySelector("#onboardingBtn") as HTMLButtonElement).addEventListener("click", this.deps.onOpenOnboarding);
    this.soundBtn.addEventListener("click", this.deps.onToggleSound);
    this.mainButton.addEventListener("click", () => {
      if (this.pressTriggered) {
        this.pressTriggered = false;
        return;
      }
      this.deps.onMainAction();
    });
    this.settingsBtn.addEventListener("click", () => {
      if (this.settingsBtn.disabled) return;
      this.deps.onOpenSettings();
    });
    (this.root.querySelector("#goBreakBtn") as HTMLButtonElement).addEventListener("click", this.deps.onGoBreakFromSettlement);
    (this.root.querySelector("#goHomeBtn") as HTMLButtonElement).addEventListener("click", this.deps.onBackHomeFromSettlement);
  }

  private installLongPress(state: TimerState): void {
    this.longPressCleanup?.();
    this.longPressCleanup = null;
    this.setPressProgress(0);

    if (state === "WORKING") {
      this.longPressCleanup = attachLongPress(this.mainButton, {
        thresholdMs: LONG_PRESS.pauseMs,
        onProgress: (progress) => this.setPressProgress(progress),
        onComplete: () => {
          this.pressTriggered = true;
          this.deps.onLongPressPause();
        }
      });
      return;
    }

    if (state === "PAUSED") {
      this.longPressCleanup = attachLongPress(this.mainButton, {
        thresholdMs: LONG_PRESS.exitMs,
        onProgress: (progress) => this.setPressProgress(progress),
        onComplete: () => {
          this.pressTriggered = true;
          this.deps.onLongPressExit();
        }
      });
    }
  }

  private setPressProgress(progress: number): void {
    const circumference = 2 * Math.PI * 26;
    const value = circumference * (1 - progress);
    this.pressRing.style.strokeDasharray = `${circumference}`;
    this.pressRing.style.strokeDashoffset = `${value}`;
  }

  private updateEyes(working: boolean): void {
    const eyes = this.root.querySelector("#face-eyes");
    if (!eyes) return;
    eyes.innerHTML = working ? WORKING_EYES : NORMAL_EYES;
  }

  private renderSettlement(settlement: SettlementInfo | null): void {
    if (!settlement) {
      this.settlementLayer.classList.add("hidden");
      this.settlementLayer.removeAttribute("data-fx-id");
      const fx = this.root.querySelector("#fx");
      if (fx) fx.innerHTML = "";
      return;
    }

    const chosenFx = pickSettlementFx(settlement);
    this.settlementLayer.classList.remove("hidden");
    this.settlementLayer.setAttribute("data-fx-id", chosenFx.id);
    this.settlementTitle.textContent = `\u5b8c\u6210\uff01 +${settlement.coins} \u756a\u8304\u5e01 +${settlement.xp} \u7ecf\u9a8c`;
    this.settlementCards.innerHTML = `
      <article class="card">\u672c\u6b21\u4e13\u6ce8\uff1a${settlement.workMinutes} \u5206\u949f</article>
      <article class="card">\u4e0d\u4e2d\u65ad\u5956\u52b1\uff1a${settlement.bonusCoins > 0 ? "+2 \u756a\u8304\u5e01" : "\u65e0"}</article>
      <article class="card">\u8fde\u7eed\u5929\u6570\uff1a${settlement.streakBefore} -> ${settlement.streakAfter}${settlement.usedMakeupToken ? "\uff08\u5df2\u7528\u8865\u7b7e\u5238\uff09" : ""}</article>
      <article class="card">\u5e86\u795d\u7279\u6548\uff1a${chosenFx.name}${settlement.unlockedAchievements.length > 0 ? `\uff08\u65b0\u6210\u5c31 +${settlement.unlockedAchievements.length}\uff09` : ""}</article>
    `;
    const fx = this.root.querySelector("#fx");
    if (fx) fx.innerHTML = chosenFx.svg;
  }

  private renderAccessoryFx(
    accessoryId: string | undefined,
    state: TimerState,
    soundEnabled: boolean,
    selectedScene: SceneId
  ): void {
    const fx = this.root.querySelector("#acc-fx");
    if (!fx) return;

    if (!accessoryId) {
      this.root.removeAttribute("data-acc-id");
      fx.innerHTML = "";
      return;
    }

    this.root.setAttribute("data-acc-id", accessoryId);
    const working = state === "WORKING";
    const resting = state === "BREAK" || state === "LONG_BREAK";
    const settling = state === "SETTLEMENT";
    let markup = "";

    if (working) {
      markup += `<circle class="acc-aura" cx="100" cy="110" r="76"></circle>`;
    }
    if (accessoryId === "starPin" && working) {
      markup += `
        <polygon class="acc-star twinkle" points="152,58 155,65 162,65 156,69 158,76 152,72 146,76 148,69 142,65 149,65"></polygon>
        <polygon class="acc-star twinkle delay" points="136,72 138,76 143,76 139,79 141,84 136,81 131,84 133,79 129,76 134,76"></polygon>
      `;
    }
    if (accessoryId === "roundGlasses" && working) {
      markup += `<path class="acc-glint" d="M64 96 L86 78"></path>`;
    }
    if (accessoryId === "musicNote" && soundEnabled) {
      markup += `
        <path class="acc-note note-float" d="M152 88 V70 L162 68 V84"></path>
        <circle class="acc-note note-float" cx="151" cy="91" r="3.2"></circle>
      `;
    }
    if (accessoryId === "rainHood" && soundEnabled && selectedScene === "rain") {
      markup += `
        <circle class="acc-drop drip" cx="88" cy="42" r="3"></circle>
        <circle class="acc-drop drip delay" cx="106" cy="38" r="2.6"></circle>
        <circle class="acc-drop drip more-delay" cx="122" cy="44" r="2.8"></circle>
      `;
    }
    if (accessoryId === "leafCrown" && working) {
      markup += `
        <path class="acc-leaf-wave" d="M62 52 Q56 44 50 50"></path>
        <path class="acc-leaf-wave delay" d="M138 52 Q144 44 150 50"></path>
      `;
    }
    if (accessoryId === "catEars" && resting) {
      markup += `
        <circle class="acc-paw paw-pop" cx="70" cy="70" r="4"></circle>
        <circle class="acc-paw paw-pop delay" cx="130" cy="70" r="4"></circle>
      `;
    }
    if (accessoryId === "heartBand" && settling) {
      markup += `<path class="acc-heart pulse" d="M100 42 C96 36,88 38,88 45 C88 50,92 53,100 60 C108 53,112 50,112 45 C112 38,104 36,100 42Z"></path>`;
    }
    if (accessoryId === "sleepCap" && resting) {
      markup += `<text class="acc-zzz zzz-float" x="136" y="54">Zz</text>`;
    }
    fx.innerHTML = markup;
  }

  private renderPlacedStickers(items: StickerPlacement[]): void {
    this.stickerLayer.innerHTML = items
      .map((item) => {
        const sticker = STICKER_BY_ID[item.stickerId];
        if (!sticker) return "";
        const left = Math.max(4, Math.min(96, item.x * 100));
        const top = Math.max(4, Math.min(96, item.y * 100));
        const scale = Math.max(0.6, Math.min(1.8, item.scale || 1));
        const rotation = Number.isFinite(item.rotation) ? item.rotation : 0;
        return `
          <div class="timer-sticker" style="left:${left}%;top:${top}%;transform:translate(-50%, -50%) scale(${scale}) rotate(${rotation}deg)">
            ${sticker.svg}
          </div>
        `;
      })
      .join("");
  }

  render(model: TimerViewModel): void {
    this.root.className = `page page-timer state-${model.state.toLowerCase()}${model.lockMode ? " lock-mode" : ""}`;
    (this.root.querySelector("#title") as HTMLElement).textContent = model.title;
    this.timeEl.textContent = formatClock(model.remainingMs);
    this.soundBtn.textContent = model.soundLabel;

    let subtitle = UI_TEXT.idle;
    if (model.state === "WORKING") subtitle = UI_TEXT.working;
    if (model.state === "BREAK") subtitle = UI_TEXT.break;
    if (model.state === "LONG_BREAK") subtitle = UI_TEXT.longBreak;
    if (model.state === "PAUSED") subtitle = UI_TEXT.paused;
    if (model.state === "SETTLEMENT") subtitle = "做得很棒";
    if (model.lockMode && model.state !== "SETTLEMENT") subtitle = model.lockNotice || "计划锁定中";
    this.subtitleEl.textContent = subtitle;

    const settingsDisabled = !model.canOpenSettings || model.lockMode;
    this.settingsBtn.disabled = settingsDisabled;
    this.settingsBtn.classList.toggle("is-disabled", settingsDisabled);
    const navDisabled = model.state === "WORKING" || model.lockMode;
    this.rewardsBtn.disabled = navDisabled;
    this.statsBtn.disabled = navDisabled;
    this.plannerBtn.disabled = navDisabled;
    this.soundBtn.disabled = model.lockMode;

    this.lockBanner.textContent = model.lockMode ? model.lockNotice || "计划锁定中" : "";
    this.lockBanner.classList.toggle("hidden", !model.lockMode);

    let mainLabel = "开始专注";
    if (model.state === "WORKING") mainLabel = "长按暂停";
    if (model.state === "PAUSED") mainLabel = "继续（长按退出）";
    if (model.state === "BREAK" || model.state === "LONG_BREAK") mainLabel = "休息中";
    if (model.state === "SETTLEMENT") mainLabel = "结算中";
    this.mainButton.textContent = mainLabel;
    this.mainButton.disabled = model.state === "BREAK" || model.state === "LONG_BREAK" || model.state === "SETTLEMENT";

    if (this.currentState !== model.state) {
      this.installLongPress(model.state);
      this.currentState = model.state;
    }

    const acc = this.root.querySelector("#acc");
    if (acc) acc.innerHTML = model.accessorySvg ?? "";
    this.renderAccessoryFx(model.accessoryId, model.state, model.soundEnabled, model.selectedScene);
    this.renderPlacedStickers(model.placedStickers);
    this.updateEyes(model.state === "WORKING");
    this.renderSettlement(model.settlement);
  }
}

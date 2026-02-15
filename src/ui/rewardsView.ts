import { ACCESSORIES } from "../assets/accessories";
import { STICKERS } from "../assets/stickers";
import { BACKGROUNDS } from "../assets/themes";
import { ACHIEVEMENTS } from "../state/achievements";
import { type AppState } from "../state/types";
import { clamp } from "../utils/math";

interface RewardsDeps {
  onBack: () => void;
  onBuyAccessory: (id: string) => void;
  onEquipAccessory: (id: string) => void;
  onBuyBackground: (id: string) => void;
  onEquipBackground: (id: string) => void;
  onBuySticker: (id: string) => void;
  onPlaceSticker: (stickerId: string) => void;
  onMovePlacedSticker: (placementId: string, x: number, y: number) => void;
  onRemovePlacedSticker: (placementId: string) => void;
  onClearPlacedStickers: () => void;
}

const ACCESSORY_EFFECT_TEXT: Record<string, string> = {
  bow: "\u4e13\u6ce8\u65f6\u8f7b\u5fae\u6447\u6446",
  strawberryHat: "\u5f00\u59cb\u4e13\u6ce8\u65f6\u5f39\u4e00\u4e0b",
  roundGlasses: "\u4e13\u6ce8\u65f6\u51fa\u73b0\u955c\u7247\u95ea\u5149",
  starPin: "\u4e13\u6ce8\u4e2d\u5468\u671f\u6027\u95ea\u661f",
  leafCrown: "\u4e13\u6ce8\u65f6\u53f6\u7247\u8f7b\u6446",
  sleepCap: "\u4f11\u606f\u65f6\u8f7b\u5fae\u6643\u52a8",
  blushMore: "\u4e13\u6ce8\u540e\u8150\u7ea2\u66f4\u660e\u663e",
  tinyMustache: "\u6682\u505c\u65f6\u80e1\u5b50\u62d6\u4e00\u4e0b",
  musicNote: "\u5f00\u97f3\u4e50\u65f6\u97f3\u7b26\u6d6e\u52a8",
  heartBand: "\u4e13\u6ce8\u5b8c\u6210\u65f6\u7231\u5fc3\u95ea\u70c1",
  catEars: "\u4f11\u606f\u65f6\u8033\u6735\u8f7b\u6296",
  rainHood: "\u5c0f\u96e8\u97f3\u666f\u65f6\u89e6\u53d1\u96e8\u6ef4"
};

function previewDango(accessorySvg: string): string {
  return `
    <svg viewBox="0 0 200 200" width="132" height="108" aria-label="accessory preview">
      <circle cx="100" cy="110" r="68" fill="#FF6A70"></circle>
      <ellipse cx="76" cy="85" rx="24" ry="16" fill="#ffffff" opacity="0.25"></ellipse>
      <circle cx="76" cy="110" r="5.5" fill="#2B2B2B"></circle>
      <circle cx="124" cy="110" r="5.5" fill="#2B2B2B"></circle>
      <path d="M86 132 C 95 140, 105 140, 114 132" stroke="#2B2B2B" stroke-width="5" fill="none" stroke-linecap="round"></path>
      ${accessorySvg}
    </svg>
  `;
}

export class RewardsView {
  readonly root: HTMLElement;

  private deps: RewardsDeps;

  private stickerPalette: HTMLElement;

  private stickerBoard: HTMLElement;

  private drag: { placementId: string; pointerId: number } | null = null;

  constructor(deps: RewardsDeps) {
    this.deps = deps;
    this.root = document.createElement("section");
    this.root.className = "page page-rewards hidden";
    this.root.innerHTML = `
      <header class="topbar topbar-solid">
        <button id="rvBack" class="icon-btn">\u8fd4\u56de</button>
        <h2>\u56e2\u5b50\u80cc\u5305</h2>
        <span class="spark-dot">*</span>
      </header>

      <section class="rewards-hero">
        <div class="hero-copy">
          <p class="hero-eyebrow">TomatoDango \u88c5\u626e\u4ed3\u5e93</p>
          <h3>\u4e0d\u53ea\u662f\u6536\u85cf\uff0c\u88c5\u5907\u540e\u4f1a\u548c\u5c0f\u756a\u8304\u4e92\u52a8\u3002</h3>
          <p class="hero-sub">\u7528\u756a\u8304\u5e01\u89e3\u9501\u88c5\u626e\u3001\u80cc\u666f\u4e0e\u8d34\u7eb8\uff0c\u63d0\u5347\u966a\u4f34\u611f\u3002</p>
        </div>
        <div id="rvStats" class="rewards-stats-hero"></div>
      </section>

      <section class="content-block">
        <div class="block-head">
          <h3>\u6536\u85cf\u96f7\u8fbe</h3>
          <p id="rvCollectionSummary"></p>
        </div>
        <div id="rvCollection" class="collection-grid"></div>
      </section>

      <section class="content-block">
        <div class="block-head">
          <h3>\u88c5\u626e\u5e93</h3>
          <p>\u88c5\u5907\u540e\u89e6\u53d1\u4e92\u52a8\u6548\u679c</p>
        </div>
        <div id="rvAccessories" class="shop-grid shop-grid-rich"></div>
      </section>

      <section class="content-block">
        <div class="block-head">
          <h3>\u80cc\u666f\u4e3b\u9898</h3>
          <p>8 \u5957\u6c1b\u56f4\u914d\u8272</p>
        </div>
        <div id="rvBackgrounds" class="shop-grid shop-grid-rich"></div>
      </section>

      <section class="content-block">
        <div class="block-head">
          <h3>\u8d34\u7eb8\u518c</h3>
          <p>12 \u5f20\u53ef\u6536\u96c6\u8d34\u7eb8</p>
        </div>
        <div id="rvStickers" class="shop-grid shop-grid-rich"></div>
      </section>

      <section class="content-block">
        <div class="block-head">
          <h3>\u81ea\u7531\u8d34\u7eb8</h3>
          <p>\u5df2\u89e3\u9501\u8d34\u7eb8\u53ef\u62d6\u62fd\u7c98\u8d34</p>
        </div>
        <div class="sticker-lab">
          <div id="rvStickerPalette" class="sticker-palette"></div>
          <div id="rvStickerBoard" class="sticker-board"></div>
          <button id="rvClearBoard" class="sub-btn">\u6e05\u7a7a\u5e03\u5c40</button>
        </div>
      </section>

      <section class="content-block">
        <div class="block-head">
          <h3>\u6210\u5c31\u5899</h3>
          <p id="rvAchProgress"></p>
        </div>
        <div id="rvAchievements" class="achievement-grid achievement-grid-rich"></div>
      </section>
    `;
    (this.root.querySelector("#rvBack") as HTMLButtonElement).addEventListener("click", this.deps.onBack);
    this.stickerPalette = this.root.querySelector("#rvStickerPalette") as HTMLElement;
    this.stickerBoard = this.root.querySelector("#rvStickerBoard") as HTMLElement;
    this.bindStickerBoard();
  }

  private renderHeaderStats(state: AppState): void {
    const p = state.profile;
    const currentLevelBaseXp = Math.max(0, (p.level - 1) * 1000);
    const levelProgress = Math.max(0, Math.min(1, (p.xp - currentLevelBaseXp) / 1000));
    const nextUnlock = Math.max(0, Math.min(1000, 1000 - (p.xp - currentLevelBaseXp)));

    (this.root.querySelector("#rvStats") as HTMLElement).innerHTML = `
      <article class="hero-metric">
        <p class="metric-label">\u756a\u8304\u5e01</p>
        <p class="metric-value">${p.coins}</p>
      </article>
      <article class="hero-metric">
        <p class="metric-label">\u7b49\u7ea7</p>
        <p class="metric-value">Lv.${p.level}</p>
      </article>
      <article class="hero-metric hero-metric-wide">
        <p class="metric-label">\u8ddd\u79bb\u4e0b\u4e00\u89e3\u9501</p>
        <p class="metric-value">${nextUnlock} XP</p>
        <div class="meter">
          <span style="width:${Math.round(levelProgress * 100)}%"></span>
        </div>
      </article>
    `;
  }

  private renderCollectionProgress(state: AppState): void {
    const p = state.profile;
    const rows = [
      { label: "\u88c5\u626e", owned: p.ownedAccessories.length, total: ACCESSORIES.length },
      { label: "\u80cc\u666f", owned: p.ownedBackgrounds.length, total: BACKGROUNDS.length },
      { label: "\u8d34\u7eb8", owned: p.ownedStickers.length, total: STICKERS.length },
      { label: "\u6210\u5c31", owned: p.achievements.length, total: ACHIEVEMENTS.length }
    ];

    const collected = rows.reduce((acc, x) => acc + x.owned, 0);
    const total = rows.reduce((acc, x) => acc + x.total, 0);
    const ratio = total > 0 ? Math.round((collected / total) * 100) : 0;

    (this.root.querySelector("#rvCollectionSummary") as HTMLElement).textContent = `${collected}/${total} (${ratio}%)`;

    const wrap = this.root.querySelector("#rvCollection") as HTMLElement;
    wrap.innerHTML = rows
      .map((x, i) => {
        const pct = x.total > 0 ? Math.round((x.owned / x.total) * 100) : 0;
        return `
          <article class="collect-card" style="--collect-delay:${i * 70}ms;">
            <div class="collect-top">
              <h4>${x.label}</h4>
              <span>${x.owned}/${x.total}</span>
            </div>
            <div class="collect-track">
              <span style="width:${pct}%"></span>
            </div>
          </article>
        `;
      })
      .join("");
  }

  private renderAccessories(state: AppState): void {
    const p = state.profile;
    const wrap = this.root.querySelector("#rvAccessories") as HTMLElement;
    wrap.innerHTML = "";

    for (const item of ACCESSORIES) {
      const owned = p.ownedAccessories.includes(item.id);
      const equipped = p.equippedAccessory === item.id;
      const card = document.createElement("article");
      card.className = `shop-card shop-card-rich ${equipped ? "is-equipped" : owned ? "is-owned" : "is-locked"}`;
      card.innerHTML = `
        <div class="shop-card-head">
          <h4>${item.name}</h4>
          <span class="chip">${equipped ? "\u5df2\u88c5\u5907" : owned ? "\u5df2\u62e5\u6709" : "\u65b0\u54c1"}</span>
        </div>
        <div class="shop-preview">${previewDango(item.svg)}</div>
        <p class="shop-effect">\u4e92\u52a8\uff1a${ACCESSORY_EFFECT_TEXT[item.id] ?? "\u88c5\u5907\u540e\u89e6\u53d1\u52a8\u6001\u6548\u679c"}</p>
        <p class="shop-price">${owned ? "\u5df2\u89e3\u9501" : `${item.price} \u756a\u8304\u5e01`}</p>
        <button class="shop-action">${equipped ? "\u5df2\u88c5\u5907" : owned ? "\u88c5\u5907" : "\u8d2d\u4e70"}</button>
      `;

      const btn = card.querySelector(".shop-action") as HTMLButtonElement;
      if (equipped) btn.disabled = true;
      btn.addEventListener("click", () => {
        if (owned) this.deps.onEquipAccessory(item.id);
        else this.deps.onBuyAccessory(item.id);
      });
      wrap.appendChild(card);
    }
  }

  private renderBackgrounds(state: AppState): void {
    const p = state.profile;
    const wrap = this.root.querySelector("#rvBackgrounds") as HTMLElement;
    wrap.innerHTML = "";

    for (const bg of BACKGROUNDS) {
      const price = 10;
      const owned = p.ownedBackgrounds.includes(bg.id);
      const equipped = p.equippedBackground === bg.id;
      const card = document.createElement("article");
      card.className = `shop-card shop-card-rich ${equipped ? "is-equipped" : owned ? "is-owned" : "is-locked"}`;
      card.innerHTML = `
        <div class="shop-card-head">
          <h4>${bg.name}</h4>
          <span class="chip">${equipped ? "\u5df2\u542f\u7528" : owned ? "\u5df2\u62e5\u6709" : "\u4e3b\u9898"}</span>
        </div>
        <div class="theme-chip" style="background:linear-gradient(180deg,${bg.top},${bg.bottom})"></div>
        <p class="shop-price">${owned ? "\u5df2\u89e3\u9501" : `${price} \u756a\u8304\u5e01`}</p>
        <button class="shop-action">${equipped ? "\u4f7f\u7528\u4e2d" : owned ? "\u4f7f\u7528" : "\u8d2d\u4e70"}</button>
      `;

      const btn = card.querySelector(".shop-action") as HTMLButtonElement;
      if (equipped) btn.disabled = true;
      btn.addEventListener("click", () => {
        if (owned) this.deps.onEquipBackground(bg.id);
        else this.deps.onBuyBackground(bg.id);
      });
      wrap.appendChild(card);
    }
  }

  private renderStickers(state: AppState): void {
    const p = state.profile;
    const wrap = this.root.querySelector("#rvStickers") as HTMLElement;
    wrap.innerHTML = "";

    for (const s of STICKERS) {
      const owned = p.ownedStickers.includes(s.id);
      const card = document.createElement("article");
      card.className = `shop-card shop-card-rich ${owned ? "is-owned" : "is-locked"}`;
      card.innerHTML = `
        <div class="shop-card-head">
          <h4>${s.name}</h4>
          <span class="chip">${owned ? "\u5df2\u62e5\u6709" : "\u8d34\u7eb8"}</span>
        </div>
        <div class="sticker-preview">${s.svg}</div>
        <p class="shop-price">${owned ? "\u5df2\u89e3\u9501" : `${s.price} \u756a\u8304\u5e01`}</p>
        <button class="shop-action">${owned ? "\u5df2\u62e5\u6709" : "\u8d2d\u4e70"}</button>
      `;
      const btn = card.querySelector(".shop-action") as HTMLButtonElement;
      if (owned) btn.disabled = true;
      btn.addEventListener("click", () => this.deps.onBuySticker(s.id));
      wrap.appendChild(card);
    }
  }

  private bindStickerBoard(): void {
    this.stickerPalette.addEventListener("click", (event) => {
      const target = event.target as HTMLElement;
      const btn = target.closest("[data-place-sticker-id]") as HTMLElement | null;
      const stickerId = btn?.getAttribute("data-place-sticker-id");
      if (!stickerId) return;
      this.deps.onPlaceSticker(stickerId);
    });

    this.stickerBoard.addEventListener("click", (event) => {
      const target = event.target as HTMLElement;
      const removeBtn = target.closest("[data-remove-placement-id]") as HTMLElement | null;
      const removeId = removeBtn?.getAttribute("data-remove-placement-id");
      if (!removeId) return;
      this.deps.onRemovePlacedSticker(removeId);
    });

    this.stickerBoard.addEventListener("pointerdown", (event) => {
      const target = event.target as HTMLElement;
      const dragTarget = target.closest("[data-drag-placement-id]") as HTMLElement | null;
      const placementId = dragTarget?.getAttribute("data-drag-placement-id");
      if (!placementId) return;
      this.drag = { placementId, pointerId: event.pointerId };
      dragTarget?.setPointerCapture?.(event.pointerId);
      event.preventDefault();
    });

    this.stickerBoard.addEventListener("pointermove", (event) => {
      if (!this.drag || this.drag.pointerId !== event.pointerId) return;
      const node = this.stickerBoard.querySelector(`[data-placement-id="${this.drag.placementId}"]`) as HTMLElement | null;
      if (!node) return;
      const rect = this.stickerBoard.getBoundingClientRect();
      const x = clamp((event.clientX - rect.left) / rect.width, 0.03, 0.97);
      const y = clamp((event.clientY - rect.top) / rect.height, 0.04, 0.96);
      node.style.left = `${x * 100}%`;
      node.style.top = `${y * 100}%`;
      node.setAttribute("data-px", String(x));
      node.setAttribute("data-py", String(y));
    });

    this.stickerBoard.addEventListener("pointerup", (event) => {
      if (!this.drag || this.drag.pointerId !== event.pointerId) return;
      const node = this.stickerBoard.querySelector(`[data-placement-id="${this.drag.placementId}"]`) as HTMLElement | null;
      const placementId = this.drag.placementId;
      this.drag = null;
      if (!node) return;
      const x = Number(node.getAttribute("data-px"));
      const y = Number(node.getAttribute("data-py"));
      if (!Number.isFinite(x) || !Number.isFinite(y)) return;
      this.deps.onMovePlacedSticker(placementId, x, y);
    });

    (this.root.querySelector("#rvClearBoard") as HTMLButtonElement).addEventListener("click", () =>
      this.deps.onClearPlacedStickers()
    );
  }

  private renderStickerLab(state: AppState): void {
    const unlocked = STICKERS.filter((item) => state.profile.ownedStickers.includes(item.id));
    if (!unlocked.length) {
      this.stickerPalette.innerHTML = `<p class="planner-empty">\u8bf7\u5148\u89e3\u9501\u8d34\u7eb8\u518d\u4f7f\u7528\u81ea\u7531\u7c98\u8d34\u3002</p>`;
    } else {
      this.stickerPalette.innerHTML = unlocked
        .map(
          (item) => `
            <button class="sub-btn sticker-palette-btn" data-place-sticker-id="${item.id}">
              <span class="sticker-mini">${item.svg}</span>
              <span>${item.name}</span>
            </button>
          `
        )
        .join("");
    }

    const placed = state.profile.placedStickers.filter((item) => state.profile.ownedStickers.includes(item.stickerId));
    this.stickerBoard.innerHTML = placed
      .map((item) => {
        const sticker = STICKERS.find((entry) => entry.id === item.stickerId);
        if (!sticker) return "";
        const x = clamp(item.x, 0.03, 0.97);
        const y = clamp(item.y, 0.04, 0.96);
        const scale = clamp(item.scale ?? 1, 0.7, 1.8);
        const rotation = Number.isFinite(item.rotation) ? item.rotation : 0;
        return `
          <div
            class="board-sticker"
            data-placement-id="${item.id}"
            data-px="${x}"
            data-py="${y}"
            style="left:${x * 100}%;top:${y * 100}%;transform:translate(-50%, -50%) scale(${scale}) rotate(${rotation}deg)"
          >
            <button class="board-sticker-remove" data-remove-placement-id="${item.id}">\u00d7</button>
            <div class="board-sticker-body" data-drag-placement-id="${item.id}">${sticker.svg}</div>
          </div>
        `;
      })
      .join("");
  }

  private renderAchievements(state: AppState): void {
    const p = state.profile;
    const unlocked = p.achievements.length;
    (this.root.querySelector("#rvAchProgress") as HTMLElement).textContent = `${unlocked}/${ACHIEVEMENTS.length} \u5df2\u89e3\u9501`;

    const wrap = this.root.querySelector("#rvAchievements") as HTMLElement;
    wrap.innerHTML = "";
    for (const a of ACHIEVEMENTS) {
      const done = p.achievements.includes(a.id);
      const node = document.createElement("article");
      node.className = `achievement achievement-rich ${done ? "done" : ""}`;
      node.innerHTML = `
        <h4>${a.name}</h4>
        <p>${a.desc}</p>
        <span class="status-pill">${done ? "\u5df2\u8fbe\u6210" : "\u672a\u8fbe\u6210"}</span>
      `;
      wrap.appendChild(node);
    }
  }

  render(state: AppState): void {
    this.renderHeaderStats(state);
    this.renderCollectionProgress(state);
    this.renderAccessories(state);
    this.renderBackgrounds(state);
    this.renderStickers(state);
    this.renderStickerLab(state);
    this.renderAchievements(state);
  }
}

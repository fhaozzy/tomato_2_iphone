import { SCENE_IDS } from "../audio/scenes";
import { type SceneId } from "../state/types";

interface SceneGuide {
  title: string;
  effect: string;
  bestFor: string;
}

const SCENE_GUIDE: Record<SceneId, SceneGuide> = {
  white: {
    title: "\u767d\u566a",
    effect: "\u5bbd\u9891\u63a9\u853d\uff0c\u80fd\u6321\u4f4f\u7a81\u53d1\u73af\u5883\u566a\u58f0\u3002",
    bestFor: "\u5634\u6742\u623f\u95f4\uff0c\u5496\u5561\u9986\uff0c\u5f00\u653e\u5de5\u4f4d\u3002"
  },
  pink: {
    title: "\u7c89\u566a",
    effect: "\u9ad8\u9891\u66f4\u67d4\u548c\uff0c\u957f\u65f6\u95f4\u542c\u66f4\u4e0d\u7d2f\u3002",
    bestFor: "\u9605\u8bfb\uff0c\u5199\u4f5c\uff0c\u957f\u65f6\u95f4\u4e13\u6ce8\u3002"
  },
  brown: {
    title: "\u68d5\u566a",
    effect: "\u4f4e\u9891\u66f4\u539a\uff0c\u6c1b\u56f4\u66f4\u6c89\u7a33\u3002",
    bestFor: "\u9700\u8981\u5b89\u5b9a\u60c5\u7eea\uff0c\u964d\u4f4e\u523a\u6fc0\u65f6\u3002"
  },
  fan: {
    title: "\u98ce\u6247",
    effect: "\u4f4e\u901a\u98ce\u58f0\uff0c\u7a33\u5b9a\u4e2d\u6027\u3002",
    bestFor: "\u8f7b\u63a9\u853d\u4f46\u4e0d\u60f3\u592a\u6709\u5b58\u5728\u611f\u3002"
  },
  hum: {
    title: "\u4f4e\u9891\u55e1\u9e23",
    effect: "\u7a7a\u8c03\u5f0f\u4f4e\u9891\u55e1\u9e23\u53e0\u52a0\u5fae\u5f31\u566a\u58f0\u3002",
    bestFor: "\u5c4f\u853d\u4f4e\u9891\u8f70\u9e23\uff0c\u7a33\u5b9a\u6ce8\u610f\u529b\u3002"
  },
  rain: {
    title: "\u5c0f\u96e8",
    effect: "\u7c89\u566a\u5e95\u52a0\u968f\u673a\u96e8\u6ef4\u70b9\u51fb\u3002",
    bestFor: "\u521b\u4f5c\u6d41\uff0c\u8f7b\u6c1b\u56f4\u4e13\u6ce8\u3002"
  }
};

interface SoundDrawerDeps {
  onClose: () => void;
  onToggleEnabled: (enabled: boolean) => void;
  onSelectScene: (scene: SceneId) => void;
  onMasterVolume: (value: number) => void;
  onSceneVolume: (value: number) => void;
}

export interface SoundDrawerModel {
  open: boolean;
  soundEnabled: boolean;
  selectedScene: SceneId;
  masterVolume: number;
  sceneVolume: number;
}

export class SoundDrawerView {
  readonly root: HTMLElement;

  private sceneWrap: HTMLElement;

  private guideTitle: HTMLElement;

  private guideEffect: HTMLElement;

  private guideBestFor: HTMLElement;

  private enabledSwitch: HTMLInputElement;

  private masterRange: HTMLInputElement;

  private sceneRange: HTMLInputElement;

  private deps: SoundDrawerDeps;

  constructor(deps: SoundDrawerDeps) {
    this.deps = deps;
    this.root = document.createElement("aside");
    this.root.className = "sound-drawer";
    this.root.innerHTML = `
      <button class="sound-backdrop" id="soundBackdrop" aria-label="close sound drawer"></button>
      <section class="sound-panel" role="dialog" aria-label="sound settings">
        <div class="sound-head">
          <h3>\u97f3\u666f</h3>
          <button id="closeSound" class="icon-btn">\u5173\u95ed</button>
        </div>

        <article class="sound-toggle-card">
          <div>
            <p class="sound-toggle-title">\u5f00\u542f\u97f3\u666f</p>
            <p class="sound-toggle-sub">\u9ed8\u8ba4\u5173\u95ed\u3002\u9700\u8981\u65f6\u518d\u5f00\uff0c\u907f\u514d\u6253\u6270\u4e13\u6ce8\u3002</p>
          </div>
          <label class="switch" aria-label="toggle soundscape">
            <input id="soundEnabled" type="checkbox" />
            <span class="switch-slider"></span>
          </label>
        </article>

        <div id="sceneWrap" class="scene-wrap"></div>

        <article class="scene-guide">
          <p id="sceneGuideTitle" class="scene-guide-title"></p>
          <p id="sceneGuideEffect" class="scene-guide-text"></p>
          <p id="sceneGuideBestFor" class="scene-guide-best"></p>
        </article>

        <label class="sound-label">
          \u603b\u97f3\u91cf
          <input id="masterRange" type="range" min="0" max="1" step="0.01" />
        </label>
        <label class="sound-label">
          \u97f3\u666f\u97f3\u91cf
          <input id="sceneRange" type="range" min="0" max="1" step="0.01" />
        </label>
      </section>
    `;
    this.sceneWrap = this.root.querySelector("#sceneWrap") as HTMLElement;
    this.guideTitle = this.root.querySelector("#sceneGuideTitle") as HTMLElement;
    this.guideEffect = this.root.querySelector("#sceneGuideEffect") as HTMLElement;
    this.guideBestFor = this.root.querySelector("#sceneGuideBestFor") as HTMLElement;
    this.enabledSwitch = this.root.querySelector("#soundEnabled") as HTMLInputElement;
    this.masterRange = this.root.querySelector("#masterRange") as HTMLInputElement;
    this.sceneRange = this.root.querySelector("#sceneRange") as HTMLInputElement;
    this.bind();
  }

  private bind(): void {
    (this.root.querySelector("#closeSound") as HTMLButtonElement).addEventListener("click", this.deps.onClose);
    (this.root.querySelector("#soundBackdrop") as HTMLButtonElement).addEventListener("click", this.deps.onClose);
    this.enabledSwitch.addEventListener("change", () => this.deps.onToggleEnabled(this.enabledSwitch.checked));
    this.masterRange.addEventListener("input", () => this.deps.onMasterVolume(Number(this.masterRange.value)));
    this.sceneRange.addEventListener("input", () => this.deps.onSceneVolume(Number(this.sceneRange.value)));
  }

  private renderGuide(scene: SceneId): void {
    const guide = SCENE_GUIDE[scene];
    this.guideTitle.textContent = guide.title;
    this.guideEffect.textContent = `\u529f\u6548\uff1a${guide.effect}`;
    this.guideBestFor.textContent = `\u9002\u5408\uff1a${guide.bestFor}`;
  }

  render(model: SoundDrawerModel): void {
    this.root.classList.toggle("open", model.open);
    this.enabledSwitch.checked = model.soundEnabled;
    this.masterRange.value = String(model.masterVolume);
    this.sceneRange.value = String(model.sceneVolume);
    this.renderGuide(model.selectedScene);

    this.sceneWrap.innerHTML = "";
    for (const id of SCENE_IDS) {
      const btn = document.createElement("button");
      btn.className = `scene-btn${id === model.selectedScene ? " active" : ""}`;
      btn.type = "button";
      btn.textContent = SCENE_GUIDE[id].title;
      btn.addEventListener("click", () => this.deps.onSelectScene(id));
      this.sceneWrap.appendChild(btn);
    }

    this.root.classList.toggle("sound-off", !model.soundEnabled);
  }
}

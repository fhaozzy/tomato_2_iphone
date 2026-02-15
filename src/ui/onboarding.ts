import { copyText } from "./components";

interface OnboardingDeps {
  onBack: () => void;
}

const GUIDE_TEXT = `TomatoDango 锁定说明

1) 添加到主屏幕
- Safari 打开应用，点“分享” -> 选择“添加到主屏幕”

2) 开启引导式访问
- 设置 -> 辅助功能 -> 引导式访问 -> 打开
- 设置密码或 Face ID

3) 开始与退出
- 进入 TomatoDango 后，侧边键三击开启引导式访问
- 结束时侧边键三击并输入密码退出

会话中可按需禁用：侧边键/音量键/键盘/部分触控区域
紧急情况下必须退出引导式访问。`;

export class OnboardingView {
  readonly root: HTMLElement;

  private deps: OnboardingDeps;

  constructor(deps: OnboardingDeps) {
    this.deps = deps;
    this.root = document.createElement("section");
    this.root.className = "page page-onboarding hidden";
    this.root.innerHTML = `
      <header class="topbar">
        <button id="onbBack" class="icon-btn">返回</button>
        <h2>锁定引导</h2>
        <button id="copyGuide" class="icon-btn">复制</button>
      </header>
      <article class="guide-card">
        <ol>
          <li>添加到主屏幕</li>
          <li>开启引导式访问</li>
          <li>开始第一颗番茄</li>
        </ol>
        <pre id="guideText"></pre>
      </article>
    `;
    (this.root.querySelector("#onbBack") as HTMLButtonElement).addEventListener("click", this.deps.onBack);
    (this.root.querySelector("#guideText") as HTMLElement).textContent = GUIDE_TEXT;
    (this.root.querySelector("#copyGuide") as HTMLButtonElement).addEventListener("click", async () => {
      const ok = await copyText(GUIDE_TEXT);
      (this.root.querySelector("#copyGuide") as HTMLButtonElement).textContent = ok ? "已复制" : "复制失败";
      window.setTimeout(() => {
        (this.root.querySelector("#copyGuide") as HTMLButtonElement).textContent = "复制";
      }, 1500);
    });
  }
}

export function onboardingCopyText(): string {
  return GUIDE_TEXT;
}

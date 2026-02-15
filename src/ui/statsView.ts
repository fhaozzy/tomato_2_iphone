import { monthGrid, toDayKey } from "../utils/date";
import { type AppState, type SceneId } from "../state/types";

interface StatsDeps {
  onBack: () => void;
}

interface DayData {
  key: string;
  label: string;
  minutes: number;
}

const SCENE_LABELS: Record<SceneId, string> = {
  white: "\u767d\u566a",
  pink: "\u7c89\u566a",
  brown: "\u68d5\u566a",
  fan: "\u98ce\u6247",
  hum: "\u4f4e\u9891\u55e1\u9e23",
  rain: "\u5c0f\u96e8"
};

export class StatsView {
  readonly root: HTMLElement;

  private deps: StatsDeps;

  constructor(deps: StatsDeps) {
    this.deps = deps;
    this.root = document.createElement("section");
    this.root.className = "page page-stats hidden";
    this.root.innerHTML = `
      <header class="topbar topbar-solid">
        <button id="statsBack" class="icon-btn">\u8fd4\u56de</button>
        <h2>\u6570\u636e\u9762\u677f</h2>
        <span class="spark-dot">*</span>
      </header>

      <section class="stats-hero">
        <div id="statsNums" class="stats-kpi-grid"></div>
        <div id="levelViz" class="level-viz"></div>
      </section>

      <section class="viz-card">
        <div class="viz-head">
          <h3>\u8fd1 7 \u5929\u4e13\u6ce8\u8d8b\u52bf</h3>
          <p id="weeklyTotal"></p>
        </div>
        <svg id="weeklyChart" class="weekly-chart" viewBox="0 0 340 170" aria-label="weekly focus chart"></svg>
      </section>

      <section class="viz-card">
        <div class="viz-head">
          <h3>\u97f3\u666f\u4f7f\u7528\u5206\u5e03</h3>
          <p>\u6309\u7d2f\u8ba1\u64ad\u653e\u5206\u949f\u7edf\u8ba1</p>
        </div>
        <div id="sceneBars" class="scene-bars"></div>
      </section>

      <section class="viz-card">
        <div class="viz-head">
          <h3>\u6708\u5ea6\u70ed\u529b\u6253\u5361</h3>
          <p>\u989c\u8272\u8d8a\u6df1\uff0c\u5b8c\u6210\u6b21\u6570\u8d8a\u591a</p>
        </div>
        <div class="heat-legend">
          <span>\u4f4e</span>
          <i class="heat-lv0"></i>
          <i class="heat-lv1"></i>
          <i class="heat-lv2"></i>
          <i class="heat-lv3"></i>
          <i class="heat-lv4"></i>
          <span>\u9ad8</span>
        </div>
        <div id="calendar" class="calendar-grid calendar-heatmap"></div>
      </section>
    `;

    (this.root.querySelector("#statsBack") as HTMLButtonElement).addEventListener("click", this.deps.onBack);
  }

  private getLast7Days(state: AppState): DayData[] {
    const out: DayData[] = [];
    const now = new Date();
    for (let i = 6; i >= 0; i -= 1) {
      const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
      const key = toDayKey(d);
      const label = `${d.getMonth() + 1}/${d.getDate()}`;
      const minutes = state.history.daily[key]?.workMinutes ?? 0;
      out.push({ key, label, minutes });
    }
    return out;
  }

  private renderTopStats(state: AppState): void {
    const weekMinutes = this.getLast7Days(state).reduce((acc, d) => acc + d.minutes, 0);
    const totalSessions = state.profile.totalWorkSessions;
    const totalMins = state.profile.totalWorkMinutes;
    const streak = state.profile.streakDays;
    const avg = totalSessions > 0 ? Math.round(totalMins / totalSessions) : 0;

    (this.root.querySelector("#statsNums") as HTMLElement).innerHTML = `
      <article class="kpi-card">
        <p class="kpi-label">\u4e13\u6ce8\u6b21\u6570</p>
        <p class="kpi-value">${totalSessions}</p>
      </article>
      <article class="kpi-card">
        <p class="kpi-label">\u7d2f\u8ba1\u5206\u949f</p>
        <p class="kpi-value">${totalMins}</p>
      </article>
      <article class="kpi-card">
        <p class="kpi-label">\u8fde\u7eed\u5929\u6570</p>
        <p class="kpi-value">${streak}\u5929</p>
      </article>
      <article class="kpi-card">
        <p class="kpi-label">\u573a\u5747\u65f6\u957f</p>
        <p class="kpi-value">${avg}\u5206</p>
      </article>
      <article class="kpi-card kpi-card-wide">
        <p class="kpi-label">\u672c\u5468\u51b2\u523a</p>
        <p class="kpi-value">${weekMinutes}\u5206</p>
      </article>
    `;

    const currentBase = Math.max(0, (state.profile.level - 1) * 1000);
    const progress = Math.max(0, Math.min(1, (state.profile.xp - currentBase) / 1000));
    const c = 2 * Math.PI * 48;
    const dash = c * (1 - progress);

    (this.root.querySelector("#levelViz") as HTMLElement).innerHTML = `
      <div class="level-ring-wrap">
        <svg viewBox="0 0 120 120" width="120" height="120" aria-label="level progress">
          <defs>
            <linearGradient id="ringGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stop-color="#56D4FF"></stop>
              <stop offset="50%" stop-color="#5F6CFF"></stop>
              <stop offset="100%" stop-color="#B77BFF"></stop>
            </linearGradient>
          </defs>
          <circle cx="60" cy="60" r="48" class="ring-bg"></circle>
          <circle cx="60" cy="60" r="48" class="ring-fg" style="stroke-dasharray:${c};stroke-dashoffset:${dash};"></circle>
        </svg>
        <div class="ring-text">
          <span>Lv.${state.profile.level}</span>
          <small>${Math.round(progress * 100)}%</small>
        </div>
      </div>
    `;
  }

  private renderWeeklyChart(state: AppState): void {
    const days = this.getLast7Days(state);
    const total = days.reduce((acc, d) => acc + d.minutes, 0);
    (this.root.querySelector("#weeklyTotal") as HTMLElement).textContent = `\u672c\u5468\u7d2f\u8ba1 ${total} \u5206\u949f`;

    const svg = this.root.querySelector("#weeklyChart") as SVGElement;
    const maxVal = Math.max(1, ...days.map((d) => d.minutes));
    const baseY = 136;
    const chartH = 94;
    const barW = 24;
    const gap = 18;
    const startX = 26;
    const points = days.map((d, i) => {
      const x = startX + i * (barW + gap) + barW / 2;
      const h = Math.max(4, Math.round((d.minutes / maxVal) * chartH));
      const y = baseY - h;
      return { x, y, minutes: d.minutes, label: d.label, h };
    });

    const linePath = points.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x} ${p.y}`).join(" ");
    const areaPath = `M ${points[0].x} ${baseY} ${points.map((p) => `L ${p.x} ${p.y}`).join(" ")} L ${
      points[points.length - 1].x
    } ${baseY} Z`;

    const gridLines = [0, 0.25, 0.5, 0.75, 1]
      .map((ratio) => {
        const y = Math.round(baseY - chartH * ratio);
        return `<line x1="16" y1="${y}" x2="324" y2="${y}" class="week-grid"></line>`;
      })
      .join("");

    const bars = points
      .map((p, i) => {
        const x = startX + i * (barW + gap);
        const y = p.y;
        const glowH = p.h + 8;
        return `
          <g>
            <rect
              x="${x - 2}"
              y="${y - 4}"
              width="${barW + 4}"
              height="${glowH}"
              rx="12"
              class="bar-glow bar-rise"
              style="transform-origin:${x + barW / 2}px ${baseY}px;animation-delay:${i * 70}ms;"
            ></rect>
            <rect
              x="${x}"
              y="${y}"
              width="${barW}"
              height="${p.h}"
              rx="10"
              class="bar-fill bar-rise"
              style="transform-origin:${x + barW / 2}px ${baseY}px;animation-delay:${i * 70}ms;"
            ></rect>
            <text x="${x + barW / 2}" y="${baseY + 18}" text-anchor="middle" class="week-label">${p.label}</text>
            <text x="${x + barW / 2}" y="${y - 8}" text-anchor="middle" class="week-value">${p.minutes}</text>
          </g>
        `;
      })
      .join("");

    const dots = points
      .map(
        (p, i) =>
          `<circle cx="${p.x}" cy="${p.y}" r="4.5" class="trend-dot trend-fade" style="animation-delay:${160 + i * 70}ms;"></circle>`
      )
      .join("");

    svg.innerHTML = `
      <defs>
        <linearGradient id="chartBgGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#F3FAFF"></stop>
          <stop offset="100%" stop-color="#EEF0FF"></stop>
        </linearGradient>
        <linearGradient id="barGrad" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stop-color="#40D3FF"></stop>
          <stop offset="100%" stop-color="#5B6BFF"></stop>
        </linearGradient>
        <linearGradient id="lineGrad" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stop-color="#2FCFFF"></stop>
          <stop offset="100%" stop-color="#8C63FF"></stop>
        </linearGradient>
        <linearGradient id="areaGrad" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stop-color="#8BE9FF" stop-opacity="0.45"></stop>
          <stop offset="100%" stop-color="#8D98FF" stop-opacity="0.02"></stop>
        </linearGradient>
      </defs>
      <rect x="0" y="0" width="340" height="170" rx="18" fill="url(#chartBgGrad)"></rect>
      ${gridLines}
      <path d="${areaPath}" fill="url(#areaGrad)" class="trend-fade"></path>
      <path d="${linePath}" class="trend-line trend-fade"></path>
      ${bars}
      ${dots}
      <line x1="16" y1="${baseY}" x2="324" y2="${baseY}" stroke="#BFCBFB" stroke-width="1.2"></line>
    `;
  }

  private renderSceneBars(state: AppState): void {
    const entries = Object.entries(state.history.sceneMinutes) as Array<[SceneId, number]>;
    const total = Math.max(1, entries.reduce((acc, [, mins]) => acc + mins, 0));
    const wrap = this.root.querySelector("#sceneBars") as HTMLElement;
    wrap.innerHTML = "";

    entries
      .sort((a, b) => b[1] - a[1])
      .forEach(([scene, mins], idx) => {
        const pct = Math.round((mins / total) * 100);
        const row = document.createElement("div");
        row.className = `scene-row ${idx === 0 ? "is-top" : ""}`;
        row.innerHTML = `
          <div class="scene-top">
            <span>${SCENE_LABELS[scene]}</span>
            <span>${mins}\u5206\u949f | ${pct}%</span>
          </div>
          <div class="scene-track"><span class="scene-fill" style="--pct:${pct}%"></span></div>
        `;
        wrap.appendChild(row);
      });
  }

  private renderHeatmap(state: AppState): void {
    const now = new Date();
    const cells = monthGrid(now.getFullYear(), now.getMonth());
    const wrap = this.root.querySelector("#calendar") as HTMLElement;
    wrap.innerHTML = "";

    const counts = cells
      .map((c) => (c.key ? state.history.daily[c.key]?.workCount ?? 0 : 0))
      .filter((x) => x > 0);
    const maxCount = Math.max(1, ...counts);

    for (const c of cells) {
      const item = document.createElement("div");
      item.className = "day";
      if (c.day) {
        const count = c.key ? state.history.daily[c.key]?.workCount ?? 0 : 0;
        const lv = count === 0 ? 0 : Math.max(1, Math.min(4, Math.ceil((count / maxCount) * 4)));
        item.classList.add(`heat-${lv}`);
        item.textContent = String(c.day);
        item.title = `${c.key}: ${count}\u6b21\u4e13\u6ce8`;
      } else {
        item.classList.add("blank");
      }
      wrap.appendChild(item);
    }
  }

  render(state: AppState): void {
    this.renderTopStats(state);
    this.renderWeeklyChart(state);
    this.renderSceneBars(state);
    this.renderHeatmap(state);
  }
}

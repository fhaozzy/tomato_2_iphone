export interface StickerItem {
  id: string;
  name: string;
  price: number;
  svg: string;
}

const base = (content: string): string =>
  `<svg viewBox="0 0 96 96" width="88" height="88" aria-label="sticker">${content}</svg>`;

export const STICKERS: StickerItem[] = [
  {
    id: "spark-star",
    name: "闪亮星星",
    price: 5,
    svg: base(
      `<polygon points="48,12 57,36 82,36 61,50 68,74 48,60 28,74 35,50 14,36 39,36" fill="#FFD76A" stroke="#2B2B2B" stroke-width="4"/>`
    )
  },
  {
    id: "mini-tomato",
    name: "迷你番茄",
    price: 6,
    svg: base(
      `<circle cx="48" cy="52" r="24" fill="#FF5A5F" stroke="#2B2B2B" stroke-width="4"/><path d="M48 28 Q41 22 36 28 Q44 30 48 36 Q52 30 60 28 Q55 22 48 28Z" fill="#3CCB7F"/>`
    )
  },
  {
    id: "leaf-coin",
    name: "叶子币",
    price: 6,
    svg: base(
      `<circle cx="48" cy="48" r="26" fill="#FFE5A8" stroke="#2B2B2B" stroke-width="4"/><path d="M38 56 Q48 34 60 56 Q49 64 38 56Z" fill="#3CCB7F"/>`
    )
  },
  {
    id: "tiny-fire",
    name: "小火焰",
    price: 8,
    svg: base(
      `<path d="M50 20 C58 30,68 38,64 54 C61 68,50 76,38 70 C24 62,25 44,36 34 C40 40,43 46,44 52 C48 44,51 34,50 20Z" fill="#FF9A3D" stroke="#2B2B2B" stroke-width="4"/>`
    )
  },
  {
    id: "moon-dot",
    name: "月亮点点",
    price: 7,
    svg: base(
      `<path d="M59 22 C45 23,34 35,34 49 C34 63,45 75,60 76 C52 70,47 60,47 50 C47 39,52 29,59 22Z" fill="#D9D8FF" stroke="#2B2B2B" stroke-width="4"/>`
    )
  },
  {
    id: "sunny",
    name: "小太阳",
    price: 7,
    svg: base(
      `<circle cx="48" cy="48" r="15" fill="#FFD76A" stroke="#2B2B2B" stroke-width="4"/><path d="M48 18 V28 M48 68 V78 M18 48 H28 M68 48 H78 M27 27 L34 34 M62 62 L69 69 M27 69 L34 62 M62 34 L69 27" stroke="#2B2B2B" stroke-width="4" stroke-linecap="round"/>`
    )
  },
  {
    id: "check-ok",
    name: "完成勾勾",
    price: 4,
    svg: base(
      `<circle cx="48" cy="48" r="24" fill="#C9F7D8" stroke="#2B2B2B" stroke-width="4"/><path d="M35 49 L45 59 L62 39" stroke="#2B2B2B" stroke-width="6" fill="none" stroke-linecap="round"/>`
    )
  },
  {
    id: "music-wave",
    name: "音浪",
    price: 6,
    svg: base(
      `<path d="M22 56 C30 40,38 72,46 56 C54 40,62 72,70 56" stroke="#5B92E6" stroke-width="6" fill="none" stroke-linecap="round"/><circle cx="24" cy="28" r="4" fill="#5B92E6"/><circle cx="72" cy="28" r="4" fill="#5B92E6"/>`
    )
  },
  {
    id: "heart-smile",
    name: "爱心笑脸",
    price: 8,
    svg: base(
      `<path d="M48 68 C39 60,24 52,24 38 C24 30,30 24,38 24 C43 24,46 26,48 30 C50 26,53 24,58 24 C66 24,72 30,72 38 C72 52,57 60,48 68Z" fill="#FF8AA6" stroke="#2B2B2B" stroke-width="4"/>`
    )
  },
  {
    id: "rain-drop",
    name: "雨滴",
    price: 5,
    svg: base(
      `<path d="M48 18 C60 34,66 44,66 54 C66 64,58 72,48 72 C38 72,30 64,30 54 C30 44,36 34,48 18Z" fill="#8FC6FF" stroke="#2B2B2B" stroke-width="4"/>`
    )
  },
  {
    id: "focus-eye",
    name: "专注之眼",
    price: 6,
    svg: base(
      `<ellipse cx="48" cy="48" rx="28" ry="18" fill="#FFFFFF" stroke="#2B2B2B" stroke-width="4"/><circle cx="48" cy="48" r="8" fill="#2B2B2B"/><circle cx="52" cy="44" r="3" fill="#FFFFFF"/>`
    )
  },
  {
    id: "calendar-stamp",
    name: "打卡章",
    price: 7,
    svg: base(
      `<rect x="24" y="24" width="48" height="48" rx="8" fill="#FFF0CE" stroke="#2B2B2B" stroke-width="4"/><path d="M34 46 L44 56 L62 38" stroke="#2B2B2B" stroke-width="6" fill="none" stroke-linecap="round"/>`
    )
  }
];

export const STICKER_BY_ID = Object.fromEntries(STICKERS.map((x) => [x.id, x]));

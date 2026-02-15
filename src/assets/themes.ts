export interface ThemeDef {
  id: string;
  name: string;
  top: string;
  bottom: string;
  accent: string;
}

export const BACKGROUNDS: ThemeDef[] = [
  { id: "strawberry-dawn", name: "草莓晨曦", top: "#FFECEC", bottom: "#FFF7F7", accent: "#FF5A5F" },
  { id: "mint-air", name: "薄荷清风", top: "#E7FFF4", bottom: "#F6FFFB", accent: "#3CCB7F" },
  { id: "sunny-cream", name: "奶油日光", top: "#FFF7DD", bottom: "#FFFCEF", accent: "#FFB546" },
  { id: "sky-float", name: "晴空漂浮", top: "#EAF4FF", bottom: "#F7FBFF", accent: "#6EA8FF" },
  { id: "peach-soda", name: "蜜桃汽水", top: "#FFEDE1", bottom: "#FFF8F2", accent: "#FF8A6B" },
  { id: "leaf-rain", name: "叶雨午后", top: "#EDF9EF", bottom: "#F9FFFA", accent: "#59B975" },
  { id: "night-milk", name: "夜间牛奶", top: "#F0F0FF", bottom: "#FAFAFF", accent: "#8E8EE6" },
  { id: "cloud-bloom", name: "云朵花园", top: "#FCEBFF", bottom: "#FFF6FF", accent: "#E17AEF" }
];

export const BACKGROUND_BY_ID = Object.fromEntries(BACKGROUNDS.map((x) => [x.id, x]));

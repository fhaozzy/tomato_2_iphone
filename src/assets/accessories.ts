export interface AccessoryItem {
  id: string;
  name: string;
  price: number;
  svg: string;
}

export const ACCESSORIES: AccessoryItem[] = [
  {
    id: "bow",
    name: "蝴蝶结",
    price: 8,
    svg: `<g data-acc="bow"><path d="M92 54 C80 42,62 48,66 64 C68 72,76 74,90 68 Z" fill="#FF77A8"/><path d="M108 54 C120 42,138 48,134 64 C132 72,124 74,110 68 Z" fill="#FF77A8"/><circle cx="100" cy="61" r="6" fill="#F0487A"/></g>`
  },
  {
    id: "strawberryHat",
    name: "草莓帽",
    price: 12,
    svg: `<g data-acc="strawberryHat"><path d="M70 52 Q100 30 130 52 Q130 68 100 74 Q70 68 70 52Z" fill="#FF4A52"/><circle cx="85" cy="54" r="2" fill="#FFD76A"/><circle cx="100" cy="50" r="2" fill="#FFD76A"/><circle cx="115" cy="54" r="2" fill="#FFD76A"/></g>`
  },
  {
    id: "roundGlasses",
    name: "圆眼镜",
    price: 10,
    svg: `<g data-acc="roundGlasses"><circle cx="75" cy="110" r="14" fill="none" stroke="#2B2B2B" stroke-width="5"/><circle cx="125" cy="110" r="14" fill="none" stroke="#2B2B2B" stroke-width="5"/><path d="M89 110 L111 110" stroke="#2B2B2B" stroke-width="5" stroke-linecap="round"/></g>`
  },
  {
    id: "starPin",
    name: "星星发卡",
    price: 9,
    svg: `<g data-acc="starPin"><polygon points="142,74 146,84 156,84 148,90 151,100 142,94 133,100 136,90 128,84 138,84" fill="#FFD76A"/></g>`
  },
  {
    id: "leafCrown",
    name: "叶子王冠",
    price: 13,
    svg: `<g data-acc="leafCrown"><path d="M62 62 Q80 40 100 56 Q120 40 138 62" stroke="#2FAE6C" stroke-width="6" fill="none" stroke-linecap="round"/><circle cx="100" cy="53" r="4" fill="#3CCB7F"/></g>`
  },
  {
    id: "sleepCap",
    name: "睡帽",
    price: 11,
    svg: `<g data-acc="sleepCap"><path d="M80 45 Q118 35 140 62 Q122 68 105 92 Q90 74 72 66 Q75 55 80 45Z" fill="#5B7CFF"/><circle cx="139" cy="62" r="6" fill="#FFF"/></g>`
  },
  {
    id: "blushMore",
    name: "加强腮红",
    price: 6,
    svg: `<g data-acc="blushMore"><ellipse cx="60" cy="129" rx="10" ry="7" fill="#FF8F9A" opacity="0.8"/><ellipse cx="140" cy="129" rx="10" ry="7" fill="#FF8F9A" opacity="0.8"/></g>`
  },
  {
    id: "tinyMustache",
    name: "小胡子",
    price: 8,
    svg: `<g data-acc="tinyMustache"><path d="M86 136 C90 132,94 132,98 136 C94 138,90 138,86 136Z" fill="#3A2E2A"/><path d="M102 136 C106 132,110 132,114 136 C110 138,106 138,102 136Z" fill="#3A2E2A"/></g>`
  },
  {
    id: "musicNote",
    name: "音符贴",
    price: 7,
    svg: `<g data-acc="musicNote"><path d="M150 96 V76 L162 73 V92" stroke="#2B2B2B" stroke-width="4" fill="none"/><circle cx="149" cy="99" r="4" fill="#2B2B2B"/><circle cx="161" cy="95" r="4" fill="#2B2B2B"/></g>`
  },
  {
    id: "heartBand",
    name: "爱心头箍",
    price: 12,
    svg: `<g data-acc="heartBand"><path d="M66 72 Q100 32 134 72" stroke="#FF5B8A" stroke-width="6" fill="none"/><path d="M100 56 C95 48,82 50,82 61 C82 69,91 73,100 80 C109 73,118 69,118 61 C118 50,105 48,100 56Z" fill="#FF5B8A"/></g>`
  },
  {
    id: "catEars",
    name: "猫耳",
    price: 14,
    svg: `<g data-acc="catEars"><path d="M74 54 L88 30 L96 58 Z" fill="#463B38"/><path d="M126 54 L112 30 L104 58 Z" fill="#463B38"/><path d="M79 52 L88 36 L92 54 Z" fill="#FFB3C6"/><path d="M121 52 L112 36 L108 54 Z" fill="#FFB3C6"/></g>`
  },
  {
    id: "rainHood",
    name: "小雨帽",
    price: 15,
    svg: `<g data-acc="rainHood"><path d="M64 66 Q100 30 136 66 L130 84 Q100 68 70 84 Z" fill="#88B8FF"/><path d="M78 73 Q100 58 122 73" stroke="#5B92E6" stroke-width="4" fill="none"/></g>`
  }
];

export const ACCESSORY_BY_ID = Object.fromEntries(ACCESSORIES.map((x) => [x.id, x]));

export const DANGO_BASE_SVG = `
<svg id="dango" viewBox="0 0 200 200" width="240" height="240" aria-label="tomato dango">
  <defs>
    <radialGradient id="gBody" cx="35%" cy="30%" r="70%">
      <stop offset="0%" stop-color="#FF7A7F"/>
      <stop offset="60%" stop-color="#FF5A5F"/>
      <stop offset="100%" stop-color="#F2484E"/>
    </radialGradient>
    <filter id="shadow" x="-20%" y="-20%" width="140%" height="140%">
      <feDropShadow dx="0" dy="6" stdDeviation="6" flood-color="#000" flood-opacity="0.12"/>
    </filter>
  </defs>

  <g filter="url(#shadow)">
    <circle id="body" cx="100" cy="110" r="70" fill="url(#gBody)"/>
    <ellipse id="shine" cx="75" cy="85" rx="26" ry="18" fill="#fff" opacity="0.26"/>
  </g>

  <g id="leaf" transform="translate(100 45)">
    <path d="M0 0 C -18 -6, -28 -22, -18 -34 C -6 -48, 10 -36, 0 -18 C 10 -36, 30 -46, 34 -26 C 38 -6, 16 -2, 0 0Z"
          fill="#3CCB7F"/>
    <path d="M0 -6 C -2 -20, -2 -32, 0 -44" stroke="#2FAE6C" stroke-width="4" stroke-linecap="round" fill="none"/>
  </g>

  <g id="face">
    <g id="face-eyes">
      <circle cx="75" cy="110" r="6" fill="#2B2B2B"/>
      <circle cx="125" cy="110" r="6" fill="#2B2B2B"/>
    </g>
    <path id="face-mouth" d="M85 132 C 95 142, 105 142, 115 132" stroke="#2B2B2B" stroke-width="6" stroke-linecap="round" fill="none"/>
    <circle cx="62" cy="128" r="7" fill="#FFB3B6" opacity="0.65"/>
    <circle cx="138" cy="128" r="7" fill="#FFB3B6" opacity="0.65"/>
  </g>

  <g id="acc"></g>
  <g id="acc-fx"></g>
  <g id="fx"></g>
</svg>
`;

export const NORMAL_EYES = `
<circle cx="75" cy="110" r="6" fill="#2B2B2B"></circle>
<circle cx="125" cy="110" r="6" fill="#2B2B2B"></circle>
`;

export const WORKING_EYES = `
<path d="M68 110 C72 114,78 114,82 110" stroke="#2B2B2B" stroke-width="4" stroke-linecap="round" fill="none"></path>
<path d="M118 110 C122 114,128 114,132 110" stroke="#2B2B2B" stroke-width="4" stroke-linecap="round" fill="none"></path>
`;

export const SUCCESS_FX = `
<g transform="translate(100 60)">
  <polygon points="0,-18 5,-5 18,-5 8,3 12,16 0,8 -12,16 -8,3 -18,-5 -5,-5" fill="#FFD76A"/>
  <polygon points="-38,-4 -34,4 -26,4 -33,9 -30,16 -38,11 -46,16 -43,9 -50,4 -42,4" fill="#FFD76A"/>
  <polygon points="38,-4 42,4 50,4 43,9 46,16 38,11 30,16 33,9 26,4 34,4" fill="#FFD76A"/>
</g>
`;

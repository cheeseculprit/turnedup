import { ART } from './Art.jsx';

// Four students around campus, drawn in the same flat style as the item drawings:
// light from the top left, shade on the right. Each person is drawn around their own face.
const INK = '#201a33';
const Thing = ({ name, at, size, turn = 0 }) => (
  <g transform={`translate(${at}) rotate(${turn}) scale(${size / 120}) translate(-60 -60)`}>{ART[name]}</g>
);
const Body = ({ color, shade }) => <>
  <path d="M-98 134C-98 84-72 62-24 50h48c48 12 74 34 74 84z" fill={color} />
  <path d="M34 53c40 11 64 34 64 81H56c8-32 2-60-22-81z" fill={shade} />
</>;
const Neck = ({ skin, shade }) => <><path d="M-15 18h30v32a15 13 0 0 1-30 0z" fill={skin} /><path d="M-15 30c10 10 22 8 30-2v16c-12 4-22 0-30-14z" fill={shade} /></>;
const Face = ({ skin, shade }) => <>
  <path d="M-32-20a32 32 0 0 1 64 0v16a32 36 0 0 1-64 0z" fill={skin} />
  <path d="M20-45a32 32 0 0 1 12 25v16A32 36 0 0 1 2 32c20-10 28-44 18-77z" fill={shade} />
</>;
const Eyes = ({ left = true }) => <>
  {left && <ellipse cx="-13" cy="-8" rx="3.2" ry="4.2" fill={INK} />}<ellipse cx="13" cy="-8" rx="3.2" ry="4.2" fill={INK} />
</>;
const line = { fill: 'none', strokeLinecap: 'round', strokeLinejoin: 'round' };

export const Scene = () => (
  <svg className="scene" viewBox="-14 0 690 512" aria-hidden="true">
    <defs>
      <clipPath id="scene-top"><path d="M50 36h560v220H50z" /></clipPath>
      <clipPath id="scene-frame"><rect x="50" y="36" width="560" height="440" rx="26" /></clipPath>
    </defs>
    <rect className="scene-extra" x="60" y="48" width="560" height="440" rx="26" fill="#f0b400" />
    <g clipPath="url(#scene-frame)">
      <g className="scene-extra">
      <path d="M50 36h280v220H50z" fill="#d3e1ff" /><path d="M330 36h280v220H330z" fill="#fff3cd" />
      <path d="M50 256h280v220H50z" fill="#ff8f6b" /><path d="M330 256h280v220H330z" fill="#2456e6" />

      {/* library shelf, plant, window and noticeboard */}
      <path d="M50 104h86v7H50zM50 176h70v7H50z" fill="#9db6ff" />
      <path d="M62 66h12v38H62zM92 72h11v32H92zM60 138h11v38H60z" fill="#2456e6" /><path d="M76 60h13v44H76zM74 144h14v32H74z" fill="#fff" /><path d="M106 68h12v36h-12zM91 136h11v40H91z" fill="#e8452f" />
      <path d="M574 256c-4-40 2-66 24-92 6 34 0 64-14 92z" fill="#157570" /><path d="M572 256c-4-26-16-42-34-52-2 24 8 42 24 52z" fill="#23a6a0" />
      <path d="M244 280h66v84h-66z" fill="#ffb59c" /><path d="M277 280v84M244 322h66" stroke="#ff8f6b" strokeWidth="6" />
      <circle cx="378" cy="312" r="25" fill="#5f84f2" /><path d="M378 297v15l11 7" {...line} stroke="#fff" strokeWidth="5" />
      </g>

      <g clipPath="url(#scene-top)">
      {/* looking for something */}
      <g transform="translate(196 134)">
        <circle cx="4" cy="-66" r="21" fill={INK} /><path d="M-41 4c-6-40 8-62 41-62s47 22 41 62c-4 12-78 12-82 0z" fill={INK} />
        <Body color="#e8452f" shade="#b22d1e" /><Neck skin="#d9925f" shade="#b5703f" />
        <path d="M-24 50c4 22 44 22 48 0l9 3c-6 34-60 34-66 0z" fill="#fff" />
        <Face skin="#d9925f" shade="#c37d4b" /><path d="M-34-14c6-24 30-22 42-34 4 14 16 22 27 30 0-24-12-36-35-36s-37 12-34 40z" fill={INK} />
        <Eyes /><path d="M-19-19c4-3 8-3 11-1" {...line} stroke={INK} strokeWidth="3" /><path d="M-7 15c4-3 9-3 13 0" {...line} stroke="#7d4420" strokeWidth="3.5" />
        <path d="M84 146 58 68" {...line} stroke="#b22d1e" strokeWidth="36" /><path d="M57 65 47 44" {...line} stroke="#c37d4b" strokeWidth="18" />
        <path d="M48 46 28 12" {...line} stroke={INK} strokeWidth="9" />
        <circle cx="14" cy="-9" r="23" fill="#eaf4ff" stroke={INK} strokeWidth="7" /><ellipse cx="14" cy="-8" rx="7.500" ry="9.500" fill={INK} /><circle cx="11" cy="-12" r="2.600" fill="#fff" />
        <circle cx="47" cy="42" r="12" fill="#d9925f" /><path d="M38 38c6-2 12 0 15 4M39 45c5-1 9 0 12 3" {...line} stroke="#b5703f" strokeWidth="2.500" />
      </g>

      {/* headphones found */}
      <g transform="translate(462 134)">
        <Body color="#23a6a0" shade="#157570" /><Neck skin="#f2bd97" shade="#d99a70" />
        <path d="M-24 50-6 78-34 92zM24 50 6 78l28 14z" fill="#157570" />
        <Face skin="#f2bd97" shade="#e3a57b" />
        <path d="M-33-12c-1 34 6 52 33 52s34-18 33-52c-6 14-10 18-18 18H-15c-8 0-12-4-18-18z" fill="#a5432a" /><path d="M-9 14c6 5 13 5 18 0-1 9-17 9-18 0z" fill="#fff" />
        <path d="M-35-14c-6-30 6-46 26-44 14-10 48-2 44 44-6-12-10-18-14-22-18 6-38 4-46-2-4 6-8 14-10 24z" fill="#a5432a" />
        <path d="M-19-9c3-4 9-4 12 0M7-9c3-4 9-4 12 0" {...line} stroke={INK} strokeWidth="3.500" />
        <path d="M-42-8v-14a42 44 0 0 1 84 0v14" {...line} stroke={INK} strokeWidth="8" />
        <rect x="-52" y="-20" width="20" height="34" rx="9" fill="#e8452f" /><rect x="32" y="-20" width="20" height="34" rx="9" fill="#e8452f" /><path d="M43-20a9 9 0 0 1 9 9V5a9 9 0 0 1-9 9z" fill="#b22d1e" />
        <path d="M-88 146-72 70" {...line} stroke="#1c8d88" strokeWidth="36" /><path d="M-70 66-56 26" {...line} stroke="#f2bd97" strokeWidth="18" />
        <path d="M-55 22-49-4M-49 24-41 2M-60 18-58 0" {...line} stroke="#f2bd97" strokeWidth="8" />
        <path d="m62-40 0-22 16-4v20" {...line} stroke="#2456e6" strokeWidth="5" /><circle cx="57" cy="-39" r="6" fill="#2456e6" /><circle cx="73" cy="-45" r="6" fill="#2456e6" />
      </g>

      </g>

      {/* the finder */}
      <g transform="translate(464 354)">
        <Body color="#ffcb2e" shade="#f0b400" />
        <path d="M-48-10c0-34 18-54 48-54s48 20 48 54c0 26 8 44 20 62-34 28-102 28-136 0 12-18 20-36 20-62z" fill="#ff8f6b" /><path d="M26-57c14 9 22 25 22 47 0 26 8 44 20 62-14 11-32 18-50 20 24-34 26-86 8-129z" fill="#d9633f" />
        <Face skin="#a9693f" shade="#935731" /><path d="M-35-10c-2-26 12-46 35-46s37 20 35 46c-4-20-18-30-35-30s-31 10-35 30z" fill="#ff8f6b" />
        <Eyes /><path d="M-19-20c4-3 8-3 11-1M8-21c4-2 8-2 11 1" {...line} stroke={INK} strokeWidth="3" /><path d="M-11 9c6 9 16 9 22 0z" fill="#fff" stroke="#5e3015" strokeWidth="2.500" strokeLinejoin="round" />
      </g>
    </g>

    {/* bag back with its owner, arm waving out of the frame */}
    <g clipPath="url(#scene-frame)"><g transform="translate(192 354)">
      <Body color="#31479e" shade="#213274" /><Neck skin="#7d4a2b" shade="#643719" />
      <Face skin="#7d4a2b" shade="#6d3e22" /><path d="M-34-12c-4-32 10-46 34-46s38 14 34 46c-3-12-6-18-9-22-16 4-34 4-50 0-3 4-6 10-9 22z" fill={INK} />
      <circle cx="-32" cy="-2" r="6" fill="#7d4a2b" /><circle cx="32" cy="-2" r="6" fill="#6d3e22" />
      <Eyes /><path d="M-19-20c4-3 8-3 11-1M8-21c4-2 8-2 11 1" {...line} stroke={INK} strokeWidth="3" /><path d="M-13 7c6 14 20 14 26 0z" fill="#fff" stroke="#3f200d" strokeWidth="2.500" strokeLinejoin="round" />
    </g></g>
    <g className="scene-wave">
      <path d="M116 440 62 424" {...line} stroke="#31479e" strokeWidth="44" />
      <path d="M58 422C24 408 18 380 24 336" {...line} stroke="#7d4a2b" strokeWidth="26" />
      <path d="M24 332 8 304M24 328 18 292M28 328 32 292M32 332 46 300M34 340 54 326" {...line} stroke="#7d4a2b" strokeWidth="10" /><circle cx="26" cy="332" r="16" fill="#7d4a2b" />
    </g>
    <Thing name="bags" at="222 446" size={118} turn={5} />
    <path d="M296 470c-8-24-22-30-46-26" {...line} stroke="#213274" strokeWidth="30" /><path d="M250 446 236 450" {...line} stroke="#6d3e22" strokeWidth="18" /><path d="M238 442l-13 1M237 450l-13 2M239 458l-10 3" {...line} stroke="#6d3e22" strokeWidth="7.500" />

    {/* keys held up, out of the frame */}
    <Thing name="keys" at="622 416" size={96} turn={-14} />
    <g clipPath="url(#scene-frame)"><path d="M556 474 570 430" {...line} stroke="#f0b400" strokeWidth="36" /></g>
    <path d="M571 426 590 384" {...line} stroke="#a9693f" strokeWidth="18" />
    <circle cx="593" cy="376" r="12" fill="#a9693f" /><path d="M588 370l14-5M590 377l15-2M590 384l12 2" {...line} stroke="#935731" strokeWidth="6" />

    <g className="scene-extra">
    <path d="M556 270h96a18 18 0 0 1 18 18v24a18 18 0 0 1-18 18h-74l-20 18 2-18h-4a18 18 0 0 1-18-18v-24a18 18 0 0 1 18-18z" fill="#fff" />
    <text x="604" y="307" textAnchor="middle" fontSize="21" fontWeight="800" fill={INK}>Found it!</text>
    <circle cx="56" cy="50" r="36" fill={INK} /><circle cx="52" cy="46" r="13" {...line} stroke="#ffcb2e" strokeWidth="7" /><path d="m62 56 12 12" {...line} stroke="#ffcb2e" strokeWidth="8" />
    </g>
  </svg>
);

// One flat drawing per category. Light comes from the top left, shade sits on the right.
export const ART = {
  electronics: <>
    <path d="M24 74V60a36 36 0 0 1 72 0v14" fill="none" stroke="#201a33" strokeWidth="9" />
    <path d="M30 48a32 32 0 0 1 24-19" fill="none" stroke="#6b6289" strokeWidth="3" strokeLinecap="round" />
    <rect x="13" y="64" width="25" height="38" rx="11" fill="#e8452f" /><rect x="82" y="64" width="25" height="38" rx="11" fill="#e8452f" />
    <path d="M29 64a11 11 0 0 1 9 11v16a11 11 0 0 1-9 11zM98 64a11 11 0 0 1 9 11v16a11 11 0 0 1-9 11z" fill="#b22d1e" />
    <path d="M20 74v14M89 74v14" stroke="#ff9d8a" strokeWidth="3" strokeLinecap="round" />
  </>,
  keys: <>
    <path d="m62 50 34 40-4 12-13 1-3-10-9 0-1-10-8-2-9-17z" fill="#c4ccd8" /><path d="m66 55 30 35-4 12-4-5z" fill="#8d97a8" />
    <path d="M46 56 40 98l-9 8-9-9 5-7-6-6 7-6-3-25z" fill="#e2e7ee" /><path d="M46 56 40 98l-9 8 6-50z" fill="#a9b3c2" />
    <circle cx="48" cy="38" r="25" fill="#2456e6" /><path d="M48 13a25 25 0 0 1 0 50 34 34 0 0 0 0-50z" fill="#173ca8" />
    <circle cx="48" cy="29" r="8" fill="#fff" /><path d="M31 32a18 18 0 0 1 7-10" fill="none" stroke="#9db6ff" strokeWidth="3" strokeLinecap="round" />
  </>,
  cards: <>
    <path d="M38 4 60 34 82 4" fill="none" stroke="#e8452f" strokeWidth="8" />
    <rect x="22" y="32" width="76" height="76" rx="8" fill="#fff" /><path d="M90 32a8 8 0 0 1 8 8v60a8 8 0 0 1-8 8z" fill="#d5dae6" />
    <path d="M22 40a8 8 0 0 1 8-8h60a8 8 0 0 1 8 8v10H22z" fill="#2456e6" /><rect x="51" y="37" width="18" height="6" rx="3" fill="#201a33" />
    <rect x="31" y="59" width="26" height="32" rx="3" fill="#ffcb2e" /><circle cx="44" cy="71" r="6.5" fill="#201a33" /><path d="M33 91c1-8 5-11 11-11s10 3 11 11z" fill="#201a33" />
    <path d="M65 64h20M65 74h20M65 84h12M31 99h46" stroke="#8d97a8" strokeWidth="4" strokeLinecap="round" />
  </>,
  bags: <>
    <path d="M46 24v-6a14 14 0 0 1 28 0v6" fill="none" stroke="#201a33" strokeWidth="6" />
    <path d="M22 52a30 30 0 0 1 30-30h16a30 30 0 0 1 30 30v48a9 9 0 0 1-9 9H31a9 9 0 0 1-9-9z" fill="#31479e" />
    <path d="M76 23a30 30 0 0 1 22 29v48a9 9 0 0 1-9 9H78c6-26 6-60-2-86z" fill="#213274" />
    <path d="M30 50a22 22 0 0 1 16-19" fill="none" stroke="#8fa2ec" strokeWidth="3" strokeLinecap="round" />
    <rect x="32" y="66" width="56" height="34" rx="7" fill="#4c66cd" /><path d="M32 78h56" stroke="#213274" strokeWidth="3" /><path d="M70 78v9" stroke="#ffcb2e" strokeWidth="5" strokeLinecap="round" />
    <path d="M44 48h32" stroke="#ffcb2e" strokeWidth="5" strokeLinecap="round" />
  </>,
  bottles: <>
    <path d="M50 14a10 10 0 0 1 20 0v4H50z" fill="none" stroke="#201a33" strokeWidth="5" />
    <rect x="44" y="17" width="32" height="15" rx="3" fill="#201a33" />
    <path d="M45 32h30c0 8 9 9 9 20v50a8 8 0 0 1-8 8H44a8 8 0 0 1-8-8V52c0-11 9-12 9-20z" fill="#23a6a0" />
    <path d="M66 32h9c0 8 9 9 9 20v50a8 8 0 0 1-8 8H66z" fill="#157570" />
    <path d="M44 54v40" stroke="#9be6e0" strokeWidth="4" strokeLinecap="round" />
    <circle cx="61" cy="66" r="10" fill="#ffcb2e" /><path d="m52 88 20-6 3 12-20 5z" fill="#fff" />
  </>,
  clothing: <>
    <path d="M42 18 14 34 6 76l18 5 6-24v51h60V57l6 24 18-5-8-42-28-16z" fill="#ff8f6b" />
    <path d="M78 18l28 16 8 42-18 5-6-24v51H76c5-30 6-60 2-90z" fill="#d9633f" />
    <path d="M42 18c2 16 34 16 36 0l-6-6H48z" fill="#a5432a" /><path d="M52 33v17M68 33v17" stroke="#fff" strokeWidth="3.5" strokeLinecap="round" />
    <path d="M42 76h36l6 20H36z" fill="#ffb59c" /><path d="M30 100h60v8H30z" fill="#a5432a" />
  </>,
  books: <>
    <path d="M14 78h84a6 6 0 0 0 0 26H14z" fill="#fff" /><path d="M10 74h90v7H18a9 9 0 0 0 0 18h82v7H18a16 16 0 0 1-8-32z" fill="#2456e6" />
    <path d="M22 50h82v18H22z" fill="#fff" /><path d="M18 44h88v7H28a7 7 0 0 0 0 14h78v7H28a14 14 0 0 1-10-28z" fill="#e8452f" />
    <path d="M22 86h70M22 93h70M34 58h68" stroke="#c4ccd8" strokeWidth="2.5" />
    <path d="m26 20 66-6 3 26-68 4z" fill="#201a33" /><path d="m40 25 34-3" stroke="#ffcb2e" strokeWidth="5" strokeLinecap="round" /><path d="M78 44v18l5-4 5 4V44z" fill="#ffcb2e" />
  </>,
  accessories: <>
    <path d="M14 58 26 28c2-5 6-6 11-5M106 58 94 28c-2-5-6-6-11-5" fill="none" stroke="#201a33" strokeWidth="7" strokeLinecap="round" />
    <circle cx="33" cy="70" r="21" fill="#bfe3ff" stroke="#201a33" strokeWidth="8" /><circle cx="87" cy="70" r="21" fill="#bfe3ff" stroke="#201a33" strokeWidth="8" />
    <path d="M54 66c3-6 9-6 12 0" fill="none" stroke="#201a33" strokeWidth="7" />
    <path d="m23 74 12-15M31 80l12-15M77 74l12-15M85 80l12-15" stroke="#fff" strokeWidth="4" strokeLinecap="round" />
  </>,
  other: <>
    <path d="M60 12v82a11 11 0 0 1-22 0v-3" fill="none" stroke="#201a33" strokeWidth="7" strokeLinecap="round" />
    <path d="M8 62a52 50 0 0 1 104 0c-7-8-19-8-26 0-7-8-19-8-26 0-7-8-19-8-26 0-7-8-19-8-26 0z" fill="#e8452f" />
    <path d="M60 12a52 50 0 0 1 52 50c-7-8-19-8-26 0C86 40 76 20 60 12z" fill="#b22d1e" />
    <path d="M60 12c-16 8-26 28-26 50 7-8 19-8 26 0z" fill="#ff7a63" />
  </>,
};
export const Art = ({ category }) => <svg className="art" viewBox="0 0 120 120" aria-hidden="true">{ART[category] ?? ART.other}</svg>;

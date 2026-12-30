const PATHS = {
  search: <><circle cx="11" cy="11" r="6.5" /><path d="m16 16 5 5" /></>,
  plus: <path d="M12 4.5v15M4.5 12h15" />,
  chat: <path d="M4 5h16v11H11l-5 4v-4H4z" />,
  tag: <><path d="M8.5 3h7L20 8v13H4V8z" /><circle cx="12" cy="8.5" r="1.5" /></>,
  person: <><circle cx="12" cy="8" r="4" /><path d="M4 21c.5-4.5 3.5-6.5 8-6.500s7.5 2 8 6.5" /></>,
  pin: <><path d="M12 21.500C7.5 16.5 5 13 5 9.800a7 7 0 0 1 14 0c0 3.2-2.5 6.7-7 11.700z" /><circle cx="12" cy="9.8" r="2.3" /></>,
  calendar: <><rect x="4" y="5.5" width="16" height="15" rx="1.5" /><path d="M4 10.500h16M8.5 3v4M15.5 3v4" /></>,
  back: <path d="m14.5 5-7 7 7 7" />,
  send: <path d="M12 20V5M5.5 11.5 12 5l6.5 6.5" />,
  camera: <><path d="M3.5 7.500h4L9.5 5h5l2 2.500h4v12h-17z" /><circle cx="12" cy="13" r="3.5" /></>,
  eye: <><path d="M2.5 12C5 7.500 8.200 5.500 12 5.500s7 2 9.500 6.500c-2.500 4.500-5.700 6.500-9.500 6.500S5 16.500 2.500 12z" /><circle cx="12" cy="12" r="3" /></>,
  'eye-off': <><path d="M2.5 12C5 7.500 8.200 5.500 12 5.500s7 2 9.500 6.500c-2.500 4.500-5.700 6.500-9.500 6.500S5 16.500 2.500 12z" /><circle cx="12" cy="12" r="3" /><path d="M4.500 20 19.500 4" /></>,
  check: <><circle cx="12" cy="12" r="8.5" /><path d="m8 12.500 3 3 5.500-6.500" /></>,
  moon: <path d="M20 14.500A8.500 8.500 0 0 1 9.500 4a8.500 8.500 0 1 0 10.500 10.500z" />,
  sun: <><circle cx="12" cy="12" r="4" /><path d="M12 2.500v2M12 19.500v2M2.500 12h2M19.500 12h2M5.300 5.300l1.400 1.400M17.300 17.300l1.400 1.400M18.700 5.300l-1.400 1.400M6.700 17.300l-1.400 1.400" /></>,
  close: <path d="m6 6 12 12M18 6 6 18" />,
};
export const Icon = ({ name }) => (
  <svg className="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{PATHS[name]}</svg>
);

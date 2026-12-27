// icons.jsx — drawn with currentColor, 24 units a side, silent for a screen reader: the words stand beside them.
function Icon({ size = 20, children }) {
  const s = `${size / 16}rem`;
  return <svg style={{ width: s, height: s }} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{children}</svg>;
}

export const X = (p) => <Icon {...p}><path d="M6 6l12 12M18 6L6 18" /></Icon>;
export const Mic = (p) => <Icon {...p}><rect x="9" y="3" width="6" height="11" rx="3" fill="currentColor" /><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3" /></Icon>;
export const Ear = (p) => <Icon {...p}><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z" fill="currentColor" /><path d="M15.5 9a4.2 4.2 0 0 1 0 6M18.3 6.5a8 8 0 0 1 0 11" /></Icon>;
export const Dots = (p) => <Icon {...p}><path d="M5.5 12h.01M12 12h.01M18.5 12h.01" strokeWidth="3.4" /></Icon>;
export const Play = (p) => <Icon {...p}><path d="M8 5.5v13l10.5-6.5z" fill="currentColor" /></Icon>;
export const Stop = (p) => <Icon {...p}><rect x="7" y="7" width="10" height="10" rx="1.5" fill="currentColor" /></Icon>;
export const Right = (p) => <Icon {...p}><path d="M9 5.5l6.5 6.5L9 18.5" /></Icon>;
export const Tick = (p) => <Icon {...p}><path d="M5.5 12.5l4.3 4.3 8.7-9.6" strokeWidth="3" /></Icon>;
export const Phones = (p) => <Icon {...p}><path d="M4 15v-3a8 8 0 0 1 16 0v3" /><rect x="3" y="14" width="4.5" height="6.5" rx="1.8" fill="currentColor" /><rect x="16.5" y="14" width="4.5" height="6.5" rx="1.8" fill="currentColor" /></Icon>;

// Ring.jsx — seconds of voice, one stroke each: it fills while somebody speaks and waits while they do not.
const at = (r, turn) => `${(50 + r * Math.sin(2 * Math.PI * turn)).toFixed(2)} ${(50 - r * Math.cos(2 * Math.PI * turn)).toFixed(2)}`;

/** of: how many seconds; done: how many there are; what stands inside: children */
export function Ring({ of, done, thick = 2.4, gap = 0.22, children }) {
  const r = 50 - thick / 2;
  return (
    <div className="tr-ring">
      <svg viewBox="0 0 100 100" aria-hidden="true">
        {Array.from({ length: of }, (_, i) => <path key={i} d={`M${at(r, (i + gap / 2) / of)}A${r} ${r} 0 0 1 ${at(r, (i + 1 - gap / 2) / of)}`} strokeWidth={thick} data-on={i < done || undefined} />)}
      </svg>
      {children}
    </div>
  );
}

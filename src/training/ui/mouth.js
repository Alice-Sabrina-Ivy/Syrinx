// Mouth from the side, and a small view from the front. 0.1 mm from the edge of the upper front teeth, x forward,
// y down; three lists = relaxed, steps to "ee", steps to "oh". Made by src/build.py, see README.txt.
const P = {
  U: [[185,-700,226,-580,276,-465,328,-384,352,-339,338,-300,286,-284,218,-270,174,-242,160,-175,145,-107,154,-65,136,-27,107,-13,66,-18,27,-43,25,-42,20,-17,12,-3,-4,-1,-17,-13,-33,-46,-54,-82,-90,-101,-140,-128,-210,-166,-310,-190,-410,-182,-500,-159,-580,-134,-650,-122,-706,-102,-740,-56,-756,-10,-772,-4,-784,-44,-802,-96,-810,40,-816,140,-822,260,-820,380,-808,450,-782,476,-756,492,-740,534,-730,590,-726,650,-726,720,-728,820],[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,-5,0,-21,2,-21,-1,-21,-5,-21,-5,-11,-5,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,12,0,46,-6,46,-1,46,4,46,4,22,4,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0]],
  L: [[-460,820,-464,710,-458,610,-422,503,-256,505,-106,507,3,478,58,412,65,329,52,265,50,219,120,145,136,105,119,69,82,57,40,66,-13,101,-33,106,-33,80,-37,55,-44,44,-57,46,-71,69,-90,109,-114,147,-141,163,-165,160,-136,126,-109,92,-114,50,-170,2,-250,-39,-345,-61,-440,-53,-530,-25,-603,34,-650,126,-668,222,-656,310,-626,372,-654,324,-686,260,-718,206,-716,248,-694,320,-656,410,-610,510,-592,600,-584,650,-582,720,-582,820],[0,0,0,0,0,-2,7,-4,6,-6,7,-7,6,-8,6,-8,5,-9,5,-8,1,-9,-17,-2,-17,3,-17,3,-17,3,-17,3,3,-8,3,-8,2,-8,3,-7,3,-8,2,-8,3,-8,3,-7,4,-7,11,-10,19,-12,16,-12,17,-14,28,-20,54,-44,74,-63,93,-77,104,-89,114,-84,119,-74,116,-72,104,-62,86,-40,72,-20,72,-24,76,-26,76,-28,72,-28,60,-20,34,-4,4,0,0,0,0,0,0,0,0,0],[0,0,0,0,0,10,-37,22,-38,30,-38,38,-37,44,-33,47,-29,47,-25,47,-7,38,46,14,46,8,46,8,46,8,46,8,-17,42,-17,42,-16,42,-14,42,-14,41,-14,41,-15,40,-18,39,-19,38,-34,94,-49,100,-54,112,-68,114,-84,112,-90,108,-96,91,-89,53,-80,1,-74,-41,-70,-56,-64,-46,-62,-34,-52,-16,-36,8,-42,18,-43,26,-39,32,-40,30,-36,30,-20,26,-4,6,0,0,0,0,0,0,0,0]],
  lowRoot: [-10,36,-16,90,-42,154,-82,206,-99,192,-99,140,-87,84],
  upRoot: [25,-42,24,-110,-12,-186,-50,-226,-70,-206,-64,-140,-54,-82],
  nasal: [-795,-245,-700,-225,-540,-220,-280,-225,-40,-265,140,-320,240,-320,270,-345,200,-425,40,-515,-200,-550,-460,-520,-660,-440,-760,-340,-795,-245],
  roofTop: [-810,-150,-810,-210,-785,-255,-720,-265,-630,-250,-500,-240,-340,-245,-180,-250,-60,-265,30,-275,55,-240,45,-160,30,-90],
  floor: [[-626,372,-540,420,-410,435,-280,425,-210,366,-184,283,-165,160],[72,-20,70,-15,70,-15,70,-15,6,-6,5,-6,19,-12],[-36,8,-30,25,-30,25,-30,25,-30,33,-26,34,-49,100]],
  arch: [0,-190,56,-183,106,-160,144,-125,168,-86,178,-52],
  upM: [178,-52,183,-20,195,3,206,5,227,-6,249,3,265,-4,276,-34,272,-70],
  upR: [272,-70,265,-120,250,-175,235,-125,225,-105,210,-130,185,-175,175,-120,178,-52],
  lowM: [162,72,164,36,176,10,194,6,213,17,234,9,250,13,262,40,258,72],
  lowR: [258,72,255,135,240,195,210,215,180,195,165,135,162,72],
  ft: [[0,-56,60,-56,118,-47,159,-29,178,-4,174,34,155,90,142,160,140,340],[0,-80,-10,-86,-24,-101,-27,-100,-16,-88,6,-84,31,-94,12,-80,-4,0],[0,164,0,160,-10,146,-19,139,-25,144,-24,146,-15,140,-10,120,-10,20]],
  lipA: [[0,-94,32,-99,68,-98,130,-76,200,-34,248,2],[0,0,0,0,0,0,0,0,0,0,0,0],[0,-22,0,-21,2,-16,2,-10,-20,-6,-52,6]],
  lipB: [[0,-30,40,-33,100,-26,150,-10,182,2],[0,0,0,0,0,0,0,0,0,0],[0,-6,-8,-2,-34,0,-61,1,-86,3]],
  lipC: [[0,40,40,40,100,34,150,19,182,2],[0,0,0,0,0,0,0,0,0,0],[0,3,-8,2,-34,1,-61,1,-86,3]],
  lipD: [[0,127,58,122,134,98,206,46,248,2],[0,0,0,0,0,0,0,0,0,0],[0,29,6,26,-2,18,-26,14,-52,6]]
}
const TURN = {U: [16, 36], L: [17, 24, 39]}
const N = {iL: 9, iT: 16, iP: 23, iW: 37, uBox: 46, jL: 10, jT: 17, jF: 24, jG: 26, jV: 39, jX: 48}
const DROP = [70, 62, 114] // of the lower front teeth

export const SHAPES = ['relaxed', 'ee', 'oh']
export const WORDS = {
  ee: { tongue: 'Tongue', front: 'From the front', touch: 'upper back teeth', relaxed: 'relaxed' },
  oh: { tongue: 'Tongue', lips: 'Lips forward', jaw: 'Jaw hangs loose', relaxed: 'relaxed' },
}

// Natural cubic spline -> [x0,y0, six numbers a curve]. All states share their knots, so every mix of them is
// smooth too. A line that starts at x = 0 is the right half of a mirrored one.
function curves(states, corners = []) {
  const n0 = states[0].length / 2, half = !states[0][0], n = half ? 2 * n0 - 1 : n0
  const all = states.map((s) => Array.from({ length: n }, (_, k) => {
    const i = half ? k - n0 + 1 : k, j = 2 * Math.abs(i)
    return [i < 0 ? -s[j] : s[j], s[j + 1]]
  }))
  const h = all[0].slice(1).map((_, i) => Math.sqrt(all.reduce((a, q) => a + Math.hypot(q[i + 1][0] - q[i][0], q[i + 1][1] - q[i][1]), 0) / all.length))
  const cuts = [0, ...corners, n - 1]
  return all.map((q) => {
    const out = [...q[0]]
    for (let c = 1; c < cuts.length; c++) {
      const a = cuts[c - 1], b = cuts[c], [dx, dy] = [0, 1].map((k) => {
        const u = [], v = [], d = []
        for (let i = a; i <= b; i++) {
          const l = i > a ? 1 / h[i - 1] : 0, r = i < b ? 1 / h[i] : 0, m = 2 * (l + r) - l * (u[i - 1] || 0)
          u[i] = r / m
          v[i] = (3 * ((l && (q[i][k] - q[i - 1][k]) * l * l) + (r && (q[i + 1][k] - q[i][k]) * r * r)) - l * (v[i - 1] || 0)) / m
        }
        for (let i = b; i >= a; i--) d[i] = v[i] - (i < b && u[i] * d[i + 1])
        return d
      })
      for (let i = a; i < b; i++) for (const [j, w] of [[i, h[i] / 3], [i + 1, -h[i] / 3], [i + 1, 0]]) out.push(q[j][0] + w * dx[j], q[j][1] + w * dy[j])
    }
    return half ? out.slice(n0 * 6 - 6) : out
  })
}
const D = {}
for (const n in P) D[n] = P[n][0].length ? curves(P[n].map((s, i) => s.map((v, j) => (i ? v + P[n][0][j] : v))), TURN[n]) : curves([P[n]])[0]

const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t)
const cut = (a, i, j) => a.slice(i * 6, j * 6 + 2)
const rev = (a) => a.map((_, i) => a[a.length - 1 - (i ^ 1)])
const mir = (a) => a.map((v, i) => (i % 2 ? v : -v))
const join = (a, b) => [...a, ...a.slice(-2), b[0], b[1], ...b]
const both = (half) => join(half, mir(rev(half)))
const path = (a, end = 'Z') => 'M' + a.map((v, i) => (i % 6 === 2 ? 'C' : ' ') + Math.round(v * 10) / 10).join('') + end

/** All lines, `t` (0..1) of the way from relaxed to `shape`. */
export function lines(shape, t = 1) {
  const k = SHAPES.indexOf(shape), drop = DROP[0] + (DROP[k] - DROP[0]) * t, o = { drop }
  for (const n in D) o[n] = D[n][0].length ? mix(D[n][0], D[n][k], t) : D[n]
  for (const n of ['lowM', 'lowR']) o[n] = o[n].map((v, i) => v + (i % 2 && drop * 0.67)) // back teeth: nearer to the joint
  return o
}

/** Both walls of the airway, lips to voice box, for the checking program. */
export const airway = ({ U, L }) => ({ upper: cut(U, N.iL + 2, N.uBox), lower: cut(L, N.jL + 2, N.jX) })

const red = (a, s) => { const [x, y] = a, [u, v] = a.slice(-2); return path([...a, u + 6, v + s * 75, x - 80, y + s * 30, x, y]) }
const crown = (a) => { const [x, y] = a, [u, v] = a.slice(-2), s = v > y ? 1 : -1; return path([...a, u + 30, v + s * 30, x - 2, y + s * 68, x, y]) }

/** Side view and view from the front (ee: cut through the back teeth, oh: lips) as [class, path], and the relaxed outline. */
export function shapes(shape, t = 1) {
  const o = lines(shape, t), { U, L } = o, oh = shape === 'oh', l = D.L[0], u = D.U[0]
  const up = cut(U, N.iT, N.iP - 1), lo = cut(L, N.jT, N.jF), pair = (c, a) => [[c, path(a)], [c, path(mir(a))]]
  const tongue = path(join(cut(L, N.jG, N.jV), o.floor)), lips = [red(cut(U, N.iL + 1, N.iT), -1), red(cut(L, N.jL + 1, N.jT), 1)]
  const side = [
    ['head', path([...U, -726, 820, -1010, 820, -1010, 820, -1010, 820, -1010, -700, -1010, -700])], ['head', path(L)], ['nose', path(o.nasal)],
    ['roof', path(join(o.roofTop, cut(U, N.iP - 1, N.iW - 1)))], ['root', path(join(up, rev(o.upRoot)))], ['tooth', crown(up)],
    ['root low', path(o.lowRoot)], ['tooth', crown(lo)], ['tongue', tongue], ['lip', lips[0]], ['lip', lips[1]],
    ['skin', path(cut(U, 0, N.iL + 1), '') + path(cut(L, 0, N.jL + 1), '')],
  ]
  if (oh) side.push(['swept', path(join(cut(L, 3, 6), rev(cut(l, 3, 6))))], ['jaw', path(cut(L, 3, 8), '')])
  let front, was = path(cut(l, N.jG + 1, N.jV - 3), '')
  if (oh) {
    const wide = o.lipB.at(-2), edge = -U[N.iL * 6 + 25] // the upper teeth show as far as in the side view
    front = [
      ['air', path(both(join(o.lipB, rev(o.lipC))))], ['tooth', path(both(join(o.lipB, rev(o.lipB.map((v, i, a) => (i % 2 ? v + edge * (1 - (a[i - 1] / wide) ** 2) : v))))))],
      ['lip', path(both(join(o.lipA, rev(o.lipB))))], ['lip under', path(both(join(o.lipC, rev(o.lipD))))], ['nostrils', 'M-60-196C-56-172-28-184-20-170Q0-160 20-170C28-184 56-172 60-196'],
    ]
    was = path(cut(u, N.iL + 1, N.iT - 1), '') + path(cut(l, N.jL + 1, N.jT - 1), '') + path(cut(l, 4, 6), '')
  } else {
    const y = o.lowM[43]
    front = [
      ['air', path(both([...o.arch, 178, -52, 274, -50, 274, -50, 300, -20, 300, 20, 262, y, 262, y, 160, y, 160, y, 150, 400, 150, 400, 150, 400, 0, 400, 0, 400, 0, 400]))],
      ...pair('root', o.upR), ...pair('root', o.lowR), ...pair('tooth', o.upM), ...pair('tooth low', o.lowM), ['body', path(both([...o.ft, 138, 400, 90, 420, 0, 420]))],
    ]
  }
  return { side, front, was, drop: o.drop, moved: oh ? lips.join('') : tongue }
}

export const CSS = `.mo-head,.mo-lens{fill:#3a3942}.mo-nose{fill:#2f2e36}.mo-roof{fill:#605e6a}.mo-root{fill:#777581}.mo-tooth{fill:#f1eff6}.mo-tooth.low{fill:#8d8a97}.mo-air{fill:#121214}
.mo-lip.under{fill-opacity:.86}.mo-swept{opacity:.35}
.mo-skin,.mo-jaw,.mo-nostrils,.mo-was,.mo-key,.mo-arrow{fill:none;stroke-linecap:round;stroke-linejoin:round}.mo-skin{stroke:#cfcfcf;stroke-width:11}.mo-nostrils{stroke:#605e6a;stroke-width:11}
.mo-was,.mo-key{stroke:#e4e1ee;stroke-width:8;stroke-dasharray:.1 18}.mo-key{stroke-width:1.5;stroke-dasharray:.1 3.2}.mo-was.in{stroke:#3f3567}.mo-arrow{stroke:#c4b5fd;stroke-width:2}.mo-arrow.in{stroke:#2a2150}
.mo text{font:500 13px system-ui,-apple-system,sans-serif;fill:#e9e7f0;text-anchor:middle}.mo .q{fill:#b4b2bd;font-weight:400}.mo text.in{fill:#2a2150;font-weight:600}
@media(forced-colors:active){.mo-head,.mo-lens,.mo-air{fill:Canvas}.mo-root,.mo-roof,.mo-tooth.low{fill:Canvas;stroke:GrayText;stroke-width:7}.mo-lens{stroke:CanvasText;stroke-width:1.3}.mo-nose{fill:none}.mo-tooth:not(.low),.mo text,.mo .q{fill:CanvasText}
.mo-head{stroke:GrayText;stroke-width:5}.mo-tongue,.mo-body,.mo-lip,.mo-swept{fill:Highlight}.mo-ee .mo-lip,.mo-oh .mo-tongue{fill:Canvas;stroke:CanvasText;stroke-width:7}.mo-skin,.mo-nostrils,.mo-was,.mo-key,.mo-arrow{stroke:CanvasText}.mo-jaw{stroke:Highlight}.mo text.in{fill:HighlightText}.mo-was.in,.mo-arrow.in{stroke:HighlightText}}`

const LIT = [196, 181, 253], DIM = [152, 139, 203], GREY = '#69666f', LINE = [207, 207, 207]
const rgb = (a, b, t) => `rgb(${mix(a, b, t).map(Math.round)})`

/** Markup for <svg viewBox="0 0 320 230">. `id`: another one for each picture on a page. */
export function markup(shape, t = 1, { id = 'mo', words = WORDS[shape] } = {}) {
  const s = shapes(shape, t), oh = shape === 'oh', [x, y, r] = oh ? [263, 160, 50] : [260, 137, 55], late = Math.max(0, 3 * t - 2)
  const lit = rgb(DIM, LIT, t), g = oh ? GREY : lit, turn = `transform="translate(${s.drop / 4}) rotate(${s.drop / 14.87} -880 -420)"`
  const lip = `fill="${oh ? lit : GREY}"`, jaw = rgb(LINE, LIT, t)
  const more = { 'root low': turn, tongue: `fill="url(#${id}g)"`, lip, 'lip under': lip, swept: `fill="${jaw}"`, jaw: `stroke="${jaw}" stroke-width="${11 + 6 * t}"`, body: `fill="${g}"` }
  const draw = (l) => l.map(([c, d]) => `<path class="mo-${c}" d="${d}" ${more[c] || ''}/>`).join('')
  const stops = (l) => l.map(([o, c, a = 1]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`).join('')
  const fade = (n, to, l) => `<linearGradient id="${id + n}" gradientUnits="userSpaceOnUse" x1="0" y1="0" ${to}>${stops(l)}</linearGradient>`
  const text = (w, a, b, c = '') => `<text class="${c}" x="${a}" y="${b}">${w}</text>`, arrow = (d, c = '') => `<path class="mo-arrow ${c}" d="${d}"/>`
  return `<defs><clipPath id="${id}c"><circle cx="${x}" cy="${y}" r="${r}"/></clipPath><clipPath id="${id}t"><path d="${s.moved}"/></clipPath>${
    fade('x', 'x2="26" y2="0"', [[0, '#000'], [1, '#fff']])}${fade('y', 'x2="0" y2="230"', [[0, '#000'], [0.1, '#000', 0], [0.82, '#000', 0], [0.97, '#000']])}${
    fade('g', 'x2="0" y2="400"', [[0.4, g], [0.55, g, 0.85], [0.68, g, 0.5], [0.8, g, 0.13], [0.88, g, 0]])}
<mask id="${id}m" maskUnits="userSpaceOnUse" x="0" y="0" width="320" height="230"><path d="M0 0h320v230H0" fill="url(#${id}x)"/><path d="M0 0h320v230H0" fill="url(#${id}y)"/></mask></defs>
<g class="mo mo-${shape}"><g mask="url(#${id}m)"><g transform="translate(164 92) scale(.178)">${draw(s.side)}<g opacity="${Math.min(1, t * 2)}"><path class="mo-was" d="${s.was}"/><path class="mo-was in" clip-path="url(#${id}t)" d="${s.was}"/></g></g></g>
<g clip-path="url(#${id}c)"><circle class="mo-lens" cx="${x}" cy="${y}" r="${r}"/><g transform="translate(${x} ${y + (oh ? 3 : 4)}) scale(${oh ? 0.16 : 0.188})">${draw(s.front)}</g></g>
${oh ? text(words.tongue, 72, 122) : text(words.tongue, 97, 124, 'in') + text(words.front, 260, 74)}<g opacity="${late}"><path class="mo-key" d="M232 20h24"/>${text(words.relaxed, 286, 24, 'q')}${oh
    ? arrow('M202 93h13M210.5 88.5l4.5 4.5l-4.5 4.5') + text(words.lips, 260, 97) + text(words.jaw, 144, 219)
    : arrow('M92 108C94 100 98 94 106 89M98.5 87.5L106.5 88.5L104.5 96.5', 'in') + arrow('M248 136H237M241.5 131.5L237 136L241.5 140.5M272 136H283M278.5 131.5L283 136L278.5 140.5', 'in') + text(words.touch, 260, 209)}</g></g>`
}

/** Relaxed for a second, to `shape` in a second, then still; reduced motion: `shape` at once. Returns stop(). */
export function move(svg, shape, { hold = 1000, ms = 1000, ...opt } = {}) {
  const put = (t) => { svg.innerHTML = markup(shape, t, opt) }
  let id = 0, t0 = 0, was = 0
  const step = (now) => {
    t0 ||= now
    const x = Math.min(1, Math.max(0, (now - t0 - hold) / ms))
    if (x !== was) put((was = x) < 0.5 ? 4 * x ** 3 : 1 - (2 - 2 * x) ** 3 / 2)
    if (x < 1) id = requestAnimationFrame(step)
  }
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) put(1)
  else { put(0); id = requestAnimationFrame(step) }
  return () => cancelAnimationFrame(id)
}

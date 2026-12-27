// The pitch kernel (src/net-kernel/pitch.wasm) against the study's own Python code (features.py, net.py in 32-bit floats, decode.py): what it hears,
// its scores and its line, on three public clips, four sets of random weights and made-up scores. The fixtures come from scripts/net-kernel/pitch_ref.mjs.
import { instantiatePitch, readPitchNet } from "../../src/pitch-net/pitch-net.js";
import { blankNet, DECODER_STEPS, HOP, HUM, HUM_FROM, kernel, madeUp, makeChecker, pitchFile, randomNet, reference, SIDE, STEP_SIZE, wav16, X_SIZE } from "./pitch-test-lib.js";

const T = makeChecker(), module = await kernel(), ref = reference(), { clips, nets, mapSteps, scoreSteps, settings } = ref.head, sounds = clips.map(wav16), STEPS = Math.floor(sounds[0].length / HOP);
const load = (net, head) => { const x = instantiatePitch(module, readPitchNet(pitchFile(net, head).file)), m = x.memory.buffer; return { x, sound: new Float32Array(m, x.sound(), HOP), map: new Float32Array(m, x.inputs(0), X_SIZE), side: new Float32Array(m, x.inputs(1), SIDE), scores: new Float32Array(m, x.scores(), STEP_SIZE) }; };
const worst = (a, b, at = 0, unit = 1) => { let w = 0; for (let i = 0; i < a.length; i++) { const d = Math.abs(a[i] - b[at + i] * unit); if (!(d <= w)) w = d; } return w; }; // not a number: NaN

nets.forEach(([shape, seed], n) => {
  const { x, sound, map, side, scores } = load(randomNet(shape, seed)); let w = [0, 0, 0, 0], size = 0;
  clips.forEach((c, i) => {
    x.reset();
    for (let k = 0; k < STEPS; k++) {
      sound.set(sounds[i].subarray(k * HOP, (k + 1) * HOP)); x.features(); x.step();
      const m = mapSteps.indexOf(k), s = scoreSteps.indexOf(k), row = i * STEPS + k;
      if (m >= 0) w[0] = Math.max(w[0], worst(map, ref.map, (i * mapSteps.length + m) * X_SIZE, 1 / 65535));
      w[1] = Math.max(w[1], worst(side, ref.side, row * SIDE, 1 / 65535));
      for (let h = 0; h < 5; h++) {
        if (s >= 0) { const o = ((n * clips.length + i) * scoreSteps.length + s) * 900 + 180 * h; w[2] = Math.max(w[2], worst(scores.subarray(182 * h, 182 * h + 180), ref.scores, o)); for (let f = 0; f < 180; f++) size = Math.max(size, Math.abs(ref.scores[o + f])); }
        const o = (n * clips.length * STEPS + row) * 6; w[3] = Math.max(w[3], Math.abs(scores[182 * h + 180] - ref.others[o + h]), Math.abs(scores[182 * h + 181] - ref.others[o + 5]));
      }
    }
  });
  if (n === 0) T.check(`the input: ${clips.length} clips of ${STEPS} steps like features.py, to 1e-4`, w[0] < 1e-4 && w[1] < 1e-4, `map ${w[0].toExponential(1)}, side inputs ${w[1].toExponential(1)}`);
  T.check(`weights ${n + 1} (stem ${blankNet(shape).shape.stem}, width ${blankNet(shape).shape.d}): scores like the float network's`, w[2] < 0.005 && w[3] < 0.005 && size > 1, `pitch ${w[2].toExponential(1)}, voice and roughness ${w[3].toExponential(1)}, scores up to ${size.toFixed(1)}`);
});

console.log("\ndecoder");
const input = madeUp(), rows = 2 * (DECODER_STEPS - 3);
settings.forEach((decoder, z) => {
  const { x, scores } = load(blankNet({ stem: [8, 8, 8, 8], d: 16, dil: [1] }), { decoder }), lines = new Float64Array(x.memory.buffer, x.hum(), 2 * HUM.length); let hz = 0, conf = 0, early = 0, voiced = 0, sure = 0, none = 0, high = 0, top = 0;
  lines.set(HUM.flat());
  for (let k = 0; k < DECODER_STEPS; k++) {
    scores.set(input.subarray(k * STEP_SIZE, (k + 1) * STEP_SIZE)); const p = x.decode(decoder.veto && k >= HUM_FROM ? HUM.length : 0);
    if (!p) { none++; continue; }
    const v = new Float64Array(x.memory.buffer, p, 5);
    for (let i = 0; i < 2; i++) { const o = (z * rows + 2 * (k - 3) + i) * 3; hz = Math.max(hz, Math.abs(v[2 * i] - ref.posts[o])); conf = Math.max(conf, Math.abs(v[2 * i + 1] - ref.posts[o + 1])); if (v[2 * i]) voiced++; if (v[2 * i] > 400) high++; top = Math.max(top, v[2 * i], v[4]); if ((v[2 * i] > 0) !== (v[2 * i + 1] >= 0.5)) conf = NaN; }
    early = Math.max(early, Math.abs(v[4] - ref.posts[(z * rows + 2 * (k - 3)) * 3 + 2])); if (v[4]) sure++;
  }
  T.check(`${Object.values(decoder).join(" ")}: ${rows} values like decode.py, to 1e-4 Hz`, none === 3 && voiced > 300 && sure > 40 && hz < 1e-4 && conf < 1e-6 && early < 1e-4, `${voiced} with a pitch, ${sure} early answers; pitch ${hz.toExponential(1)} Hz, certainty ${conf.toExponential(1)}, early ${early.toExponential(1)} Hz`);
  T.check("...over 400 Hz too, and none over the limit of 700", high > 40 && top > 660 && top <= 700, `${high} values, up to ${top.toFixed(0)} Hz`);
});
T.done();

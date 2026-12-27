// unreadVoice.js — a voice that the pitch line follows and "Likely heard as" cannot read: creak, damaged or very quiet sound. The line may come from a
// detector that hears a pitch where the earlier one, on which that reading rests, hears none. Then "keep talking" is wrong advice, and the panel says
// so instead. Two voices it never gets have a clear pitch all the same, and are no whisper: one over 400 Hz ("outside") and one that does not count
// ("quieter", ownVoice.js). Pure; the thresholds are the reading's own (ml/heardAsCalibration.js).
import { HEARD_AS_CALIBRATION } from "../ml/heardAsCalibration.js";

const HOP_MS = 25;

export function createUnreadVoice({ windowMs, minVoicedMs } = HEARD_AS_CALIBRATION) {
  let hops = []; // { t, line, read, kept }
  return {
    /** one pitch message: is there a pitch on the line, and one for the reading? kept: one that is kept from it, "outside" or "quieter" */
    add(audioMs, line, read, kept = null) {
      if (hops.length && audioMs < hops.at(-1).t) hops = []; // another clock
      hops.push({ t: audioMs, line, read, kept });
      while (hops[0].t <= audioMs - windowMs) hops.shift();
    },
    /** as much voice on the line as a reading needs, and less than that for the reading */
    unread(nowMs) {
      let line = 0, read = 0;
      for (const h of hops) if (h.t > nowMs - windowMs) { line += h.line ? HOP_MS : 0; read += h.read ? HOP_MS : 0; }
      return line >= minVoicedMs && read < minVoicedMs;
    },
    /** ms of the two voices that are kept from the reading */
    kept(nowMs) {
      const ms = { outside: 0, quieter: 0 };
      for (const h of hops) if (h.kept && h.t > nowMs - windowMs) ms[h.kept] += HOP_MS;
      return ms;
    },
    reset() { hops = []; },
  };
}

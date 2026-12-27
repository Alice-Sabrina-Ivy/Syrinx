// unread-voice-test.js — src/audio/unreadVoice.js: a voice on the pitch line that "Likely heard as" cannot read, and who is told so.
//
//   node tests/audio/unread-voice-test.js
import { readFileSync } from "node:fs";
import { createUnreadVoice } from "../../src/audio/unreadVoice.js";

let failed = 0, passed = 0;
const check = (name, ok, detail = "") => { console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? `  (${detail})` : ""}`); if (ok) passed++; else failed++; };

const voice = createUnreadVoice({ windowMs: 8000, minVoicedMs: 2000 });
let t = 0;
const speak = (seconds, line, read) => { for (let i = 0; i < seconds * 40; i++) voice.add(t += 25, line, read); return voice.unread(t); };
check("nothing heard: nothing to say", !voice.unread(0) && !speak(5, false, false));
check("a voice for less than a reading needs: not yet", !speak(1.9, true, false));
check("as much as that, none of it readable", speak(0.2, true, false));
check("a readable voice needs its own two seconds", speak(1.9, true, true) && !speak(0.2, true, true));
check("back in creak: again once the readable part is too old", !speak(6, true, false) && speak(2, true, false));
check("silence: over when the voice is older than the window", !speak(8, false, false));
speak(3, true, false); t = 0;
check("another clock starts afresh", !speak(1, true, false));

{
  const v = createUnreadVoice({ windowMs: 8000, minVoicedMs: 2000 }); let at = 0;
  const say = (s, kept) => { for (let i = 0; i < s * 40; i++) v.add(at += 25, false, false, kept); return v.kept(at); };
  check("a voice kept from the reading: how long, of each kind", say(1, "outside").outside === 1000 && say(2, "quieter").quieter === 2000 && v.kept(at).outside === 1000 && !v.unread(at));
  check("... for as long as the reading looks back", say(6.5, null).outside === 0 && v.kept(at).quieter === 1500);
}

const code = (f) => readFileSync(new URL(`../../src/${f}`, import.meta.url), "utf8").replace(/\r\n/g, "\n"), hook = code("audio/useAudioPipeline.js"), panel = code("components/HeardAsPanel.jsx");
check("the hook feeds it every message: the line's pitch, the one the estimate gets, and the voice kept from it",
  /unreadVoiceRef\.current\.add\(msg\.contextTime \* 1000, readingsVoice\(v\) && !hide && !other, msg\.voiced && !hide && !other,\n +!v\.voiced \|\| hide \|\| page \? null : other \? "quieter" : readingsVoice\(v\) \? null : "outside"\);/.test(hook));
check("... and clears it with the estimate", hook.match(/heardAsRef\.current\.reset\(\);/g).length === hook.match(/heardAsRef\.current\.reset\(\);\n +unreadVoiceRef\.current\.reset\(\);/g).length);
check("the panel says it instead of asking for more speech, not instead of its other reasons", /NO_VOICE_YET = new Set\(\["listening", "short", "unvoiced", "stale"\]\)/.test(panel) && (panel.match(/whyNone\(/g) ?? []).length === 2 && !/hidden: "stale"/.test(panel));
check("a reading of another voice is not shown, one that is none keeps its own reason", /reasonNow\(view\.hidden \?\? \(catchingUp \? "newvoice" : null\), /.test(panel));

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);

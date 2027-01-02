# Changed voices out of the recording itself, instead of WORLD: is it better, on people it was not made on? (plan, 2026-12-29)

**State: the plan, committed before anything was scored.** Result: `voice-shaper-grains-2026-12-29.md`. No limit is moved after its score has been seen; what is added later stands in section 6 with its time.

Voice Shaper and Training make a changed voice with WORLD, a vocoder: it throws the recording away and builds the sound anew. The user did not find those samples good enough. The new engine (`src/voice-preview/engine/grains.js`, not used by the page yet) sets the recording's own pulses down closer or wider and squeezes them, and moves the spectrum of everything without a pitch with a filter. **Nobody here can hear.** What follows are measurements; whether it sounds better only a listener can say.

## 0. What was known when this was written

The engine's forerunner, a prototype, had been looked at on 13 people (EARS, 9 men and 4 women, one sentence each), and the engine was made and its inner limits chosen on the same 13. I had read its author's table for them: .7 to 1.1 % of the pitch wrong, breath .8 to 1.3 dB too clear when the pitch goes up, no clicks, about .4 more peaks at -3/0; WORLD 1.4 to 9 %, 2.4 to 3.2 dB. So the limits below are not blind to the 13. They are blind to everybody else: nobody of section 1 has been put through the engine. WORLD's results on the voices of section 1 b were known from December 27 (`training-first-visit-2026-12-27.md`, on the Training branch).

What is counted is the file with sha256 `2b7a5885ab240103...` (line ends LF). If it changes, this count is of the old one.

## 1. Whose voices

Public recordings that were open before; no closed set, no private one. The 13 are in no row.

| row | who | takes |
|---|---|---|
| **women, men** | a. the other 27 open EARS people (16 / 11), a sentence the engine has never had (the rainbow text's third passage, usual voice), at 48 kHz, still room | 27 |
| **noisy** (women, men) | the same 27, the fifth passage, at a desk: low cut, the desk's echo, a tail, room noise 15 dB under the voice | 27 |
| **deep, light, thin, creaky** | b. the 8 deepest, 8 lightest, 8 thinnest and 10 creakiest that `scripts/training/first-visit/versions.mjs` (on the Training branch) chose from EARS, home readers and AVID, by the same rule; who is one of the 13 falls out and is not replaced | up to 34 |

Each through the page's own chain (`first-visit/log.mjs`: pitch worker, network, voice detector, hook) and cut as the page's microphone cuts a sentence. The home readers' recordings hold nothing over 8 kHz.

## 2. What is compared

**WORLD as the page uses it now:** `src/training/shaper.js` (on the Training branch) with the real worker. **The new engine** gets the same take, the same pitch line, and exactly the step WORLD was allowed to make (nobody's lowest tones under 75 Hz). Steps (semitones / percent): +2/+8, +4/+12, +6/+16, 0/+10, 0/-10, -2/-12, -3/-16, +3/0, -3/0; noisy takes +2/+8, +6/+16, 0/-10, -3/-16, -3/0. A step that the 75 Hz turn into another one is counted once.

## 3. Measures and limits

Ruler of the pitch: Praat, two methods that agree within 5 %, every 10 ms; only moments where they agree on the *recording* count ("sure moments"). A person's steps are averaged first, then the people. "Every row" means women, men, noisy women, noisy men, deep, light, thin, creaky, each by itself.

**A. Does it do what it says?** All must hold for women and for men before it may take WORLD's place; a miss in another row is named.

| | limit |
|---|---|
| A1 pitch moved as asked (middle of the sure moments) | within .3 semitone in 95 % of versions |
| A2 wrong moments: no pitch any more, or over 1 semitone from what was asked | at most 3 % (women, men, light), 6 % (the others); in no row more than WORLD |
| A3 the pitch falls back in the middle of a stretch of voice: 30 ms or more nearer the old pitch than the asked one, with right moments before and after (steps of 2 semitones or more) | in at most 5 % of versions; in no row more than WORLD |
| A4 formants 1 to 4 moved as asked (Praat, Burg, the search as wide as the step) | within 4 points in 90 %, to the right side in 99 % |
| A5 the same by the released resonance network | within 4 points in 90 %, right side 99 %; only the pitch moved: reads 2 % or less in 95 % |
| A6 clicks: 1 ms over 5 kHz, 12 dB or more over anything the recording has within 8 ms | at most .1 a second |
| A7 consonants: a speech recogniser (wav2vec 2.0, letters) reads the version; letters that differ from what it reads in the recording | in no row more than 1 point over WORLD |
| A8 as loud as the recording, as the page's player plays them (LUFS) | within 1 dB in 95 % |

**B. Is it nearer to the recording?** (what the change is for)

| | limit |
|---|---|
| B1 breath: harmonics-to-noise (Praat) against the recording | middle of the change's size at most 1.5 dB; nearer than WORLD in 75 % of versions |
| B2 shape of the wave: how much it consists of peaks (kurtosis of 40 ms) | middle of the change's size at most .3; nearer than WORLD in 75 % |
| B3 there and back: +4/+12, and the result once more by -4/-10.7 with its own pitch line; distance of the spectra (80 mel bands, 25 ms, dB) to the recording | nearer than WORLD in 90 % of takes |
| B4 level: 95th percentile of the change of 10 ms frames of speech | middle at most 3 dB |
| B5 the room between the words | within 3 dB in 95 % of versions |
| B6 time for a version, in Node on this PC | not more than WORLD |

Breath and peaks have no "right" value when the pitch moves; nearer to the recording is taken for better, which is a choice.

Reported without a limit: consonant letters alone; what A2's wrong moments are (lost, old pitch, an octave off, other); every step by itself; 90 % intervals from people drawn again 2,000 times for A2 and A7.

**C. Far steps, as Voice Shaper's own sliders allow them,** with its own pitch track (every 25 ms): +6, +9, +12, -6, -12 alone; +26 % and -21 % alone; +12/+26, -12/-21; on the 27 still takes. No limit; the note says at which step A1 to A4 stop holding.

**D. Trying to break it,** three women and three men of the 27 by lot, +4/+12 and -3/-16, both engines; no limit: mains hum; a steady whine at 6 kHz; another voice 12 dB softer; a recording with nothing over 3.8 kHz; clipped by 12 dB; 30 dB too quiet and in 16 bits; 44.1 kHz; a pitch line that is an octave high or low for a quarter of every second, 40 ms late, or missing for a second; one short word; a mouth click in a vowel; the same people speaking high, low and loud.

## 4. The five worst cases

Of everything in A and B, each version's value divided by its limit; the largest, one a person, until there are five. Each is looked at (wave, spectrogram, the engine's marks) and its cause is said, also when it is the scorer's.

## 5. Is the scorer right?

Before the 27 and the voices of b are counted, on the 13 known people:
the recording against itself gives nothing (A2 0, A6 0, B1 to B5 0); a version said to be 1 semitone further misses A1 and A2; one said to be 6 points further misses A4; 40 ms of the recording put back in the middle of a moved stretch is found by A3 in 9 of 10; a click put in is found by A6 in 9 of 10; a version whose speech without pitch is taken out reads worse in A7.

**What follows:** A held for women and men, and B1, B2, B3 held there: the engine may take WORLD's place, with every other miss written beside it, and the user listens before it is released. One of them missed: it is said which, and the engine goes back, or the user decides. The far steps of C where A does not hold are a reason to shorten the sliders.

## 6. Added later

*2:34 PM, after the scorer's checks on the 13 known people and on four made-up voices, before anybody of section 1 was scored.*

1. **A3 gets a second ruler.** Praat sees a fall back of 60 ms (13 of 13), but only 3 of 13 of 40 ms. The second one looks at two periods only: at which distance does the wave repeat best, between a little under the shorter and a little over the longer of the old and the asked period. It finds 40 ms in 13 of 13 and nothing in the 13 unspoiled versions. A fall counts when either of the two finds it.
2. **A6 is a coarse ruler.** It finds a click in a pause (peak 20 dB under the loudest sample) in 13 of 13, in the middle of a vowel only a loud one (10 dB under: 11 of 13; 20 dB under: 7 of 13). The check asked for 9 of 10; inside a vowel it is missed. The limit stays, but "no clicks" then means none that stand clear of the voice. With a step that brightens, the recording's band is taken as much lower as the step moves it.
3. The other checks held: the recording against itself 0 everywhere; 1 semitone further is missed by all 13 in A1 and gives 55 % in A2; 6 points further misses A4; without the sounds that have no pitch the recogniser reads 15.7 % of the letters otherwise instead of 1.5.
4. **What a perfect answer scores,** by four made-up voices whose changed version is known: A2 1.2 %, breath changed by .0 dB, peaks by .1. So nearer to the recording is right for breath and peaks there, and A2 cannot be 0.
5. Seen while checking: the new engine on the 13 at +4/+12 has 4.3 % wrong moments by this scorer, more than by its author's (.9), who counted clearly periodic moments only. The limit of 3 % stays.
6. Section 1 b gives 32 voices: of the 34, a woman and a man (both thin) are among the 13. Three of the 32 (two light, one thin) are also among the 27, with another sentence.
7. Praat's search for breath begins at half the usual pitch, moved with the step; the spectra of B3 are compared up to 8 kHz.
8. Section 3 D: the page finds no pitch in two of the six recordings that are 30 dB too quiet and would refuse them; four are left. The spoiled recordings have 4 s before the voice, because a hum keeps the network waiting longer.

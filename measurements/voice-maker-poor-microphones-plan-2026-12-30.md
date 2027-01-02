# The voice maker behind poor microphones (plan, 2026-12-30)

**State: the plan, committed before any spoiled recording was put through the network.** It looks for faults and says what the training should see; it chooses nothing in the app. Numbers are for the network after 134,637 steps of part A (or the newest file at the time; named in the result).

## 1. Who and what

The training's 23 measuring voices (10 held-back people of VCTK, 13 public voices; none of them ever learned from), each spoiled in 23 ways, the same every time:

| | |
|---|---|
| room | made-up rooms, reverberation .25 / .45 / .6 s, direct sound 5 / 1 / -2 dB over the rest; real rooms (AIR and REVERB, RIRS_NOISES, Apache 2.0) |
| noise | a made-up fan at 30, 20 and 12 dB under the voice (100 Hz to 8 kHz, inside the voice); real engines, trains and wind (ESC-50 folds 1 to 4, for measuring only) at 20 and 12 dB |
| the microphone | a resonance of 9 dB, a dip, thin under 250 Hz, dull from 9 kHz on; a high-pass at 150 Hz (24 dB an octave); very quiet (-56 dBFS, 16 bit, own noise 24 dB under it) |
| the way after it | clipping 3 dB over the voice's rms; a quick automatic gain with the fan at 30 dB; WebRTC's own noise suppression over the fan at 20 and 12 dB; the app's own noise reduction (DeepFilterNet 3) over the fan at 20 dB; mp3 at 48 kbit/s; Opus at 16 kbit/s; 44.1 kHz brought back with straight lines |
| together | webcam (room, fan 20, colour, WebRTC's suppression and automatic gain), phone (room, street 20, high-pass, suppression, Opus 24), worst (room .6 s, fan 12, colour, clipping, mp3) |

Every spoiled recording gets its own pitch line (the app's pitch network) and its own pulse places, as in the app. Steps: 0/0, +4/+7, +6/+10, -3/-16. Two sounds each: the network inside the grain engine, and the grain engine alone.

## 2. What is counted, always against the SAME spoiled recording without a move

1. **UTMOS** less the spoiled recording's (voices under 230 Hz after the move). It likes clean sound, so taking noise away raises it: read it with the next ones.
2. **Outline** (typical gap to the ordered one, 100 Hz to 5 kHz) and what of it stays over the whole voice; middle pitch; moments read more than 3 semitones off; harmonics to noise.
3. **Background, in or out of the voice** (where the noise is known): in moments and bands where the noise stands 10 dB over the voice, level of the result less level of the recording, inside the voice less in the pauses, dB. 0 = steady; minus = the background drops out whenever somebody speaks.
4. **Level steps** at the crossings between network and grains, 90 %, dB, and clicks.
5. **Between two pulses:** how deep the hole in the loudness of 1 to 4 kHz is, less the recording's, dB. A room fills it; a dry voice in a wet room has it.
6. **Tones:** the highest narrow line in the mean spectrum of the voiced moments over 300 Hz that the recording does not have, dB.
7. **Marks** against those of the clean recording: voice missed, voice where there is none, an octave off, % of the time.

## 3. What counts as a failure

"Worse" is the difference to the same number on the clean recordings (same step, same system), mean over the voices. A kind of spoiling fails in a measure when it is worse by more than: UTMOS .10; outline .5 dB; harmonics to noise 2 dB; background 2 dB from 0; level steps 1 dB; hole 2 dB; tones 3 dB; voice missed, voice from nothing 5 %, an octave off 2 %. Failures are ranked by how far they are over their limit (as a multiple of it), and named by where they arise: **marks** (the grain engine alone has it too, or it goes away with the clean recording's pitch line), **network** (the grain engine does not have it), **join** (only at the crossings), **inputs** (what the network is given cannot say it).

For the five worst, pictures are looked at. The recipe for the training is built from sounds of its own (made-up rooms and noises; no test recording, no ESC-50) and is judged by whether its sounds look like real poor microphones (level of the pauses, band ends, share of zeros, slope), against 16 kHz recordings of home microphones that are in the training already. Whether training with it helps is not measured here.

## 4. Added at 12:56 AM: a cure at use for standing tones with the formants down

**Seen** (8 voices: p227 p237 p266 p333 m00 m03 m06 f10, clean and behind the fan at 12 dB): at -3/-16 the network's voice has standing lines at multiples of 93.75 Hz (one a frame), 5 to 6 dB in the mean over the people, 11 dB behind the fan; with the pitch alone moved, 3 dB. The stretched outline ends at 12 kHz x factor and falls off a cliff there, which no recording of the training has. **Candidate, the only one:** the outline is never read from over 11.2 kHz of the recording, so it goes on level from 11.2 kHz x factor; the crossing to the grain engine (11.4 kHz x factor) throws that part away. On the 8 voices the lines fell to 4 and 3 dB.

**To confirm, once, on the other 15 voices**, clean and behind the fan at 20 dB (not scored before this was written), at -3/-5 and -3/-16, with against without:
- the highest line of the mean over the people (600 Hz to 10.8 kHz): at most 4.5 dB, and at least 1 dB lower than without at -3/-16;
- UTMOS (voices under 230 Hz) at most .01 lower; outline at most .05 dB worse; middle pitch within .5 cents; harmonics to noise within .3 dB: means at every step and kind.

All kept = proposed for the network's inputs (Python and JavaScript). One missed = reported as missed.

## 5. Added at 1:22 AM: a cure at use for recordings whose own top is empty

**Seen without the cure:** behind 24 people's own microphones (Common Voice, CC0, 16 kHz, pauses 19 to 34 dB under the voice, none of them in the training) the network's voice has the same standing lines without any move: 8.4 dB at 6000 Hz in the mean over the people, 15 dB for one; behind the worst chain (mp3) 11 dB. Bluetooth headsets and many phones give such recordings. **Candidate, the only one** (tried on 8 voices of the worst chain: 10.6 to 2.9 dB without a move): 1. the recording's upper end is read (the highest frequency at which its loud moments are less than 40 dB under those of 1 to 4 kHz; from 11.3 kHz on nothing is missing and nothing is done); 2. for the network only, what lies under the end is laid over it, with phases by chance; 3. the crossing to the grain engine lies 300 Hz under the end (x factor), so none of it is heard. The cure of section 4 is in on both sides.

**To confirm, once:** the 24 people, the 15 other voices behind the worst chain and behind mp3; steps 0/0, +6/+10, -3/-16; with against without:
- the highest line of the mean over the people, 600 Hz to the crossing: at most 4.5 dB in every kind at every step, and for the 24 people at least 3 dB lower than without at 0/0;
- UTMOS at most .01 lower; outline at most .05 dB worse; middle pitch within .5 cents; harmonics to noise within .3 dB: means at every kind and step;
- the 23 untouched voices: nothing is done to any of them.

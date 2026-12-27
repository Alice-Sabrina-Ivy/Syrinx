# Room noise drawn as a voice, third round: only take away (plan, 2026-12-23)

Written before either candidate has run on a cell of the test. Women and men are always read apart. The rounds before: `room-noise-2026-12-23.md`, `room-noise-2-2026-12-23.md` (nothing passed, twice).
The result goes into `room-noise-3-2026-12-23.md`.

## 1. What is wrong, and why another way

The page's filter (G0-3: the voice detector's decision with its 2 s, open after three hops over .55 among eight) goes on for 2 s after a voice. In a room with the steady tone of a computer or a fan the line goes on along that tone, and bits of it stand around phrases.
Both rounds before put another rule in the filter's place. Both drew some machines longer and lost a little voice in noise. So the filter stays exactly as it is, and what is new only takes away from it (M), or keeps what it had already let through (MK).

## 2. The candidates

`src/audio/roomMemory.js`, one module for the page and for the scorer (`scripts/pitch-net/room-memory.mjs`). *The room's level* is the quietest .2 s of the last 30 s.

**M = the page's filter and the memory of the room's tones.** Learned is a pitch less than 4 dB over the room that is hidden, or for which the detector has said less than .3 for .3 s although the decision is still open (this only after .5 s of "no voice" in all since the start: before that nothing tells a room
from a note that began with the sound). Where .5 s of the last 60 s lie within .6 semitones, a pitch less than 6 dB over the room is drawn only while the detector's score is .7 or more at that very moment, or within .1 s after a louder pitch of the same unbroken line (a voice's own end).
By construction M draws nothing that the page does not draw.

**MK = M, and a line that was let through stays while it is even.** When the decision ends, a line without a break over .05 s, in which the detector has heard a voice for .1 s, stays until it breaks, or covers more than a semitone (10-90 %) within .5 s, or has been less than 12 dB over the room for .2 s.
Under 90 Hz it need not be even: vocal fry wanders. A tone of the room is never kept.

**Choice, literally: MK if it holds every limit of section 4; else M if it holds every limit but 5; else nothing changes.**

## 3. Cells (all made after this plan is committed, `scripts/pitch/net/tone_sets.py --seed=20261225`)

**People:** 16 women and 16 men out of Common Voice and Samromur whom no network here was trained on and no other cell or study here has heard (recordings over 60 s; not those with more than a tenth of odd readings in the reference). MUSAN's sounds were in the networks' training; the rule has not heard them.

- **over a tone**, seven kinds of voice (talk, deep, creaky, soft, light, single words, long notes) as in round 2: the tone 90-300 Hz, 10-30 dB under the voice, one in three near the voice's own pitch; knocks and keys; every third through a made webcam;
- **over a machine**, talk, 12-34 dB over it: made fans and motors, recorded noises (other places of MUSAN's long noises, from second 22 on);
- **in a still room**, the seven kinds and held fry (45-80 Hz, 1-3 % from cycle to cycle), the room 30-50 dB under the voice (soft voice 20-34), every third through the webcam;
- **in a loud noise**, talk, only 0-10 dB over it: a tone near the voice's pitch, a made fan, a recorded noise;
- **nobody**: 60 rooms with a tone and knocks; MUSAN's long noises from second 22 on, its music that no round has used; its short noises (under 10 s) in rows of eight; 64 made engines (revving, saw, drone, creak), half of them switched on after 5 s;
- **singers** (VocalSet): sung fry and plain scales and arpeggios, as recorded and through the webcam. Fry on i and o of female5-9 and male7-10, and all vowels of male3 and male11, who are in no study here. There is no truth: only the share of the network's pitches that the filter hides is read, nothing about whether they are right.
  (male3 and male11 are kept for the last test of a pitch network. Nothing about a network is read or chosen on them here.)

"Creaky" and "held fry" are made from real voices, not real creak; the singers' fry is real.

## 4. Limits (`scripts/pitch/net/noise3_test.py`; reference: the page as it is, on the same sounds)

A share is of all values of 12.5 ms. "No more" allows .05 points.

1. **The tone after and between phrases** (pauses from .15 s after the voice on), over a tone or machine, women and men: the mean of the nine kinds at most a third of the page's; each kind at most half (where the page has under 1 %: no more).
2. **Nobody there:** each kind at most .3 points over the page; the mean of the kinds no more than the page's.
3. **The quarter second before a phrase**, over a tone, over a machine, in a loud noise: no more than the page, in each kind.
4. **True line lost.** In a still room: at most .1 points over the page in each of the eight kinds. Over a tone or machine: the mean of the nine kinds at most .1 points over, a single kind at most .3. In a loud noise, where the voice is hardly louder than what is around it: the mean of the three at most .5 points over, a single one 1.
5. **Only MK:** long notes in a still room and over a tone: the share lost at most two thirds of the page's (where the page loses under 1 %: no more). Sung fry and sung notes: no more hidden than now.

Reported, not judged: the first point after a pause, pauses in a loud noise, the notes' share right within 3 %.

**Where these limits are softer than the task:** it asked for "sung fry clearly less hidden" as well. Practice says that no rule of this kind can do that (section 5): the detector does not hear most of that fry from its first moment on, so there is nothing to keep. MK is judged by the notes, and must not make the fry worse.
The .3 for a single kind over a tone is there because practice showed +.16 for women's soft voice (one recording in which voice and tone lie on the same pitch).

## 5. Seen before this plan

The constants were set on sounds that decide nothing now: round 2's fresh cells (855 streams), the bench, the frozen cells, 948 streams of my earlier practice, 140 of VocalSet (female1-4, male1, 2, 4-6). On them, page -> M (MK is the same where not named):

| % | women | men |
|---|---|---|
| pauses, talk over a tone | 23.3 -> .9 | 18.0 -> 4.6 |
| pauses, soft / light / words over a tone | 17.6 / 28.6 / 37.0 -> 2.6 / 2.9 / 2.1 | 11.6 / 35.3 / 28.9 -> 1.4 / 3.1 / 1.9 |
| the quarter second before a phrase, seven kinds, both | 9-31 -> 3-6 | |
| line lost, soft voice over a tone | .18 -> .34 | no change |
| line lost, words over a tone | 1.55 -> 1.66 | no change |
| long notes over a tone, lost | 10.5 -> 10.5, MK 5.0 | 14.5 -> 14.5, MK 2.6 |
| the bench's held notes, lost | 10.2 -> 10.6, MK 3.3 | 37.9 -> 37.9, MK 29.4 |
| hummed notes, lost | 28.2, MK 2.3 | 23.4, MK .2 |
| sung fry hidden, as recorded | 36.2, MK 36.2 | 23.1, MK 20.4 |
| sung fry hidden, webcam | 4.5, MK 4.4 | 6.2, MK 5.3 |

A room with a tone and knocks and nobody in it 1.8 -> .5; made revving engines 26.8 -> 25.6, MK 26.0; noises .7 -> .7, MK .8. In ordinary, soft, light and creaky voice of the bench nothing changes.
A note that begins with the very first sound and is no louder than anything before it is still learned as the room once it has been hidden (made notes, women: 19.9 -> 24.4 % lost).

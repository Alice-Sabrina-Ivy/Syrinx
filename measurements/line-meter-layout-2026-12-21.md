# The Dashboard as line + meter, one resonance line, and the microphone notice (2026-12-21)

Public data only. This is about what is drawn, where and in which colour: the detectors, the levels,
the resonance reading, the states and everything saved are unchanged. A second review the same day corrected parts of
sections 2, 4 and 5; what it found is in section 6.

## 1. One look instead of three

Until now the Dashboard showed pitch twice, on two scales: a graph of the last 15 s (50 to 400 Hz) and, somewhere else,
a meter (50 to 320 Hz). Resonance had a meter only; its line was on another tab. "How was it" and "how is it now" were
two places to look at.

"Line + meter" ([LineMeterRows.jsx](../src/components/LineMeterRows.jsx)) gives each cue one row: the 15 s line runs
straight into the vertical meter at its right end.

- **One scale per row.** `LINE_AXES` (pitch 50 to 400 Hz, logarithmic; resonance -1.0 to 2.2 u) serves the line and the
  meter, and `lineMeterPad` gives both the same two ends in pixels, so a value stands at the same height in both
  (test: every band edge at seven heights, within 0.01 px).
- **What the two say.** Pitch: the line is each moment, the meter the 1.5 s level that the target judges, so for about a
  second after a jump they stand apart; the caption and the "i" say so. Resonance: both are the same reading. The words, states, hold and trail rules are those of the twin meters, from one place
  ([useCueRows.js](../src/components/useCueRows.js)).
- **Nothing moves.** The header row has a fixed height, and every number and word a reserved place (the "st" of the
  steadiness and the note's name only since section 6).
- **The old layout stays.** Settings > Practice display > Layout: "Line + meter" (default) or "Two meters"
  (`syrinx_layout` in localStorage). The "Pitch & Resonance" tab stays too.

## 2. The colour of the pitch line, and what the words say

The line was coloured by the level alone, so right after a change of voice it was green outside the band and red inside
it. Now (`pitchLineStatus`): green only where the level and the moment are both on target, red only where both are off it,
neutral where they differ. The number on the Pitch & Resonance tab shows the moment, not the level, and follows the same
rule.

The Dashboard's number, marker, word and read-aloud line show the level. They judge it too, except while the moment is
already past the band on its other side (`pitchReadoutStatus`): then they judge nothing until the level has followed,
because "↑ higher" beside a voice that has just gone above the band is advice in the wrong direction. A value is judged as
it reads, in whole Hz: "165 Hz" is on target whether the level is 164.6 or 165.4.

**Below the masculine band** (user decision of 2026-12-21) a voice is neither on nor off target: the number, the marker,
the line and History's trace are neutral, the word is "deeper than typical men" ("very deep" where that does not fit), and
the read-aloud line says the same. The time there is not counted as on target, and is not called wrong: a low on-target
figure with a masculine goal is neutral in History too. Above the feminine band nothing changed.

The saved on-target time still uses the level alone, unrounded.

## 3. One resonance line

The learned amber line is a switch in Settings > Experimental, off by default. Off, its worker does not run and nothing of
it is downloaded. On, it is drawn as the network gives it; the pull toward the app's own line is gone.

## 4. The microphone notice

"Quiet sounds are being cut out" ([MicNotice.jsx](../src/components/MicNotice.jsx)) shows on every tab while the capture
check (`micCut`) says something in front of the app removes noise. It stands in the page's header in the place of the
title and is as tall as it (50 px), so nothing moves when it comes or goes. It only warns. Its sheet can stay open when the
fault is over, so the sheet's title is "When quiet sounds are cut out" and only its status line says which it is.

The steps behind "How to fix" were read on the makers' own pages on 2026-12-21:

| card | what the maker's page says | page |
|---|---|---|
| Windows | Settings > System > Sound; under Input, select a microphone to see its properties | support.microsoft.com, "Fix microphone problems" |
| Windows | on the device's page, set "Audio enhancements" to Off (the page describes it for an output device) | support.microsoft.com, "Fix sound or audio problems in Windows" |
| Windows, older look | Additional device properties: Enhancements tab, disable all; or Advanced tab, clear "Enable audio enhancements" | support.microsoft.com, "Disable audio enhancements" |
| Mac | while an app uses the microphone: Video icon in the menu bar > Mic Mode > Standard / Voice Isolation / Wide Spectrum; the choices depend on the app | support.apple.com, Mac User Guide, "Use Mic Modes on your Mac" |
| iPhone, iPad | Control Center > the app's controls > Mic Mode > Standard | support.apple.com, article 101993 |
| Audeze Maxwell 2 | the AINR button on the left ear cup steps through Low, High and Off | support.audeze.com, Maxwell 2 user guide |
| Logitech headsets | G HUB > Microphone > Device settings > Noise reduction (written for the G325; the page describes turning it on) | support.logi.com, G325 noise reduction |
| NVIDIA Broadcast | the microphone it makes is called "Microphone (NVIDIA Broadcast)" | nvidia.com, Broadcast app setup guide |

Not confirmed: the button of the first Audeze Maxwell; the word for Windows' switch on an input device's page (read for an
output device only); where a webcam's own software has its noise setting (no maker's page found, so the card names no place).
None of the steps was tried on a real device.

## 5. Checks

Built app, headless Chrome with public speech as its microphone, on a computer near 100 % load.

**Nothing moves.** Every box of the two rows, the heard-as panel, the practice dock and the tabs, compared every 100 ms
with its first place, limit 0.5 px: no move in 301 samples (a woman reading), 322 (a voice that switches, five window
sizes) and 352 (a deep voice with the microphone notice coming up), and in the smoke test's own watch at each size. The
same in Firefox 162 (306 and 296 samples). The cues went through starting, warming, settling, live, holding and idle.
These were boxes, not every word inside them: two words did move (section 6).

**Main-thread CPU** (`scripts/main-thread/mt-cpu.mjs`, 20 s traced after 20 s of warm-up, heard-as panel off, a woman and a man in turn; "before"
is the build this branch started from; ms per second of audio, median of n = 3 interleaved runs):

| size | before | two meters | line + meter | line + meter against two meters (median of pairs) |
|---|---|---|---|---|
| 448 x 890 | 176 | 171 | 175 | +2 % (-5, +2, +17) |
| 1280 x 800 | 166 | 167 | 179 | +7 % (-8, +7, +17) |
| 1920 x 1080 | 160 | 167 | 177 | +8 % (+6, +8, +11) |

The limit set beforehand was +15 %. It is met by the medians; single pairs spread from -8 to +17 % on the busy computer.
Two things keep the second graph cheap: both canvases redraw in one animation frame, and the resonance graph skips
frames in which its line would move by less than one pixel. With the panel on: not measured.

**The two meters are unchanged.** `scripts/main-thread/visual-check.mjs` against the commit before the layout: the cue
strip's values are the same in every one of the 240 ticks of each setup; the pitch graph differs only right of its end
(at most 0.073 % of its pixels), where the dot at "now" is no longer cut in half. (Compared before section 6, which changed
words and colours in both layouts, and the dot at the top and bottom.)

**Contrast on the row's background:** labels 6.2:1, the half-strength links of the pitch line 3.0:1 or more.

**Found on the way and fixed:** on phones the page itself could be scrolled into blank space (document 1005 px in an 890 px
window, 958 in 690), because the heard-as panel's screen-reader line had no positioned parent.

## 6. Second review, the same day

Found by a reviewer who had not built it, each fault seen again in the build before it was changed. Built app, headless
Chrome at 1280 x 800 unless another size is named, public speech.

| fault | before | now |
|---|---|---|
| goal masculine, a voice under 85 Hz (user decision, section 2) | 216 of 345 samples (10 a second) red, hollow, "↑ higher" | none; 203 neutral, "deeper than typical men" |
| goal feminine, a voice that switches: the word points away from the target | 16 of 353 samples, up to 0.7 s at a time | 2 of 364, 0.1 s each; 18 without a verdict |
| "165 Hz" red and green within one second (a level of 164.6, then 165.2) | judged unrounded | judged as it reads |
| the "st" of the steadiness | 18.3 px to the left at every pause | stays; the note's name has room for the widest of the five sharps |
| the dot at the top or bottom of the scale, both graphs | cut in half | whole |
| Windows contrast themes: chosen layout, chosen speed, open tab | not marked | in the theme's highlight colour |
| Windows contrast themes, light: words and lines in the graphs | light on white, unreadable | on the dark ground they are drawn for |
| "Start speaking to move the markers" after coming back from another tab in a pause | shown beside "121 Hz" | only while there was no voice since the microphone started |
| the help sheet once the fault is over | titled "Quiet sounds are being cut out" | "When quiet sounds are cut out" |
| "Save last minute" with nothing to save | a greyed button that pushed the switches onto two lines at 360 px (80 px) | not visible, its place kept; "Save 1 min" under 400 px; one line (44 px) |

The deep voice in both layouts at 14 sizes from 320 to 1920 px, words and places measured: the long words fit in "line +
meter" from 448 px on and in "Two meters" at 768 px; at the other sizes, and beside each other in low desktop windows, it is
"very deep". Nothing is cut off, with one exception: at 320 px in "Two meters" the word is 18 px wider than its place.

Each has a check that fails on the build before it (`training-direction-test`, `cue-strip-model-test`, `pitch-line-test`,
`cue-strip-wiring-test`, `mic-notice-test`, `row-header-test`; the smoke watches the "st" and the note, and looks at a light
contrast theme).

The words can still lag the line by a refresh or two (five a second): in four more runs of voices that switch, at 360 x 690,
448 x 890 (Firefox), 890 x 448 and 1280 x 800, the wrong way in 0, 3, 5 and 2 of about 400 samples, at most 0.3 s at a time.

`visual-check.mjs` against the build before this section: the two meters' values are the same in all 240 ticks with the goals
"more feminine" and "just exploring"; with "more masculine" 4 ticks differ, where a level of 155.48 Hz, shown as 155, is now on
target. The pitch graph differs in at most 0.030 % of its pixels: dot and line at the ends of the scale.

Main-thread CPU at 1280 x 800, panel off, four interleaved rounds: "line + meter" against the build before this section
+1 % (0, +1, +2, +11), against "two meters" +11 % (-5, +11, +11, +32). The medians stay under the +15 % limit, but on this
busy computer single pairs do not, so a quiet one still has to confirm it.

**Not changed:** the number is the median of the last 1.5 s of voice, so after a change of voice line and marker stand more
than 5 semitones apart for up to 1.0 s (30 to 71 of about 400 samples in the same runs), and "on target" can stay for up to
0.8 s after the line has left the band (6 to 19 samples): the target judges the level, never single moments, or the words
would flicker in ordinary speech. A restart of the level after a switch needs its own plan and measurement first. Sessions
saved before 2026-10-19 counted time under the band as on target and keep their green line there, as their figure says.

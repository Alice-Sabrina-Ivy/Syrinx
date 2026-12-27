# Syrinx

A free voice training toolkit that runs in your browser. It shows your pitch and resonance live from your microphone and keeps your practice sessions on your own device.

**[Open Syrinx](https://alice-sabrina-ivy.github.io/Syrinx/)**

The name comes from the syrinx, the vocal organ of songbirds, and from a Greek myth about transformation.

## Why it exists

Voice training is one of the most useful parts of transition, and one of the least well served by tools. The tools that exist each cover only part of it:

- **Pitch-only apps** track pitch and nothing else. Pitch matters, but it doesn't decide on its own how a voice is heard: resonance does much of the work, especially in the range where adult voices overlap in pitch.
- **Praat** is the standard tool for acoustic analysis, but it is built for phoneticians, not for practice.
- **Commercial coaching apps** are mostly subscription-based and closed-source.

Syrinx aims to give live feedback on more than pitch, for free, privately and with nothing to install.

The Exercises tab has nine short lessons: a warm-up and a cool-down, sliding and counting at your target pitch, moving your voice box, tongue and lips, and hearing your own voice brighter or darker before you try it. They give no scores. No voice teacher or speech therapist has checked them yet.

## Who it's for

Voice training in any direction. Each time you open it, Syrinx asks what you're aiming for (more feminine, more masculine, androgynous or in between, or just exploring) and sets its targets from your answer. It never assumes a direction.

- Trans and gender-diverse people training toward a more feminine, more masculine or more androgynous voice, including following voice changes on testosterone
- Voice coaches who want a free practice tool for clients between sessions
- Anyone working on their voice on purpose, such as singers and speakers

## Design principles

1. **Nothing to install.** No account, no sign-up: open the page, allow the microphone and start. The first visit loads up to about 60 MB of voice models and what runs them, 42 MB of it for "Likely heard as", which can be switched off in Settings; after that the browser keeps the models.
2. **Your voice stays on your device.** All audio analysis runs in your browser, and there is no server your voice could be sent to. Sessions are stored in your browser and leave it only if you export them. The app is served from GitHub Pages, and its voice models are downloaded from the project's own Hugging Face account. No analytics, no tracking.
3. **More than pitch, but only what can be measured.** Syrinx shows pitch and resonance today. A cue is added only after it has been tested on public speech recordings, and [what is known to be wrong with it](#what-draws-the-lines-and-where-they-fail) is written down. Vocal weight and clarity are not shown, because no measure for them has held up in such a test yet.
4. **Simple first.** The Dashboard shows a few cues you can read at a glance. Experimental features are labelled as experimental, and the research view (the Resonance lab) stays hidden unless you turn it on in Settings.
5. **Phones first.** Most people practise on their phones, so every layout is checked at phone sizes too.

## What draws the lines, and where they fail

Two small neural networks made for Syrinx draw the pitch line and the resonance line. They run in your browser, like everything else. If one can't be loaded, or your device can't keep up, the earlier method draws that line instead; Settings, under "Experimental", says which one is drawing and lets you choose.

Both are new. On December 26, 2026 they were checked once, mostly on recordings of people nobody had looked at before. They were better than the earlier methods for women and for men, but each missed some of the limits set beforehand ([result](measurements/closed-check-2026-12-26.md)):

- **Pitch.** The gain is largest in hard sound: through simulated bad microphones the line is right 94 / 90 % of the time (women / men; before 81 / 59 %). In clean, ordinary speech it is right 97 / 97 % (96 / 93 %). There women also get a few more wrong values than before (2.1 instead of 1.5 %), and the line breaks off for a moment more often (47 / 45 instead of 28 / 20 times a minute, the voice's own short pauses among them).
- **Resonance.** When a voice was made brighter or darker by a known amount, the marker was off by 5.2 / 4.7 %; the earlier one by 8.8 / 8.5 %.

Known faults of the pitch line:

- In creaky voice it is often wrong or has holes, and sometimes it is an octave too low. In slow, uneven creak it is wrong 67 / 49 % of the time (women / men).
- It follows any voice it hears, not only yours. A much quieter one is drawn grey at first. Use headphones for videos.
- Some music, animals and other people's laughter can draw a line, also above 400 Hz. A filter hides fans, hum and most room noise, and sometimes part of a long, soft or creaky note with them.
- If you hum with your mouth closed from the start, the line mostly stays while the hum is about as loud as your voice. A hum that is clearly softer (about 10 dB or more) often loses most or all of its line, more often for women.
- After you stop speaking, noise can still show for about 2 s, and longer if a fan or somebody else's hum goes on at the pitch of a note you held.

Known faults of the resonance line:

- A small change looks smaller than it is and takes a few seconds to show. Compare yourself with your own start on the same device; the place on the scale is only an estimate.
- It needs running speech. One held or sung vowel can mislead it.
- Thin, soft or very high voices often get only a rough value, drawn pale with "rough reading" beside it, or none. In one word said again and again rough values were off by 16.7 / 10.7 % (women / men), a little more than the marker of the version before (15.3 / 9.0 %) and two and a half times / nearly twice as much as the network itself states; in eleven other kinds of voice by 6.6 / 5.6 %, where the version before was off by 9.5 / 12.6 %. (Between typical men's and women's voices lie about 15 %.) After a change of voice a rough value can stay near the voice before for about 10 s.
- It can't tell whose voice it hears.

Not tested: children's voices, and trans and nonbinary speakers as a group; no recordings of them could be used. How much work the networks are for a phone has not been measured. The measurements behind all this, failed ones included, are in [measurements/](measurements/).

## Roadmap

Ideas not built yet are in [ROADMAP.md](ROADMAP.md). The original plan from March 2026 is archived at [docs/archive/ARCHITECTURE-original-plan-2026-03.md](docs/archive/ARCHITECTURE-original-plan-2026-03.md).

## License

Syrinx is released under the [MIT License](LICENSE). Third-party libraries, models and data keep their own licences; see [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

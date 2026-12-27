# On a full computer the voice model rests first: not taken (2026-12-23)

Plan, limits and rule: [load-order-prereg-2026-12-23.md](load-order-prereg-2026-12-23.md), both committed before their runs.
A = the page as it is (when the pitch or the DSP worker is late, the resonance network stops first, then the pitch
network), B = the voice model of "Likely heard as" rests before them. Public read speech through Chrome's file microphone,
1280 x 800, all models in the cache, code of the day (A and B differ in the order alone).

**Result: NOTHING. The order stays (resonance network, pitch network), and the voice model never rests.** B kept
both networks running for longer, as hoped, but in women's speech the pitch line had more wrong points, far over the limit.

## One logical processor, 90 s, browser at idle priority (second plan)

"Both run" = share of the time in which both networks work. "Right" = points of the drawn pitch line within 10 % of the
truth. "Covered" = moments with a pitch that have a right point. "Late" = how far the drawn line is behind the sound.

| Pair | PC busy A / B | Both run A / B, % | Right A / B, % (n) | Covered A / B, % | Late A / B, ms | Stops A | Stops B | Voice model rests in B |
|---|---|---|---|---|---|---|---|---|
| women 1 | 73 / 70 | 81.7 / 100 | 99.4 / 99.5 (3,542 / 3,374) | 99.1 / 99.2 | 180 / 115 | resonance 1 | none | 0 % |
| women 2 | 59 / 63 | 79.3 / 100 | 99.6 / 99.6 (3,412 / 3,453) | 99.5 / 99.5 | 120 / 125 | resonance 1 | none | 17 % |
| women 3 | 86 / 86 | 12.7 / 80.6 | 84.9 / **57.2** (2,849 / 2,446) | 74.9 / 46.4 | 570 / 1,020 | resonance 3, pitch 1 | resonance 1 | 30 % |
| **women, all** | | 57.9 / 93.5 | 95.3 / **88.4** (9,803 / 9,273) | 91.2 / **81.3** | | | | |
| men 1 (says nothing: A stopped nothing) | 77 / 68 | 100 / 100 | 99.3 / 99.3 (3,020 / 3,028) | 99.7 / 99.7 | 240 / 130 | none | none | 0 % |
| men 2 | 84 / 80 | 63.1 / 100 | 91.1 / 97.6 (2,438 / 2,869) | 83.6 / 98.1 | 395 / 285 | resonance 1, pitch 1 | none | 49 % |
| men 3 | 88 / 83 | 61.4 / 100 | 61.1 / 52.9 (2,098 / 1,946) | 48.4 / 41.9 | 630 / 800 | resonance 2 | none | 0 % |

| Limit | Women | Men (pairs 2 and 3) |
|---|---|---|
| Both run: at least 10 points more in B | +35.6, holds | +37.8, holds |
| Right: at most 0.5 points less in B | **-6.9, fails** | +2.4, holds |
| Covered: at most 1 point less in B | **-10.0, fails** | +4.0, holds |

**The runs ended there.** One failed limit decides, so the repeat of the men's first pair and the two pairs with all
processors were not run. On two processors (60 s, one pair each) nothing was stopped in either arm and the voice model never rested;
right 97.7 / 98.8 % for women (n 2,175 / 2,198) and 99.6 / 99.5 % for men (2,059 / 2,032).

## How sure this is

Not very: the whole loss comes from the third pairs, when the PC was 83-88 % busy with other work and the browser, last in
line, got little of its one processor. There the line was wrong in both arms, mostly by time (0.6-1 s late and
uneven), and one pair per sound cannot tell the change from the moment. It fits a simple reading, though: stopping a network takes more
work away than resting the voice model, so when almost nothing is left A gets the pitch line back on time sooner.
Where the processor was enough for most of the work (women 1 and 2, men 2) B was as good or better in everything.
In women 1 and men 3 the voice model never rested in B, and no network stopped either: such differences are the moment's alone.

## The first plan's runs

Its browser had more priority than the rest of the PC's work: four runs on one processor (one pair per sound), A stopped
nothing in either, right 99.3-99.7 % (n 3,003-3,399). In the men's B run the voice model rested 20 % of the time and the
resonance network stopped once (both run 79.4 %). That run was not looked at before the second plan was committed. By the
first plan's own rule the change is not taken either.

## Open

What would help on such a computer is less work at once, not another order: for instance resting the voice model together with the
first network. That needs its own plan, and a computer kept full on purpose, so that both arms meet the same load.

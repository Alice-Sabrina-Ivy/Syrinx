# Voice Shaper: may the graphics chip do the network's work? Plan (2026-12-31)

**Written before any phone was measured.** On a desktop's chip the network needs about .03 s for a second of sound instead of .26 s, and the finished sound is the same (48 orders of 24 public sentences, at worst −120.9 dB apart). What a phone's chip does with it is not known. This plan says what a phone has to show before anything is built.

## What is measured

A test page, not part of the app, on the phone itself: one press, no microphone, no sound. Three public sentences (VCTK, 4, 4 and 8 s) through the app's own engine, twice on the processor and eight times on the chip, then once more after the page was in the background. It keeps the time of every order and of every piece, how long the chip takes to get ready, its limits, its errors, and how far its answer lies from the processor's.

The network file for the chip has the same numbers as the app's, laid out for chips with 8 storage buffers a program (the app's own needs 14).

## When it is built

All of these, on the phone that is tried:

1. No order fails and no value is not a number, in 24 orders.
2. The raw answer is at most −80 dB from the processor's in every order.
3. A piece of 48 frames takes at most 130 ms (middle, without the first round).
4. Both 4 s sentences are finished at least 1 s sooner than on the processor (middle, without the first round).
5. Getting ready, the first piece included, takes at most 5 s.

If one is missed, it is not built, and the processor goes on doing the work everywhere. Whether the chip outlives the background is noted; it decides nothing, since a lost chip is a case the app would have to stand anyway.

## What one phone cannot show

A good phone says nothing about cheap ones. If it is built, the page tries the chip on every device by itself before it is used, against the same limits (2 and 3), in a worker of its own that is ended at the first error (after a lost chip a second order hangs its worker for good). Only Chrome is listed for it; everybody else keeps today's way. A plan of its own comes before that.

The numbers of a person's own phone are named here only if that person agrees.

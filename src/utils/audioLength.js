// audioLength.js — for a recording that still has no length in the player (webmLength.js gives it to WebM): its slider is of no use until the
// sound has once played to its end. A jump far behind the end makes the browser look for it; then back to the start.
export function findLength(audio) {
  if (audio.duration !== Infinity) return;
  const back = () => {
    if (audio.duration === Infinity) return;
    audio.removeEventListener("durationchange", back);
    audio.currentTime = 0;
  };
  audio.addEventListener("durationchange", back);
  audio.currentTime = 1e7;
}

// startError.js — why the microphone did not start, in plain words. The browser's own ("Requested device not found") say nothing to most people; they
// stay for whatever is not known here.
const WORDS = {
  NotAllowedError: "Microphone access denied. Allow the microphone for this site, then try again.",
  NotFoundError: "No microphone found. Plug one in, then try again.",
  NotReadableError: "Another program is using the microphone. Close it, then try again.",
};
export const startErrorText = (err) => WORDS[err?.name] ?? (err?.message || "The microphone could not be started.");

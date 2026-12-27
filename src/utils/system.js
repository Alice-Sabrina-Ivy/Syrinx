// system.js — which system the browser says it runs on, to show its steps
// first (MicNotice.jsx): "windows" | "mac" | "ios" | null.

export function systemOf(nav = typeof navigator === "undefined" ? {} : navigator) {
  const says = `${nav.userAgentData?.platform ?? ""} ${nav.platform ?? ""} ${nav.userAgent ?? ""}`;
  // An iPad says it is a Mac; a Mac has no touch screen.
  if (/iPhone|iPad|iPod/.test(says) || (/Mac/.test(says) && nav.maxTouchPoints > 1)) return "ios";
  if (/Win/.test(says)) return "windows";
  return /Mac/.test(says) ? "mac" : null;
}

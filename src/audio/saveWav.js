/** Hands the user a WAV file of the last minute; nothing is sent anywhere. */
export function saveWav(buffer) {
  const d = new Date(), p = (n) => String(n).padStart(2, "0"), a = document.createElement("a"), url = URL.createObjectURL(new Blob([buffer], { type: "audio/wav" }));
  a.href = url; a.download = `syrinx-test-${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}.wav`;
  a.click(); setTimeout(() => URL.revokeObjectURL(url), 5000);
}

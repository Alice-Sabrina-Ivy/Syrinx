# speak.ps1 -- every line of <Dir>/list.tsv (id <TAB> text) read into <Dir>/wav/<Tag>/<id>.wav by a voice of Windows, never to the loudspeaker. 16 kHz, 16 bit, one channel
#   powershell -NoProfile -File speak.ps1 -Dir <dir> -Voice "Microsoft Zira Desktop" -Tag woman        (and "Microsoft David Desktop" man)
param([string]$Dir, [string]$Voice, [string]$Tag)
Add-Type -AssemblyName System.Speech
$out = Join-Path $Dir "wav\$Tag"; New-Item -ItemType Directory -Force $out | Out-Null
$s = New-Object System.Speech.Synthesis.SpeechSynthesizer; $s.SetOutputToNull(); $s.SelectVoice($Voice); $s.Rate = 0; $s.Volume = 100
$f = New-Object System.Speech.AudioFormat.SpeechAudioFormatInfo(16000, [System.Speech.AudioFormat.AudioBitsPerSample]::Sixteen, [System.Speech.AudioFormat.AudioChannel]::Mono); $n = 0
foreach ($l in [System.IO.File]::ReadAllLines((Join-Path $Dir "list.tsv"), [System.Text.Encoding]::UTF8)) {
  if (-not $l) { continue }; $id, $t = $l -split "`t"; $w = Join-Path $out "$id.wav"; if (Test-Path $w) { continue }
  $s.SetOutputToWaveFile($w, $f); $s.Speak($t); $s.SetOutputToNull(); $n++
}
$s.Dispose(); Write-Output "$Tag $n spoken"

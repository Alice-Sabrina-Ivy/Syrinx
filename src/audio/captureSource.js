// captureSource.js — Factory for the audio-capture stage of the pipeline.
//
// Exposes a single createCaptureSource(stream, opts) factory whose returned
// object presents a uniform interface regardless of which capture mechanism
// was selected:
//
//   - "audiocontext" (fallback — Firefox, or MSTP failing at start):
//       getUserMedia stream → MediaStreamAudioSourceNode → AudioWorkletNode
//       → MessageChannel → consumer (DSP / ML worker)
//
//   - "mstp" (production default where main-thread MSTP exists):
//       getUserMedia stream → MediaStreamTrackProcessor on main thread
//       → ReadableStream of AudioData → Float32Array → MessageChannel
//       → consumer (DSP / ML worker)
//       Worker-side MSTP isn't available on Chrome mobile (verified
//       Chrome 147 — typeof MediaStreamTrackProcessor === "undefined" in
//       worker globalScope). Firefox/Safari worker-MSTP support is
//       deferred (build-when-we-can-test work).
//
// The downstream message protocol is identical for both:
//   { buffer: ArrayBuffer (Float32 samples), contextTime: number (seconds),
//     sentAt: Date.now() when it was sent (loadControl.js) }
//
// `contextTime` semantics on each path:
//   - audiocontext: AudioContext.currentTime at the chunk's quantum,
//     converted to wall-clock via ctxCreatedAtEpochMs + contextTime*1000.
//   - mstp: track-time-of-latest-sample in seconds, converted via
//     trackStartedEpochMs + contextTime*1000 (derived from the first
//     AudioData's timestamp + duration vs wall arrival).
//
// Either way, the caller treats `audioOriginEpochMs` (returned from this
// factory) and `contextTime` (in chunk messages) the same way to compute
// audioCapturedEpochMs = audioOriginEpochMs + contextTime * 1000.

const isMSTPSupported = (() => {
  if (typeof MediaStreamTrackProcessor === "undefined") return false;
  if (typeof AudioData === "undefined") return false;
  return true;
})();

// A mic track that ends on its own — device unplugged, Bluetooth headset
// dropped, permission revoked — fires "ended" and stops producing audio,
// but nothing errors: the MSTP reader just reports done and the
// AudioWorklet keeps delivering silence, so the session sat "running"
// and "waiting for voice" forever. Both paths now route it to onError,
// whose existing handler stops the pipeline and shows the error. (A
// track.stop() by this page does NOT fire "ended".)
const TRACK_ENDED_MESSAGE =
  "microphone disconnected (the input device was unplugged, turned off, or access was revoked)";

// Pick the capture kind. forceKind overrides for diagnostic comparison
// (?capture=mstp / ?capture=audiocontext). Without an override, route to
// MSTP wherever the runtime supports it and fall back to AudioContext
// otherwise — Stage 3 routing decision per
// measurements/capture-path-routing-2026-05-05.md (MSTP delivers ~5×
// lower chunkArrival latency on both desktop and mobile Chrome with no
// DSP-accuracy regression). MSTP support is feature-detected, not UA-
// gated, so the routing degrades cleanly on Firefox / older Safari /
// any browser without main-thread MediaStreamTrackProcessor.
function pickKind(forceKind) {
  if (forceKind === "mstp") {
    if (!isMSTPSupported) {
      throw new Error("forceKind='mstp' but MediaStreamTrackProcessor / AudioData unavailable in this browser");
    }
    return "mstp";
  }
  if (forceKind === "audiocontext") return "audiocontext";
  if (forceKind != null) {
    throw new Error(`Unknown forceKind: ${forceKind}`);
  }
  return isMSTPSupported ? "mstp" : "audiocontext";
}

/**
 * Create a capture source. Returns a Promise resolving to:
 *
 *   {
 *     kind: "audiocontext" | "mstp",
 *     sampleRate: number,
 *     audioOriginEpochMs: number,   // for converting chunk contextTime → wall-clock
 *     audioCtx: AudioContext | null,// only on audiocontext path
 *     audioInfoExtra(): object,     // path-specific fields for setAudioInfo
 *     connectConsumer(): MessagePort,
 *     sound(): number,              // grows while sound comes (soundWatch.js)
 *     wake?(): void,                // audiocontext path: resume a context that something suspended
 *     close(): void,
 *   }
 *
 * Options:
 *   - stream: MediaStream from getUserMedia (caller owns it)
 *   - diag: bool — propagate diag flag to AudioWorklet/MSTP worker
 *   - chunkMs: number | null — override default chunk size (5..50)
 *   - latencyHint: string | number — for AudioContext constructor
 *   - sampleRate: number | null — request specific sample rate
 *   - forceKind: "mstp" | "audiocontext" | null — diag override
 *   - onInitAck(ack): callback when capture source's init-ack arrives
 *   - onError(err): callback when capture source surfaces an error —
 *     including the mic track ending mid-session (unplug, Bluetooth
 *     drop, permission revoke): where "track-ended" / "mstp-track-ended".
 *     Never called before the factory resolves: a failure during start
 *     rejects the returned promise instead.
 *   - onFallback({ kind, message }): called when the auto-routed MSTP path
 *     failed at start and the AudioContext path is tried instead (the
 *     returned source then carries `fallbackFrom` and its
 *     audioInfoExtra() a `captureFallback` field)
 *   - firstFrameTimeoutMs: MSTP first-frame timeout (default 5000; tests)
 */
export async function createCaptureSource(stream, opts = {}) {
  const kind = pickKind(opts.forceKind);
  if (kind !== "mstp") return await _createAudioContextSource(stream, opts);
  // ?capture=mstp measures the MSTP path itself: no fallback, fail loudly.
  if (opts.forceKind === "mstp") return await _createMstpSource(stream, opts);
  try {
    return await _createMstpSource(stream, opts);
  } catch (err) {
    // A track that ended (unplugged / revoked) is dead on either path.
    if (err?.message === TRACK_ENDED_MESSAGE) throw err;
    // pickKind() only feature-detects MSTP. A browser can expose the
    // constructor and still fail at runtime (constructor or getReader()
    // throws, the reader errors, AudioData.copyTo rejects the format, or
    // no frame arrives within the first-frame timeout) — that used to end
    // the start with an error. The MSTP attempt has released its reader
    // without stopping the track, so retry on the AudioContext path with
    // the SAME stream (no second permission prompt).
    const fallbackFrom = {
      kind: "mstp",
      message: String(err?.message || err),
    };
    opts.onFallback?.(fallbackFrom);
    const src = await _createAudioContextSource(stream, opts);
    const baseInfo = src.audioInfoExtra;
    return {
      ...src,
      fallbackFrom,
      audioInfoExtra() {
        return { ...baseInfo(), captureFallback: fallbackFrom };
      },
    };
  }
}

// reader.cancel() returns a promise that rejects if the stream already
// errored — never let that surface as an unhandled rejection.
function cancelQuietly(reader) {
  try {
    const p = reader.cancel();
    if (p && typeof p.catch === "function") p.catch(() => {});
  } catch { /* ignore */ }
}

function closeContextQuietly(audioCtx) {
  try {
    const p = audioCtx.close();
    if (p && typeof p.catch === "function") p.catch(() => {});
  } catch { /* ignore */ }
}

// ---------------------------------------------------------------------------
//  AudioContext + AudioWorklet path (Firefox; MSTP start-failure fallback)
// ---------------------------------------------------------------------------

async function _createAudioContextSource(stream, opts) {
  const ctxOpts = { latencyHint: opts.latencyHint ?? "balanced" };
  if (opts.sampleRate) ctxOpts.sampleRate = opts.sampleRate;
  const audioCtx = new AudioContext(ctxOpts);
  const ctxCreatedAtEpochMs = performance.timeOrigin + performance.now();

  // Setup failures (worklet fetch, node construction, a source/context
  // sample-rate mismatch) must not leave the context running: the caller
  // has no handle to it yet. close() rejects only on an already-closed
  // context, so swallow that.
  let workletNode, mediaSrc;
  try {
    await audioCtx.audioWorklet.addModule("capture-processor.js");
    workletNode = new AudioWorkletNode(audioCtx, "capture-processor");
  } catch (err) {
    closeContextQuietly(audioCtx);
    throw err;
  }
  const portIds = new Map(); // port2 handed out -> id in the worklet (disconnectConsumer)
  let nextPortId = 1;
  let soundCount = 0;

  // Worklet message handling — init-ack and error surfaces. The
  // addEventListener pattern (vs onmessage) requires explicit start().
  workletNode.port.addEventListener("message", (e) => {
    const msg = e.data;
    if (!msg || !msg.type) return;
    if (msg.type === "worklet-init-ack") {
      // Re-shape the ack into a kind-agnostic payload so the overlay's
      // status.capture field has consistent shape across paths.
      opts.onInitAck?.({
        kind: "audiocontext",
        diag: msg.diag,
        chunkSize: msg.chunkSize,
        chunkMs: msg.chunkMs,
        sampleRate: msg.sampleRate,
      });
    } else if (msg.type === "sound") {
      soundCount++;
    } else if (msg.type === "worklet-error") {
      opts.onError?.({ where: msg.where, message: msg.message, stack: msg.stack });
    }
  });
  workletNode.port.start();
  workletNode.port.postMessage({
    type: "init",
    diag: !!opts.diag,
    ...(opts.chunkMs != null ? { chunkMs: opts.chunkMs } : {}),
  });

  try {
    // Connect mic source to worklet.
    mediaSrc = audioCtx.createMediaStreamSource(stream);
    mediaSrc.connect(workletNode);

    // Connect worklet to destination via a muted gain node. Without this,
    // the browser may stop calling process() on the AudioWorklet because
    // its output isn't consumed (no path to destination). Per spec, the
    // UA may skip processing for nodes whose output isn't reachable.
    const muteNode = audioCtx.createGain();
    muteNode.gain.value = 0;
    workletNode.connect(muteNode);
    muteNode.connect(audioCtx.destination);
  } catch (err) {
    try { mediaSrc?.disconnect(); } catch { /* ignore */ }
    try { workletNode.disconnect(); } catch { /* ignore */ }
    closeContextQuietly(audioCtx);
    throw err;
  }

  // Mic track ending on its own (see TRACK_ENDED_MESSAGE). Reported once;
  // listeners removed in close().
  const tracks = stream.getAudioTracks();
  let closed = false;
  let endedReported = false;
  const onTrackEnded = () => {
    if (closed || endedReported) return;
    endedReported = true;
    opts.onError?.({ where: "track-ended", message: TRACK_ENDED_MESSAGE });
  };
  for (const t of tracks) t.addEventListener("ended", onTrackEnded);
  // A track that ended before the listener existed (unplugged or revoked
  // while addModule was fetching the worklet) never fires "ended" again —
  // the source node would feed silence forever behind a "running" UI.
  // Fail the start instead, as the MSTP path does before its first frame.
  if (tracks.length === 0 || tracks.some((t) => t.readyState === "ended")) {
    closed = true;
    for (const t of tracks) t.removeEventListener("ended", onTrackEnded);
    try { mediaSrc.disconnect(); } catch { /* ignore */ }
    try { workletNode.disconnect(); } catch { /* ignore */ }
    try { audioCtx.close(); } catch { /* ignore */ }
    throw new Error(TRACK_ENDED_MESSAGE);
  }

  // A context created outside a user-activation window (strict autoplay
  // configs; activation expiring during the multi-second getUserMedia
  // prompt) starts "suspended" and never calls process() — no chunks, no
  // error, and unlike the MSTP path there is no first-frame timeout to
  // catch it. Resume explicitly; a rejected resume surfaces via onError
  // instead of a silently dead pipeline.
  if (audioCtx.state === "suspended") {
    try {
      await audioCtx.resume();
    } catch (err) {
      opts.onError?.({ where: "audiocontext-resume", message: String(err?.message || err) });
    }
  }
  // Suspended later (a phone call, another program, the system): no chunk and
  // no error either. Ask for it back at once; the page asks again while no
  // sound comes (soundWatch.js).
  const wake = () => {
    if (closed || audioCtx.state === "running" || audioCtx.state === "closed") return;
    try { audioCtx.resume()?.catch?.(() => {}); } catch { /* not now */ }
  };
  audioCtx.onstatechange = wake;

  return {
    kind: "audiocontext",
    sampleRate: audioCtx.sampleRate,
    audioOriginEpochMs: ctxCreatedAtEpochMs,
    audioCtx,
    audioInfoExtra() {
      return {
        baseLatencySec: audioCtx.baseLatency ?? null,
        outputLatencySec: audioCtx.outputLatency ?? null,
        ctxCreatedAtEpochMs,
        ctxLatencyHint: ctxOpts.latencyHint,
        audioWorkletSupported: true,
      };
    },
    connectConsumer() {
      // Direct MessagePort between AudioWorklet and a consumer (DSP / ML
      // worker), so audio chunks bypass the main thread entirely. The
      // worklet broadcasts each chunk to all registered ports.
      const channel = new MessageChannel();
      const id = nextPortId++;
      portIds.set(channel.port2, id);
      workletNode.port.postMessage(
        { type: "port", port: channel.port1, id },
        [channel.port1],
      );
      return channel.port2;
    },
    sound: () => soundCount,
    wake,
    // Stop sending chunks to a consumer (the port connectConsumer returned,
    // even after it was transferred to a worker): the worklet drops it from
    // its broadcast list. Used when the gender worker is switched off (Settings' "Likely heard as" switch).
    disconnectConsumer(port) {
      const id = portIds.get(port);
      if (id === undefined) return false;
      portIds.delete(port);
      try { workletNode.port.postMessage({ type: "removePort", id }); } catch { /* closed */ }
      return true;
    },
    close() {
      closed = true;
      audioCtx.onstatechange = null;
      for (const t of tracks) t.removeEventListener("ended", onTrackEnded);
      try { mediaSrc.disconnect(); } catch { /* ignore */ }
      try { workletNode.disconnect(); } catch { /* ignore */ }
      try { audioCtx.close(); } catch { /* ignore */ }
    },
  };
}

// ---------------------------------------------------------------------------
//  MediaStreamTrackProcessor + main-thread reader path
// ---------------------------------------------------------------------------
//
// Reads AudioData frames from the MSTP's ReadableStream on the main
// thread, copies channel-0 samples into a Float32 ring, emits chunkMs-
// sized chunks via MessageChannel to each consumer port. The DSP / ML
// workers are unaffected — they receive the same {buffer, contextTime}
// message shape as on the AudioWorklet path.
//
// Why main-thread (not worker): Chrome 147 mobile doesn't expose
// MediaStreamTrackProcessor in worker globalScope. The user-plan's
// "single worker code path" assumed otherwise; verified false at
// runtime. Long-session drift behavior under main-thread MSTP is a
// known unknown — measured at Stage 2.5.

async function _createMstpSource(stream, opts) {
  const tracks = stream.getAudioTracks();
  if (tracks.length === 0) throw new Error("MSTP path: stream has no audio track");
  const track = tracks[0];

  const processor = new MediaStreamTrackProcessor({ track });
  const reader = processor.readable.getReader();

  const chunkMs = opts.chunkMs ?? 25;
  const consumerPorts = [];
  const ownPorts = new Map(); // port2 handed out -> our port1 (disconnectConsumer)
  let chunkSize = 0;
  let pendingBuffer = null;
  let pendingFill = 0;
  let trackStartedEpochMs = null;
  let lastFrameEndUs = 0;
  let lastFrameSampleRate = 0;
  let stopped = false;
  let soundCount = 0;
  // True once the first frame has been copied and readyPromise resolved.
  // Until then every failure rejects readyPromise (the factory's caller —
  // createCaptureSource — may still fall back to the AudioContext path)
  // and onError is not called: the pipeline's onError tears the session
  // down, stopping the very stream the fallback needs.
  let isReady = false;

  // Resolved by the read loop on first frame, with the values the
  // factory needs (sampleRate, audioOriginEpochMs, etc.). The factory's
  // outer await blocks on this so the caller gets a fully-initialized
  // source handle.
  let resolveReady, rejectReady;
  const readyPromise = new Promise((res, rej) => { resolveReady = res; rejectReady = rej; });

  // Mic track ending on its own (see TRACK_ENDED_MESSAGE): surfaces from
  // the read loop (done:true while not stopped) and/or the track's
  // "ended" event — reported once. Before the first frame the factory is
  // still awaiting readyPromise, so reject that (start() reports it)
  // instead of calling onError mid-construction.
  let endedReported = false;
  const reportTrackEnded = (where) => {
    if (stopped || endedReported) return;
    endedReported = true;
    if (!isReady) {
      rejectReady(new Error(TRACK_ENDED_MESSAGE));
      return;
    }
    opts.onError?.({ where, message: TRACK_ENDED_MESSAGE });
  };
  const onTrackEnded = () => reportTrackEnded("track-ended");
  track.addEventListener("ended", onTrackEnded);

  // Read loop — async IIFE so it doesn't block the factory's resolution.
  // Each `await reader.read()` yields to the event loop, so React renders
  // and other main-thread work can interleave between frames.
  (async () => {
    try {
      while (!stopped) {
        const { value: frame, done } = await reader.read();
        // A read that resolves after a failed start (first-frame timeout)
        // must not fire onInitAck for a path that is no longer in use.
        if (stopped) {
          try { frame?.close(); } catch { /* ignore */ }
          return;
        }
        if (done) {
          // close() cancels the reader with stopped=true (silent);
          // otherwise the stream ended because the track did — unless the
          // track is still live: a stream the browser closed on its own
          // before the first frame is an MSTP failure, so reject with an
          // ordinary error and let createCaptureSource fall back.
          if (!isReady && track.readyState !== "ended") {
            rejectReady(new Error("MSTP stream closed before the first frame"));
            return;
          }
          reportTrackEnded("mstp-track-ended");
          return;
        }
        const wallMs = performance.timeOrigin + performance.now();

        if (trackStartedEpochMs === null) {
          // First frame: derive the audio-time origin and chunk geometry.
          // trackStartedEpochMs ≈ wall when audio time = 0, computed as
          // wall_now − end-of-frame audio time. The end of THIS frame is
          // the most recently captured sample, ~now in wall time.
          trackStartedEpochMs = wallMs - (frame.timestamp + frame.duration) / 1000;
          chunkSize = Math.floor((frame.sampleRate * chunkMs) / 1000);
          // 3× chunkSize headroom — a single AudioData frame can be
          // larger than chunkSize (40 ms hw frame vs 25 ms chunk default).
          const headroom = Math.max(chunkSize * 3, frame.numberOfFrames * 2);
          pendingBuffer = new Float32Array(headroom);
        }

        // Copy plane 0 (channel 0) as f32-planar. AudioData converts
        // formats on the fly; source could be s16/u8/etc.
        const frames = frame.numberOfFrames;
        if (pendingFill + frames > pendingBuffer.length) {
          const newBuf = new Float32Array((pendingFill + frames) * 2);
          newBuf.set(pendingBuffer.subarray(0, pendingFill));
          pendingBuffer = newBuf;
        }
        try {
          frame.copyTo(pendingBuffer.subarray(pendingFill, pendingFill + frames), {
            planeIndex: 0,
            format: "f32-planar",
          });
        } catch (err) {
          try { frame.close(); } catch { /* ignore */ }
          if (!isReady) {
            // copyTo rejecting the first frame (e.g. a format this
            // browser cannot convert) is a start failure.
            rejectReady(err);
            return;
          }
          opts.onError?.({
            where: "audioData.copyTo",
            message: err && err.message ? err.message : String(err),
            stack: err && err.stack ? err.stack : null,
          });
          return;
        }
        pendingFill += frames;
        soundCount++;
        lastFrameEndUs = frame.timestamp + frame.duration;
        lastFrameSampleRate = frame.sampleRate;

        if (!isReady) {
          // Resolve only after the first frame copied cleanly, so a
          // copyTo failure above still counts as a start failure.
          isReady = true;
          resolveReady({
            sampleRate: frame.sampleRate,
            chunkSize,
            chunkMs,
            trackStartedEpochMs,
            frameDurationMs: frame.duration / 1000,
            channels: frame.numberOfChannels,
            format: frame.format,
          });

          opts.onInitAck?.({
            kind: "mstp",
            diag: !!opts.diag,
            chunkSize,
            chunkMs,
            sampleRate: frame.sampleRate,
            frameDurationMs: frame.duration / 1000,
            channels: frame.numberOfChannels,
            format: frame.format,
          });
        }
        try { frame.close(); } catch { /* ignore */ }

        // Emit chunks while the buffer has at least chunkSize samples
        // AND there's a consumer to send to. If consumerPorts is empty
        // (e.g. caller hasn't called connectConsumer yet), accumulate
        // and let the next frame's emission catch up.
        while (pendingFill >= chunkSize && consumerPorts.length > 0) {
          const remainingAfterEmit = pendingFill - chunkSize;
          const remainingDurationUs = (remainingAfterEmit / lastFrameSampleRate) * 1e6;
          const contextTimeSec = (lastFrameEndUs - remainingDurationUs) / 1e6;
          const sentAt = Date.now();

          // Each consumer needs its own ArrayBuffer (transfer detaches),
          // so allocate per consumer per chunk.
          for (let i = 0; i < consumerPorts.length; i++) {
            const out = new Float32Array(chunkSize);
            out.set(pendingBuffer.subarray(0, chunkSize));
            try {
              consumerPorts[i].postMessage(
                { buffer: out.buffer, contextTime: contextTimeSec, sentAt },
                [out.buffer],
              );
            } catch {
              // Port may have been closed; ignore. Cleanup of dead
              // ports happens in close() (terminating workers releases
              // their port refs).
            }
          }
          pendingBuffer.copyWithin(0, chunkSize, pendingFill);
          pendingFill -= chunkSize;
        }
      }
    } catch (err) {
      if (stopped) return;
      if (!isReady) {
        rejectReady(err);
        return;
      }
      opts.onError?.({
        where: "mstp-read-loop",
        message: err && err.message ? err.message : String(err),
        stack: err && err.stack ? err.stack : null,
      });
    }
  })();

  // Wait for first AudioData → readyPromise resolves with metadata. 5 s
  // timeout in case the track silently fails to produce data. On timeout
  // (or any other readyPromise rejection) the read-loop IIFE above is still
  // running with stopped=false and has no caller-reachable handle — clean
  // it up here so a no-frames failure doesn't leak the reader.
  // The track is NOT stopped here: createCaptureSource retries the same
  // stream on the AudioContext path.
  const timeoutMs = opts.firstFrameTimeoutMs ?? 5000;
  let timer = null;
  let ready;
  try {
    ready = await Promise.race([
      readyPromise,
      new Promise((_, rej) => {
        timer = setTimeout(
          () => rej(new Error(`MSTP first-frame timeout (${timeoutMs / 1000}s)`)),
          timeoutMs,
        );
      }),
    ]);
  } catch (err) {
    stopped = true;
    track.removeEventListener("ended", onTrackEnded);
    cancelQuietly(reader);
    throw err;
  } finally {
    clearTimeout(timer);
  }

  return {
    kind: "mstp",
    sampleRate: ready.sampleRate,
    audioOriginEpochMs: ready.trackStartedEpochMs,
    audioCtx: null,
    audioInfoExtra() {
      return {
        baseLatencySec: null,
        outputLatencySec: null,
        ctxCreatedAtEpochMs: ready.trackStartedEpochMs,
        ctxLatencyHint: null,
        // audioWorkletSupported intentionally omitted on this path;
        // overlay guards on `!== undefined`.
        mstpFrameDurationMs: ready.frameDurationMs,
        mstpFormat: ready.format,
        mstpChannels: ready.channels,
      };
    },
    connectConsumer() {
      // Reader runs on this thread, so we just keep port1 in our
      // consumerPorts array and post outbound. Port2 goes to the worker
      // (caller transfers via worker.postMessage(..., [port2])).
      const channel = new MessageChannel();
      consumerPorts.push(channel.port1);
      ownPorts.set(channel.port2, channel.port1);
      return channel.port2;
    },
    sound: () => soundCount,
    // Stop sending chunks to a consumer (see the AudioWorklet path).
    disconnectConsumer(port) {
      const own = ownPorts.get(port);
      if (!own) return false;
      ownPorts.delete(port);
      const i = consumerPorts.indexOf(own);
      if (i >= 0) consumerPorts.splice(i, 1);
      try { own.close(); } catch { /* closed */ }
      return true;
    },
    close() {
      stopped = true;
      track.removeEventListener("ended", onTrackEnded);
      cancelQuietly(reader);
      try { track.stop(); } catch { /* ignore */ }
      consumerPorts.length = 0;
    },
  };
}

"use client";

import { analyzeMemory, saveMemory } from "./actions";
import { useTransition, useRef, useCallback, useState, useMemo, useEffect } from "react";
import type { ExtractionResult } from "@/lib/types";

/* ── Geolocation Hook ── */
function useGeolocation() {
  const [coords, setCoords] = useState<{ latitude: number; longitude: number } | null>(null);
  const [locationName, setLocationName] = useState<string | null>(null);
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [errorReason, setErrorReason] = useState<string | null>(null);
  const requestedRef = useRef(false);

  const requestLocation = useCallback(() => {
    if (typeof window === "undefined") return;
    if (requestedRef.current && status === "success") return; // already acquired
    if (!navigator.geolocation) {
      setStatus("error");
      setErrorReason("Geolocation not supported");
      return;
    }
    requestedRef.current = true;
    setStatus("loading");
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;
        setCoords({ latitude, longitude });
        setStatus("success");
        try {
          const res = await fetch(
            `https://nominatim.openstreetmap.org/reverse?lat=${latitude}&lon=${longitude}&format=json&accept-language=ja`
          );
          const data = await res.json();
          if (data.address) {
            const parts = [
              data.address.city || data.address.town || data.address.village,
              data.address.suburb || data.address.neighbourhood,
            ].filter(Boolean);
            setLocationName(parts.join(" ") || data.display_name?.split(",").slice(0, 2).join(",") || null);
          }
        } catch {
          // Geocoding failed silently — coords are still available
        }
      },
      (err) => {
        setStatus("error");
        setErrorReason(
          err.code === 1 ? "Permission denied" :
          err.code === 2 ? "Position unavailable" :
          "Timeout"
        );
      },
      { enableHighAccuracy: false, timeout: 15000, maximumAge: 300000 }
    );
  }, [status]);

  return { coords, locationName, status, errorReason, requestLocation };
}

/* ── Ambient Background ── */
function AmbientBackground({ state }: { state: string }) {
  const nodes = useMemo(
    () =>
      Array.from({ length: 12 }, (_, i) => ({
        id: i,
        left: `${8 + ((i * 37) % 84)}%`,
        size: 2 + (i % 3),
        duration: 12 + (i % 5) * 4,
        delay: i * 1.8,
      })),
    []
  );

  return (
    <>
      <div className="add-bg" data-state={state}>
        <div className="orb orb-1" />
        <div className="orb orb-2" />
        <div className="orb orb-3" />
        {nodes.map((n) => (
          <div
            key={n.id}
            className="node"
            style={{
              left: n.left,
              bottom: "-4px",
              width: n.size,
              height: n.size,
              animationDuration: `${n.duration}s`,
              animationDelay: `${n.delay}s`,
            }}
          />
        ))}
      </div>
      <div className="add-grid" />
    </>
  );
}

function useDeepgramRecorder() {
  const [isListening, setIsListening] = useState(false);
  const [duration, setDuration] = useState(0);
  const wsRef = useRef<WebSocket | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const onTranscriptRef = useRef<(text: string) => void>(() => {});
  const onInterimRef = useRef<(text: string) => void>(() => {});

  function stopRecording() {
    if (timerRef.current) { clearInterval(timerRef.current); timerRef.current = null; }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") mediaRecorderRef.current.stop();
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) wsRef.current.close();
    if (streamRef.current) { streamRef.current.getTracks().forEach((t) => t.stop()); streamRef.current = null; }
    mediaRecorderRef.current = null;
    wsRef.current = null;
    setIsListening(false);
    setDuration(0);
    onInterimRef.current("");
  }

  async function startRecording() {
    try {
      const res = await fetch("/api/deepgram");
      const { apiKey } = await res.json();
      if (!apiKey) throw new Error("No API key");
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { channelCount: 1, sampleRate: 16000, echoCancellation: true, noiseSuppression: true },
      });
      streamRef.current = stream;
      const ws = new WebSocket(
        `wss://api.deepgram.com/v1/listen?` + new URLSearchParams({
          model: "nova-3", language: "multi", smart_format: "true",
          interim_results: "true", utterance_end_ms: "1500", vad_events: "true", punctuate: "true",
        }),
        ["token", apiKey]
      );
      wsRef.current = ws;
      ws.onopen = () => {
        setIsListening(true); setDuration(0);
        timerRef.current = setInterval(() => setDuration((d) => d + 1), 1000);
        const recorder = new MediaRecorder(stream, { mimeType: "audio/webm;codecs=opus" });
        mediaRecorderRef.current = recorder;
        recorder.ondataavailable = (e) => { if (e.data.size > 0 && ws.readyState === WebSocket.OPEN) ws.send(e.data); };
        recorder.start(100);
      };
      ws.onmessage = (event) => {
        const data = JSON.parse(event.data);
        if (data.type === "Results" && data.channel?.alternatives?.[0]) {
          const transcript = data.channel.alternatives[0].transcript;
          if (!transcript) return;
          if (data.is_final) { onTranscriptRef.current(transcript); onInterimRef.current(""); }
          else onInterimRef.current(transcript);
        }
      };
      ws.onerror = () => stopRecording();
      ws.onclose = () => stopRecording();
    } catch { stopRecording(); }
  }

  function toggle() { if (isListening) stopRecording(); else startRecording(); }
  const formatDuration = (s: number) => `${Math.floor(s / 60)}:${(s % 60).toString().padStart(2, "0")}`;
  return { isListening, duration, toggle, formatDuration, stopRecording, onTranscriptRef, onInterimRef };
}

export default function AddMemoryPage() {
  const [isAnalyzing, startAnalyzing] = useTransition();
  const [isSaving, startSaving] = useTransition();
  const [transcript, setTranscript] = useState("");
  const [interim, setInterim] = useState("");
  const [extraction, setExtraction] = useState<ExtractionResult | null>(null);
  const recorder = useDeepgramRecorder();
  const geo = useGeolocation();
  const transcriptRef = useRef(transcript);
  transcriptRef.current = transcript;

  recorder.onTranscriptRef.current = useCallback((text: string) => {
    setTranscript((prev) => (prev ? prev + " " + text : text));
  }, []);
  recorder.onInterimRef.current = useCallback((text: string) => {
    setInterim(text);
  }, []);

  const hasContent = transcript.trim().length > 0;

  function runAnalysis(text: string) {
    const formData = new FormData();
    formData.set("rawText", text);
    startAnalyzing(async () => {
      try {
        const result = await analyzeMemory(formData);
        setExtraction(result);
      } catch (e) {
        if (e instanceof Error) alert(e.message);
      }
    });
  }

  function handleStopAndAnalyze() {
    recorder.stopRecording();
    setTimeout(() => {
      const text = transcriptRef.current;
      if (text.trim()) runAnalysis(text);
    }, 100);
  }

  async function handleApprove() {
    if (!extraction) return;
    const formData = new FormData();
    formData.set("rawText", transcript);
    const d = new Date();
    const date = d.toLocaleDateString("sv-SE", { timeZone: "Asia/Tokyo" });
    const time = d.toLocaleTimeString("en-GB", { timeZone: "Asia/Tokyo", hour: "2-digit", minute: "2-digit", hour12: false });
    formData.set("timestamp", `${date}T${time}`);
    formData.set("location", geo.locationName || "");
    if (geo.coords) {
      formData.set("latitude", String(geo.coords.latitude));
      formData.set("longitude", String(geo.coords.longitude));
    }
    formData.set("extraction", JSON.stringify(extraction));
    startSaving(async () => {
      try {
        await saveMemory(formData);
      } catch (e) {
        if (e instanceof Error && !e.message.includes("NEXT_REDIRECT")) alert(e.message);
      }
    });
  }

  function handleReset() {
    setTranscript("");
    setInterim("");
    setExtraction(null);
  }

  const bgState = recorder.isListening
    ? "recording"
    : isAnalyzing
    ? "analyzing"
    : isSaving
    ? "analyzing"
    : "idle";

  return (
    <div className="flex flex-col items-center min-h-[calc(100dvh-10rem)] relative">
      <AmbientBackground state={bgState} />

      {/* Idle */}
      {!hasContent && !recorder.isListening && !isAnalyzing && !extraction && (
        <div className="flex-1 flex flex-col items-center justify-center w-full relative z-10 add-state-enter">
          <p className="text-sm text-muted mb-8">Tap to start speaking</p>
          <button
            type="button"
            onClick={() => { geo.requestLocation(); recorder.toggle(); }}
            className="w-20 h-20 rounded-full bg-accent hover:bg-accent/90 active:scale-95 flex items-center justify-center transition-all mic-glow"
          >
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/>
              <path d="M19 10v2a7 7 0 0 1-14 0v-2"/>
              <line x1="12" y1="19" x2="12" y2="23"/><line x1="8" y1="23" x2="16" y2="23"/>
            </svg>
          </button>
          <p className="text-xs text-muted mt-6 text-center max-w-[240px] leading-relaxed">
            Tell us about the person you met, what you discussed, and next steps
          </p>
        </div>
      )}

      {/* Recording */}
      {recorder.isListening && (
        <div className="flex-1 flex flex-col w-full relative z-10 add-state-enter">
          <div className="flex items-center justify-center gap-3 py-4">
            <button type="button" onClick={handleStopAndAnalyze}
              className="w-12 h-12 rounded-full border-2 border-destructive flex items-center justify-center hover:bg-destructive/10 active:scale-90 transition-all">
              <div className="w-4 h-4 rounded-sm bg-destructive" />
            </button>
            <div>
              <div className="text-destructive text-sm font-medium flex items-center gap-2">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inset-0 rounded-full bg-destructive opacity-75"/>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-destructive"/>
                </span>
                Recording
              </div>
              <div className="text-xs text-muted font-mono mt-0.5">{recorder.formatDuration(recorder.duration)}</div>
            </div>
          </div>

          <div className="flex-1 rounded-lg border border-border glass-card p-4 mt-2 overflow-y-auto max-h-[50vh]">
            {transcript ? (
              <p className="text-[15px] leading-relaxed whitespace-pre-wrap">
                {transcript}
                {interim && <span className="text-muted">{" "}{interim}</span>}
              </p>
            ) : interim ? (
              <p className="text-[15px] text-muted leading-relaxed">{interim}</p>
            ) : (
              <p className="text-sm text-muted text-center mt-8">Text will appear as you speak...</p>
            )}
          </div>
        </div>
      )}

      {/* Analyzing */}
      {isAnalyzing && (
        <div className="flex-1 flex flex-col items-center justify-center relative z-10 add-state-enter">
          <div className="relative mb-6">
            <div className="w-16 h-16 rounded-full border border-accent/30 flex items-center justify-center">
              <div className="w-10 h-10 rounded-full border border-accent/50 flex items-center justify-center animate-spin" style={{ animationDuration: "3s" }}>
                <div className="w-2 h-2 rounded-full bg-accent-light" />
              </div>
            </div>
            <div className="absolute inset-0 rounded-full animate-ping opacity-10 bg-accent" style={{ animationDuration: "2s" }} />
          </div>
          <p className="text-sm font-medium">AI is analyzing...</p>
          <p className="text-xs text-muted mt-1">Extracting summary, people, and next actions</p>
        </div>
      )}

      {/* Extraction Preview - approval step */}
      {extraction && !isSaving && (
        <div className="flex-1 flex flex-col w-full gap-3 relative z-10 add-state-enter">
          <div className="rounded-lg border border-border glass-card p-4">
            <h3 className="text-xs font-medium text-accent-light/70 uppercase tracking-wider mb-2">Summary</h3>
            <p className="text-[15px] leading-relaxed">{extraction.summary}</p>
          </div>

          {extraction.persons.length > 0 && (
            <div className="rounded-lg border border-border glass-card p-4">
              <h3 className="text-xs font-medium text-accent-light/70 uppercase tracking-wider mb-2">People</h3>
              <div className="space-y-2">
                {extraction.persons.map((p, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-full bg-accent/20 flex items-center justify-center text-xs font-medium text-accent">
                      {p.name ? p.name.charAt(0) : "?"}
                    </div>
                    <div className="flex-1 min-w-0">
                      {p.name ? (
                        <p className="text-sm font-medium">{p.name}</p>
                      ) : (
                        <input
                          type="text"
                          placeholder="Name"
                          autoFocus={i === 0}
                          className="text-sm font-medium bg-transparent border-b border-border focus:border-accent outline-none w-full py-0.5 placeholder:text-muted/50"
                          onBlur={(e) => {
                            const val = e.target.value.trim();
                            if (!val) return;
                            setExtraction((prev) => {
                              if (!prev) return prev;
                              const persons = [...prev.persons];
                              persons[i] = { ...persons[i], name: val };
                              return { ...prev, persons };
                            });
                          }}
                        />
                      )}
                      {(p.company || p.title) && (
                        <p className="text-xs text-muted">
                          {[p.title, p.company].filter(Boolean).join(" / ")}
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {extraction.topics.length > 0 && (
            <div className="rounded-lg border border-border glass-card p-4">
              <h3 className="text-xs font-medium text-accent-light/70 uppercase tracking-wider mb-2">Topics</h3>
              <div className="flex flex-wrap gap-1.5">
                {extraction.topics.map((t, i) => (
                  <span key={i} className="px-2 py-1 rounded-full bg-accent/10 text-accent text-xs">{t}</span>
                ))}
              </div>
            </div>
          )}

          {extraction.interests.length > 0 && (
            <div className="rounded-lg border border-border glass-card p-4">
              <h3 className="text-xs font-medium text-accent-light/70 uppercase tracking-wider mb-2">Their Interests</h3>
              <div className="flex flex-wrap gap-1.5">
                {extraction.interests.map((t, i) => (
                  <span key={i} className="px-2 py-1 rounded-full bg-green-500/10 text-green-400 text-xs">{t}</span>
                ))}
              </div>
            </div>
          )}

          <div className="rounded-lg border border-border glass-card p-4">
            <h3 className="text-xs font-medium text-accent-light/70 uppercase tracking-wider mb-2">Location</h3>
            {geo.status === "loading" ? (
              <p className="text-sm text-muted">Acquiring location...</p>
            ) : geo.locationName ? (
              <div className="flex items-center gap-2">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="text-accent shrink-0">
                  <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/>
                  <circle cx="12" cy="10" r="3"/>
                </svg>
                <p className="text-sm">{geo.locationName}</p>
              </div>
            ) : geo.coords ? (
              <div className="flex items-center gap-2">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="text-accent shrink-0">
                  <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/>
                  <circle cx="12" cy="10" r="3"/>
                </svg>
                <p className="text-sm text-muted">{geo.coords.latitude.toFixed(4)}, {geo.coords.longitude.toFixed(4)}</p>
              </div>
            ) : geo.status === "error" ? (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <p className="text-sm text-muted">Location unavailable</p>
                  <button type="button" onClick={geo.requestLocation} className="text-xs text-accent hover:text-accent/80 transition-colors">Retry</button>
                </div>
                {geo.errorReason === "Permission denied" && (
                  <p className="text-xs text-muted/60">Settings &gt; Chrome &gt; Location must be enabled</p>
                )}
              </div>
            ) : (
              <p className="text-sm text-muted">Location unavailable</p>
            )}
          </div>

          {extraction.nextAction && (
            <div className="rounded-lg border border-border glass-card p-4">
              <h3 className="text-xs font-medium text-accent-light/70 uppercase tracking-wider mb-2">Next Action</h3>
              <p className="text-sm">{extraction.nextAction}</p>
            </div>
          )}

          <div className="flex gap-2 mt-1">
            <button type="button" onClick={handleReset}
              className="px-4 py-2.5 rounded-lg border border-border bg-card text-sm text-muted hover:text-destructive hover:border-destructive/50 transition-colors">
              Retry
            </button>
            <button type="button" onClick={handleApprove} disabled={isSaving}
              className="flex-1 bg-accent text-white py-2.5 rounded-lg text-sm font-medium hover:bg-accent/90 active:scale-[0.98] transition-all disabled:opacity-40">
              Save
            </button>
          </div>
        </div>
      )}

      {/* Saving */}
      {isSaving && (
        <div className="flex-1 flex flex-col items-center justify-center relative z-10 add-state-enter">
          <div className="relative mb-6">
            <div className="w-16 h-16 rounded-full border border-accent/30 flex items-center justify-center">
              <div className="w-10 h-10 rounded-full border border-accent/50 flex items-center justify-center animate-spin" style={{ animationDuration: "3s" }}>
                <div className="w-2 h-2 rounded-full bg-accent-light" />
              </div>
            </div>
            <div className="absolute inset-0 rounded-full animate-ping opacity-10 bg-accent" style={{ animationDuration: "2s" }} />
          </div>
          <p className="text-sm font-medium">Saving to graph...</p>
          <p className="text-xs text-muted mt-1">Updating knowledge graph</p>
        </div>
      )}
    </div>
  );
}

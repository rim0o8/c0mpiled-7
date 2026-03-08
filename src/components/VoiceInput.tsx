"use client";

import { useState, useRef, useCallback, useEffect } from "react";

interface VoiceInputProps {
  onTranscript: (text: string) => void;
  onInterim?: (text: string) => void;
}

export default function VoiceInput({ onTranscript, onInterim }: VoiceInputProps) {
  const [isListening, setIsListening] = useState(false);
  const [duration, setDuration] = useState(0);
  const wsRef = useRef<WebSocket | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Clean up on unmount
  useEffect(() => {
    return () => {
      stopRecording();
    };
  }, []);

  function stopRecording() {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
      mediaRecorderRef.current.stop();
    }
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.close();
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    mediaRecorderRef.current = null;
    wsRef.current = null;
    setIsListening(false);
    setDuration(0);
    onInterim?.("");
  }

  const toggleListening = useCallback(async () => {
    if (isListening) {
      stopRecording();
      return;
    }

    try {
      // 1. Get API key from server
      const res = await fetch("/api/deepgram");
      const { apiKey } = await res.json();
      if (!apiKey) throw new Error("API key not available");

      // 2. Get microphone
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          channelCount: 1,
          sampleRate: 16000,
          echoCancellation: true,
          noiseSuppression: true,
        },
      });
      streamRef.current = stream;

      // 3. Connect to Deepgram WebSocket
      const ws = new WebSocket(
        `wss://api.deepgram.com/v1/listen?` +
          new URLSearchParams({
            model: "nova-3",
            language: "multi",
            smart_format: "true",
            interim_results: "true",
            utterance_end_ms: "1500",
            vad_events: "true",
            punctuate: "true",
          }),
        ["token", apiKey]
      );
      wsRef.current = ws;

      ws.onopen = () => {
        setIsListening(true);
        setDuration(0);
        timerRef.current = setInterval(() => {
          setDuration((d) => d + 1);
        }, 1000);

        // 4. Start MediaRecorder and send audio chunks
        const recorder = new MediaRecorder(stream, {
          mimeType: "audio/webm;codecs=opus",
        });
        mediaRecorderRef.current = recorder;

        recorder.ondataavailable = (event) => {
          if (event.data.size > 0 && ws.readyState === WebSocket.OPEN) {
            ws.send(event.data);
          }
        };

        recorder.start(100); // Send chunks every 100ms
      };

      ws.onmessage = (event) => {
        const data = JSON.parse(event.data);

        if (data.type === "Results" && data.channel?.alternatives?.[0]) {
          const alt = data.channel.alternatives[0];
          const transcript = alt.transcript;

          if (!transcript) return;

          if (data.is_final) {
            // Final result - append to textarea
            onTranscript(transcript);
            onInterim?.("");
          } else {
            // Interim result - show as preview
            onInterim?.(transcript);
          }
        }
      };

      ws.onerror = (err) => {
        console.error("Deepgram WebSocket error:", err);
        stopRecording();
      };

      ws.onclose = () => {
        stopRecording();
      };
    } catch (err) {
      console.error("Failed to start recording:", err);
      stopRecording();
    }
  }, [isListening, onTranscript, onInterim]);

  const formatDuration = (s: number) => {
    const min = Math.floor(s / 60);
    const sec = s % 60;
    return `${min}:${sec.toString().padStart(2, "0")}`;
  };

  return (
    <button
      type="button"
      onClick={toggleListening}
      className={`relative flex items-center gap-2 px-4 py-2 rounded-xl font-medium transition-all duration-200 ${
        isListening
          ? "bg-red-500/15 text-red-400 border border-red-500/30 shadow-lg shadow-red-500/10"
          : "glass text-muted hover:text-foreground glow-hover"
      }`}
    >
      {isListening && (
        <span className="absolute -top-1 -right-1 w-3 h-3">
          <span className="absolute inset-0 rounded-full bg-red-500 animate-ping opacity-50" />
          <span className="absolute inset-0 rounded-full bg-red-500" />
        </span>
      )}
      <svg
        width="16"
        height="16"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z" />
        <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
        <line x1="12" y1="19" x2="12" y2="23" />
        <line x1="8" y1="23" x2="16" y2="23" />
      </svg>
      <span className="text-sm">
        {isListening ? `Recording ${formatDuration(duration)}` : "Voice Input"}
      </span>
    </button>
  );
}

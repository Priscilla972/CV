import { useCallback, useEffect, useRef, useState } from "react";
import type { SupportedLanguage } from "../data/priscillaProfile";

export type VoiceStatus = "idle" | "connecting" | "connected" | "error";

export interface TranscriptEntry {
  id: string;
  role: "user" | "assistant";
  text: string;
}

function floatTo16BitPcmBase64(float32: Float32Array): string {
  const buffer = new ArrayBuffer(float32.length * 2);
  const view = new DataView(buffer);
  for (let i = 0; i < float32.length; i++) {
    const clamped = Math.max(-1, Math.min(1, float32[i]));
    view.setInt16(i * 2, clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff, true);
  }
  const bytes = new Uint8Array(buffer);
  let binary = "";
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

function base64PcmToFloat32(base64: string): Float32Array {
  const binary = atob(base64);
  const byteLength = binary.length;
  const bytes = new Uint8Array(byteLength);
  for (let i = 0; i < byteLength; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  const view = new DataView(bytes.buffer);
  const sampleCount = Math.floor(byteLength / 2);
  const float32 = new Float32Array(sampleCount);
  for (let i = 0; i < sampleCount; i++) {
    float32[i] = view.getInt16(i * 2, true) / 32768;
  }
  return float32;
}

function computeRms(samples: Float32Array): number {
  if (samples.length === 0) return 0;
  let sum = 0;
  for (let i = 0; i < samples.length; i++) {
    sum += samples[i] * samples[i];
  }
  return Math.min(1, Math.sqrt(sum / samples.length) * 3.5);
}

export function useGeminiLiveVoice() {
  const [status, setStatus] = useState<VoiceStatus>("idle");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isMuted, setIsMuted] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [inputLevel, setInputLevel] = useState(0);
  const [outputLevel, setOutputLevel] = useState(0);
  const [transcript, setTranscript] = useState<TranscriptEntry[]>([]);

  const wsRef = useRef<WebSocket | null>(null);
  const inputCtxRef = useRef<AudioContext | null>(null);
  const outputCtxRef = useRef<AudioContext | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const sourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const mutedRef = useRef(false);
  const nextStartTimeRef = useRef(0);
  const activeSourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());
  const pendingPromptRef = useRef<string | null>(null);
  const speakingTimerRef = useRef<number | null>(null);

  const stopPlayback = useCallback(() => {
    for (const src of activeSourcesRef.current) {
      try {
        src.stop();
      } catch {
        // Ignore already-stopped nodes
      }
    }
    activeSourcesRef.current.clear();
    if (outputCtxRef.current) {
      nextStartTimeRef.current = outputCtxRef.current.currentTime;
    } else {
      nextStartTimeRef.current = 0;
    }
    setIsSpeaking(false);
    setOutputLevel(0);
  }, []);

  const cleanup = useCallback(() => {
    stopPlayback();

    if (speakingTimerRef.current !== null) {
      window.clearTimeout(speakingTimerRef.current);
      speakingTimerRef.current = null;
    }

    if (processorRef.current) {
      processorRef.current.onaudioprocess = null;
      try {
        processorRef.current.disconnect();
      } catch {
        // Ignore
      }
      processorRef.current = null;
    }

    if (sourceRef.current) {
      try {
        sourceRef.current.disconnect();
      } catch {
        // Ignore
      }
      sourceRef.current = null;
    }

    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        track.stop();
      }
      streamRef.current = null;
    }

    if (inputCtxRef.current) {
      inputCtxRef.current.close().catch(() => {});
      inputCtxRef.current = null;
    }

    if (outputCtxRef.current) {
      outputCtxRef.current.close().catch(() => {});
      outputCtxRef.current = null;
    }

    if (wsRef.current) {
      const ws = wsRef.current;
      wsRef.current = null;
      if (ws.readyState === WebSocket.OPEN || ws.readyState === WebSocket.CONNECTING) {
        ws.close();
      }
    }

    setInputLevel(0);
    setOutputLevel(0);
    setIsSpeaking(false);
  }, [stopPlayback]);

  const appendTranscript = useCallback((role: "user" | "assistant", text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    setTranscript((prev) => {
      const last = prev[prev.length - 1];
      if (last && last.role === role) {
        const needsSpace =
          last.text.length > 0 &&
          !/[\s.,!?;:'"’\-]$/.test(last.text) &&
          !/^[.,!?;:'"’\-]/.test(trimmed);
        const updated = [...prev];
        updated[updated.length - 1] = {
          ...last,
          text: `${last.text}${needsSpace ? " " : ""}${trimmed}`,
        };
        return updated;
      }
      return [
        ...prev,
        {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          role,
          text: trimmed,
        },
      ];
    });
  }, []);

  const scheduleAudioChunk = useCallback((base64Data: string) => {
    const ctx = outputCtxRef.current;
    if (!ctx) return;

    const samples = base64PcmToFloat32(base64Data);
    if (samples.length === 0) return;

    const audioBuffer = ctx.createBuffer(1, samples.length, 24000);
    audioBuffer.getChannelData(0).set(samples);

    const source = ctx.createBufferSource();
    source.buffer = audioBuffer;
    source.connect(ctx.destination);

    const now = ctx.currentTime;
    const startTime = Math.max(now + 0.02, nextStartTimeRef.current);
    nextStartTimeRef.current = startTime + audioBuffer.duration;

    activeSourcesRef.current.add(source);
    setIsSpeaking(true);
    setOutputLevel(computeRms(samples));

    if (speakingTimerRef.current !== null) {
      window.clearTimeout(speakingTimerRef.current);
    }
    const msUntilEnd = Math.max(120, (nextStartTimeRef.current - now) * 1000 + 80);
    speakingTimerRef.current = window.setTimeout(() => {
      if (activeSourcesRef.current.size === 0) {
        setIsSpeaking(false);
        setOutputLevel(0);
      }
    }, msUntilEnd);

    source.onended = () => {
      activeSourcesRef.current.delete(source);
      if (activeSourcesRef.current.size === 0) {
        setIsSpeaking(false);
        setOutputLevel(0);
      }
    };

    source.start(startTime);
  }, []);

  const connect = useCallback(
    async (language: SupportedLanguage, initialPrompt?: string) => {
      cleanup();
      setErrorMessage(null);
      setStatus("connecting");
      setIsMuted(false);
      mutedRef.current = false;
      pendingPromptRef.current = initialPrompt ?? null;

      try {
        // 16kHz input context for mic capture, 24kHz output context for Gemini Live audio
        const inputCtx = new AudioContext({ sampleRate: 16000 });
        const outputCtx = new AudioContext({ sampleRate: 24000 });
        inputCtxRef.current = inputCtx;
        outputCtxRef.current = outputCtx;
        nextStartTimeRef.current = outputCtx.currentTime;

        if (inputCtx.state === "suspended") await inputCtx.resume();
        if (outputCtx.state === "suspended") await outputCtx.resume();

        const stream = await navigator.mediaDevices.getUserMedia({
          audio: {
            channelCount: 1,
            sampleRate: 16000,
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true,
          },
        });
        streamRef.current = stream;

        const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
        const ws = new WebSocket(
          `${protocol}//${window.location.host}/live?lang=${language}`
        );
        wsRef.current = ws;

        ws.onmessage = (event) => {
          try {
            const msg = JSON.parse(event.data as string) as {
              type?: string;
              data?: string;
              text?: string;
              message?: string;
            };

            if (msg.type === "ready") {
              setStatus("connected");
              const source = inputCtx.createMediaStreamSource(stream);
              const processor = inputCtx.createScriptProcessor(4096, 1, 1);
              sourceRef.current = source;
              processorRef.current = processor;

              processor.onaudioprocess = (e) => {
                if (
                  mutedRef.current ||
                  !wsRef.current ||
                  wsRef.current.readyState !== WebSocket.OPEN
                ) {
                  setInputLevel(0);
                  return;
                }
                const channel = e.inputBuffer.getChannelData(0);
                setInputLevel(computeRms(channel));
                const base64 = floatTo16BitPcmBase64(channel);
                wsRef.current.send(JSON.stringify({ type: "audio", data: base64 }));
              };

              source.connect(processor);
              processor.connect(inputCtx.destination);

              if (pendingPromptRef.current) {
                const promptToSend = pendingPromptRef.current;
                pendingPromptRef.current = null;
                appendTranscript("user", promptToSend);
                ws.send(JSON.stringify({ type: "text", text: promptToSend }));
              }
            } else if (msg.type === "audio" && msg.data) {
              scheduleAudioChunk(msg.data);
            } else if (msg.type === "inputTranscript" && msg.text) {
              appendTranscript("user", msg.text);
            } else if (msg.type === "outputTranscript" && msg.text) {
              appendTranscript("assistant", msg.text);
            } else if (msg.type === "interrupted") {
              stopPlayback();
            } else if (msg.type === "error") {
              setErrorMessage(msg.message ?? "Voice connection error.");
              setStatus("error");
              cleanup();
            } else if (msg.type === "closed") {
              setStatus("idle");
              cleanup();
            }
          } catch {
            // Ignore unparseable messages
          }
        };

        ws.onerror = () => {
          setErrorMessage("WebSocket connection to the voice server failed.");
          setStatus("error");
          cleanup();
        };

        ws.onclose = () => {
          setStatus((prev) => (prev === "error" ? "error" : "idle"));
          cleanup();
        };
      } catch (err) {
        const message =
          err instanceof Error && err.name === "NotAllowedError"
            ? "Microphone access was denied. Please allow microphone permissions to start a voice conversation."
            : err instanceof Error
              ? err.message
              : "Could not initialize audio devices.";
        setErrorMessage(message);
        setStatus("error");
        cleanup();
      }
    },
    [appendTranscript, cleanup, scheduleAudioChunk, stopPlayback]
  );

  const disconnect = useCallback(() => {
    cleanup();
    setStatus("idle");
    setErrorMessage(null);
  }, [cleanup]);

  const toggleMute = useCallback(() => {
    const next = !mutedRef.current;
    mutedRef.current = next;
    setIsMuted(next);
    if (next) setInputLevel(0);
  }, []);

  const sendTextPrompt = useCallback(
    (text: string) => {
      const trimmed = text.trim();
      if (!trimmed) return;
      if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
        appendTranscript("user", trimmed);
        wsRef.current.send(JSON.stringify({ type: "text", text: trimmed }));
      }
    },
    [appendTranscript]
  );

  const updateLanguage = useCallback((language: SupportedLanguage) => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: "language", language }));
    }
  }, []);

  useEffect(() => {
    return () => {
      cleanup();
    };
  }, [cleanup]);

  return {
    status,
    errorMessage,
    isMuted,
    isSpeaking,
    inputLevel,
    outputLevel,
    transcript,
    connect,
    disconnect,
    toggleMute,
    sendTextPrompt,
    updateLanguage,
  };
}

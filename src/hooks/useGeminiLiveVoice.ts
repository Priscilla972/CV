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

function float32ChunksToWavBase64(chunks: Float32Array[], sampleRate = 16000): string {
  let totalSamples = 0;
  for (const c of chunks) totalSamples += c.length;

  const dataByteLength = totalSamples * 2;
  const buffer = new ArrayBuffer(44 + dataByteLength);
  const view = new DataView(buffer);

  const writeStr = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeStr(0, "RIFF");
  view.setUint32(4, 36 + dataByteLength, true);
  writeStr(8, "WAVE");
  writeStr(12, "fmt ");
  view.setUint32(16, 16, true); // PCM chunk size
  view.setUint16(20, 1, true); // PCM format
  view.setUint16(22, 1, true); // mono
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true); // byte rate
  view.setUint16(32, 2, true); // block align
  view.setUint16(34, 16, true); // bits per sample
  writeStr(36, "data");
  view.setUint32(40, dataByteLength, true);

  let offset = 44;
  for (const chunk of chunks) {
    for (let i = 0; i < chunk.length; i++) {
      const clamped = Math.max(-1, Math.min(1, chunk[i]));
      view.setInt16(
        offset,
        clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff,
        true
      );
      offset += 2;
    }
  }

  const bytes = new Uint8Array(buffer);
  let binary = "";
  const block = 0x8000;
  for (let i = 0; i < bytes.length; i += block) {
    binary += String.fromCharCode(...bytes.subarray(i, i + block));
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

function base64ToArrayBuffer(base64: string): ArrayBuffer {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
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
  const modeRef = useRef<"ws" | "serverless">("ws");
  const languageRef = useRef<SupportedLanguage>("en");
  const transcriptRef = useRef<TranscriptEntry[]>([]);

  const inputCtxRef = useRef<AudioContext | null>(null);
  const outputCtxRef = useRef<AudioContext | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const sourceRef = useRef<MediaStreamAudioSourceNode | null>(null);

  const mutedRef = useRef(false);
  const isSpeakingRef = useRef(false);
  const isProcessingTurnRef = useRef(false);
  const nextStartTimeRef = useRef(0);
  const activeSourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());
  const pendingPromptRef = useRef<string | null>(null);
  const speakingTimerRef = useRef<number | null>(null);
  const rafLevelRef = useRef<number | null>(null);

  // Serverless VAD buffers
  const preRollChunksRef = useRef<Float32Array[]>([]);
  const utteranceChunksRef = useRef<Float32Array[]>([]);
  const speechActiveRef = useRef(false);
  const lastSpeechTimeRef = useRef(0);
  const utteranceStartTimeRef = useRef(0);

  const setSpeakingState = useCallback((speaking: boolean) => {
    isSpeakingRef.current = speaking;
    setIsSpeaking(speaking);
  }, []);

  const stopPlayback = useCallback(() => {
    if (rafLevelRef.current !== null) {
      cancelAnimationFrame(rafLevelRef.current);
      rafLevelRef.current = null;
    }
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
    setSpeakingState(false);
    setOutputLevel(0);
  }, [setSpeakingState]);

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

    preRollChunksRef.current = [];
    utteranceChunksRef.current = [];
    speechActiveRef.current = false;
    isProcessingTurnRef.current = false;

    setInputLevel(0);
    setOutputLevel(0);
    setSpeakingState(false);
  }, [setSpeakingState, stopPlayback]);

  const appendTranscript = useCallback(
    (role: "user" | "assistant", text: string, mergeWithLast = true) => {
      const trimmed = text.trim();
      if (!trimmed) return;
      setTranscript((prev) => {
        const last = prev[prev.length - 1];
        let next: TranscriptEntry[];
        if (mergeWithLast && last && last.role === role) {
          const needsSpace =
            last.text.length > 0 &&
            !/[\s.,!?;:'"’\-]$/.test(last.text) &&
            !/^[.,!?;:'"’\-]/.test(trimmed);
          next = [...prev];
          next[next.length - 1] = {
            ...last,
            text: `${last.text}${needsSpace ? " " : ""}${trimmed}`,
          };
        } else {
          next = [
            ...prev,
            {
              id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
              role,
              text: trimmed,
            },
          ];
        }
        transcriptRef.current = next;
        return next;
      });
    },
    []
  );

  // Raw 24kHz PCM chunk playback (used in WebSocket Live API mode)
  const scheduleAudioChunk = useCallback(
    (base64Data: string) => {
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
      setSpeakingState(true);
      setOutputLevel(computeRms(samples));

      if (speakingTimerRef.current !== null) {
        window.clearTimeout(speakingTimerRef.current);
      }
      const msUntilEnd = Math.max(120, (nextStartTimeRef.current - now) * 1000 + 80);
      speakingTimerRef.current = window.setTimeout(() => {
        if (activeSourcesRef.current.size === 0) {
          setSpeakingState(false);
          setOutputLevel(0);
        }
      }, msUntilEnd);

      source.onended = () => {
        activeSourcesRef.current.delete(source);
        if (activeSourcesRef.current.size === 0) {
          setSpeakingState(false);
          setOutputLevel(0);
        }
      };

      source.start(startTime);
    },
    [setSpeakingState]
  );

  // Complete WAV file playback (used in Vercel Serverless Voice mode)
  const playWavBase64 = useCallback(
    async (base64Wav: string) => {
      const ctx = outputCtxRef.current;
      if (!ctx) return;
      if (ctx.state === "suspended") await ctx.resume();

      const arrayBuffer = base64ToArrayBuffer(base64Wav);
      const audioBuffer = await ctx.decodeAudioData(arrayBuffer);

      const source = ctx.createBufferSource();
      source.buffer = audioBuffer;

      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      const dataArray = new Float32Array(analyser.fftSize);

      source.connect(analyser);
      analyser.connect(ctx.destination);

      activeSourcesRef.current.add(source);
      setSpeakingState(true);

      const updateLevel = () => {
        if (!activeSourcesRef.current.has(source)) return;
        analyser.getFloatTimeDomainData(dataArray);
        setOutputLevel(computeRms(dataArray));
        rafLevelRef.current = requestAnimationFrame(updateLevel);
      };
      rafLevelRef.current = requestAnimationFrame(updateLevel);

      await new Promise<void>((resolve) => {
        source.onended = () => {
          activeSourcesRef.current.delete(source);
          if (rafLevelRef.current !== null) {
            cancelAnimationFrame(rafLevelRef.current);
            rafLevelRef.current = null;
          }
          setSpeakingState(false);
          setOutputLevel(0);
          resolve();
        };
        source.start(0);
      });
    },
    [setSpeakingState]
  );

  const runServerlessTurn = useCallback(
    async (payload: { audioBase64?: string; mimeType?: string; text?: string }) => {
      if (isProcessingTurnRef.current) return;
      isProcessingTurnRef.current = true;

      try {
        const res = await fetch("/api/voice-turn", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            ...payload,
            language: languageRef.current,
            history: transcriptRef.current,
          }),
        });

        const data = (await res.json()) as {
          userTranscript?: string;
          replyText?: string;
          audioBase64?: string | null;
          error?: string;
        };

        if (!res.ok) {
          throw new Error(data.error || "Voice server request failed.");
        }

        if (!payload.text && data.userTranscript) {
          appendTranscript("user", data.userTranscript, false);
        }

        if (data.replyText) {
          appendTranscript("assistant", data.replyText, false);
        }

        if (data.audioBase64) {
          await playWavBase64(data.audioBase64);
        }
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "Unable to reach the voice API.";
        setErrorMessage(message);
      } finally {
        isProcessingTurnRef.current = false;
      }
    },
    [appendTranscript, playWavBase64]
  );

  const startServerlessSession = useCallback(
    async (
      inputCtx: AudioContext,
      stream: MediaStream | null,
      initialPrompt?: string
    ) => {
      modeRef.current = "serverless";
      setStatus("connected");

      if (stream) {
        const source = inputCtx.createMediaStreamSource(stream);
        const processor = inputCtx.createScriptProcessor(4096, 1, 1);
        sourceRef.current = source;
        processorRef.current = processor;

        processor.onaudioprocess = (e) => {
          if (
            mutedRef.current ||
            isSpeakingRef.current ||
            isProcessingTurnRef.current
          ) {
            setInputLevel(0);
            return;
          }

          const raw = e.inputBuffer.getChannelData(0);
          const chunk = new Float32Array(raw.length);
          chunk.set(raw);

          const rms = computeRms(chunk);
          setInputLevel(rms);

          const now = performance.now();
          const isVoiceFrame = rms > 0.08;

          if (!speechActiveRef.current) {
            preRollChunksRef.current.push(chunk);
            if (preRollChunksRef.current.length > 2) {
              preRollChunksRef.current.shift();
            }
            if (isVoiceFrame) {
              speechActiveRef.current = true;
              utteranceStartTimeRef.current = now;
              lastSpeechTimeRef.current = now;
              utteranceChunksRef.current = [...preRollChunksRef.current];
              preRollChunksRef.current = [];
            }
          } else {
            utteranceChunksRef.current.push(chunk);
            if (isVoiceFrame) {
              lastSpeechTimeRef.current = now;
            }

            const silenceDuration = now - lastSpeechTimeRef.current;
            const totalDuration = now - utteranceStartTimeRef.current;

            if (silenceDuration > 1100 || totalDuration > 18000) {
              const captured = utteranceChunksRef.current;
              utteranceChunksRef.current = [];
              speechActiveRef.current = false;
              setInputLevel(0);

              let sampleCount = 0;
              for (const c of captured) sampleCount += c.length;

              if (sampleCount >= 16000 * 0.45) {
                const wavBase64 = float32ChunksToWavBase64(captured, 16000);
                void runServerlessTurn({
                  audioBase64: wavBase64,
                  mimeType: "audio/wav",
                });
              }
            }
          }
        };

        source.connect(processor);
        processor.connect(inputCtx.destination);
      }

      if (initialPrompt) {
        appendTranscript("user", initialPrompt, false);
        await runServerlessTurn({ text: initialPrompt });
      }
    },
    [appendTranscript, runServerlessTurn]
  );

  const connect = useCallback(
    async (language: SupportedLanguage, initialPrompt?: string) => {
      cleanup();
      languageRef.current = language;
      setErrorMessage(null);
      setStatus("connecting");
      setIsMuted(false);
      mutedRef.current = false;
      pendingPromptRef.current = initialPrompt ?? null;

      try {
        const inputCtx = new AudioContext({ sampleRate: 16000 });
        const outputCtx = new AudioContext({ sampleRate: 24000 });
        inputCtxRef.current = inputCtx;
        outputCtxRef.current = outputCtx;
        nextStartTimeRef.current = outputCtx.currentTime;

        if (inputCtx.state === "suspended") await inputCtx.resume();
        if (outputCtx.state === "suspended") await outputCtx.resume();

        // Check server capabilities (Node WS Live vs Vercel Serverless Voice)
        let health: { ok?: boolean; hasApiKey?: boolean; liveWs?: boolean } = {
          liveWs: false,
          hasApiKey: true,
        };
        try {
          const healthRes = await fetch("/api/health");
          if (healthRes.ok) {
            health = (await healthRes.json()) as typeof health;
          }
        } catch {
          // Proceed with serverless fallback check
        }

        if (health.hasApiKey === false) {
          throw new Error(
            "GEMINI_API_KEY is missing. Please add it in your hosting environment variables (Vercel Project Settings > Environment Variables or AI Studio Settings > Secrets)."
          );
        }

        let stream: MediaStream | null = null;
        try {
          stream = await navigator.mediaDevices.getUserMedia({
            audio: {
              channelCount: 1,
              sampleRate: 16000,
              echoCancellation: true,
              noiseSuppression: true,
              autoGainControl: true,
            },
          });
          streamRef.current = stream;
        } catch (micErr) {
          if (!initialPrompt) {
            throw micErr;
          }
          // Allow text-prompted voice playback even if mic is unavailable
          stream = null;
        }

        // If server explicitly uses serverless (e.g. Vercel), start directly without WS
        if (!health.liveWs) {
          pendingPromptRef.current = null;
          await startServerlessSession(inputCtx, stream, initialPrompt);
          return;
        }

        // Otherwise try WebSocket Live API first, falling back cleanly if WS handshake fails
        modeRef.current = "ws";
        const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
        const ws = new WebSocket(
          `${protocol}//${window.location.host}/live?lang=${language}`
        );
        wsRef.current = ws;
        let wsOpened = false;

        ws.onmessage = (event) => {
          try {
            const msg = JSON.parse(event.data as string) as {
              type?: string;
              data?: string;
              text?: string;
              message?: string;
            };

            if (msg.type === "ready") {
              wsOpened = true;
              setStatus("connected");

              if (stream) {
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
                  wsRef.current.send(
                    JSON.stringify({ type: "audio", data: base64 })
                  );
                };

                source.connect(processor);
                processor.connect(inputCtx.destination);
              }

              if (pendingPromptRef.current) {
                const promptToSend = pendingPromptRef.current;
                pendingPromptRef.current = null;
                appendTranscript("user", promptToSend, false);
                ws.send(JSON.stringify({ type: "text", text: promptToSend }));
              }
            } else if (msg.type === "audio" && msg.data) {
              scheduleAudioChunk(msg.data);
            } else if (msg.type === "inputTranscript" && msg.text) {
              appendTranscript("user", msg.text, true);
            } else if (msg.type === "outputTranscript" && msg.text) {
              appendTranscript("assistant", msg.text, true);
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
          if (!wsOpened) {
            wsRef.current = null;
            const promptFallback = pendingPromptRef.current ?? undefined;
            pendingPromptRef.current = null;
            void startServerlessSession(inputCtx, stream, promptFallback);
          } else {
            setErrorMessage("WebSocket connection to the voice server failed.");
            setStatus("error");
            cleanup();
          }
        };

        ws.onclose = () => {
          if (modeRef.current === "ws") {
            if (!wsOpened) {
              wsRef.current = null;
              const promptFallback = pendingPromptRef.current ?? undefined;
              pendingPromptRef.current = null;
              void startServerlessSession(inputCtx, stream, promptFallback);
            } else {
              setStatus((prev) => (prev === "error" ? "error" : "idle"));
              cleanup();
            }
          }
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
    [
      appendTranscript,
      cleanup,
      scheduleAudioChunk,
      startServerlessSession,
      stopPlayback,
    ]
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

      if (
        modeRef.current === "ws" &&
        wsRef.current &&
        wsRef.current.readyState === WebSocket.OPEN
      ) {
        appendTranscript("user", trimmed, false);
        wsRef.current.send(JSON.stringify({ type: "text", text: trimmed }));
      } else if (modeRef.current === "serverless") {
        appendTranscript("user", trimmed, false);
        void runServerlessTurn({ text: trimmed });
      }
    },
    [appendTranscript, runServerlessTurn]
  );

  const updateLanguage = useCallback((language: SupportedLanguage) => {
    languageRef.current = language;
    if (
      modeRef.current === "ws" &&
      wsRef.current &&
      wsRef.current.readyState === WebSocket.OPEN
    ) {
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

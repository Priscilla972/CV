import React, { useEffect, useRef, useState } from "react";
import { Mic, MicOff, PhoneOff, Send, Volume2 } from "lucide-react";
import type { LocalizedContent, SupportedLanguage } from "../data/priscillaProfile";
import type { TranscriptEntry, VoiceStatus } from "../hooks/useGeminiLiveVoice";

interface VoiceStudioProps {
  language: SupportedLanguage;
  copy: LocalizedContent["studio"];
  status: VoiceStatus;
  errorMessage: string | null;
  isMuted: boolean;
  isSpeaking: boolean;
  inputLevel: number;
  outputLevel: number;
  transcript: TranscriptEntry[];
  onStart: (prompt?: string) => void;
  onStop: () => void;
  onToggleMute: () => void;
  onSendText: (text: string) => void;
}

export const VoiceStudio: React.FC<VoiceStudioProps> = ({
  copy,
  status,
  errorMessage,
  isMuted,
  isSpeaking,
  inputLevel,
  outputLevel,
  transcript,
  onStart,
  onStop,
  onToggleMute,
  onSendText,
}) => {
  const [draftText, setDraftText] = useState("");
  const transcriptEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    transcriptEndRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [transcript]);

  const isConnected = status === "connected";
  const isConnecting = status === "connecting";

  // Smooth compositor-only acoustic ring scale driven strictly by real audio level
  const activeEnergy = isSpeaking ? outputLevel : isMuted ? 0 : inputLevel;
  const outerScale = isConnected ? 1 + activeEnergy * 0.24 : 1;
  const innerScale = isConnected ? 1 + activeEnergy * 0.14 : 1;

  const statusText = (() => {
    if (isConnecting) return copy.connecting;
    if (isConnected) {
      if (isSpeaking) return copy.speaking;
      if (isMuted) return copy.muted;
      return copy.listening;
    }
    return copy.voiceLabel;
  })();

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const text = draftText.trim();
    if (!text) return;
    setDraftText("");
    if (isConnected) {
      onSendText(text);
    } else {
      onStart(text);
    }
  };

  const handleStarterClick = (prompt: string) => {
    if (isConnected) {
      onSendText(prompt);
    } else {
      onStart(prompt);
    }
  };

  return (
    <div className="flex h-full flex-col justify-between rounded-2xl border border-white/15 bg-[#10253A] p-6 sm:p-8 text-white">
      {/* Studio Header */}
      <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-5">
        <div>
          <h2 className="font-serif text-2xl font-medium tracking-tight text-white">
            {copy.title}
          </h2>
          <p className="mt-1 text-xs tracking-wide text-slate-300">{statusText}</p>
        </div>

        {isConnected && (
          <button
            type="button"
            onClick={onToggleMute}
            aria-label={isMuted ? copy.unmuteButton : copy.muteButton}
            className="inline-flex items-center gap-2 rounded-lg border border-white/20 bg-white/5 px-3 py-2 text-xs font-medium text-white transition-colors hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white whitespace-nowrap shrink-0"
          >
            {isMuted ? <MicOff className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5" />}
            <span>{isMuted ? copy.unmuteButton : copy.muteButton}</span>
          </button>
        )}
      </div>

      {/* Central Acoustic Presence & Action */}
      <div className="flex flex-col items-center py-7 text-center">
        <div className="relative flex h-32 w-32 items-center justify-center">
          <div
            aria-hidden="true"
            className="absolute inset-0 rounded-full border border-white/15 transition-transform duration-150 ease-out"
            style={{
              transform: `scale(${outerScale})`,
              opacity: isConnected ? 0.4 + activeEnergy * 0.45 : 0.25,
            }}
          />
          <div
            aria-hidden="true"
            className="absolute inset-3 rounded-full border border-white/25 transition-transform duration-150 ease-out"
            style={{
              transform: `scale(${innerScale})`,
              opacity: isConnected ? 0.55 + activeEnergy * 0.45 : 0.35,
            }}
          />
          <button
            type="button"
            onClick={() => (isConnected ? onStop() : onStart())}
            disabled={isConnecting}
            aria-label={isConnected ? copy.endButton : copy.startButton}
            className={`relative z-10 flex h-20 w-20 items-center justify-center rounded-full transition-transform duration-200 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white ${
              isConnected
                ? "bg-white text-[#0B1C2C] hover:scale-105"
                : "border border-white/30 bg-white text-[#0B1C2C] hover:scale-105"
            } disabled:opacity-60`}
          >
            {isConnected ? (
              isSpeaking ? (
                <Volume2 className="h-6 w-6" />
              ) : (
                <PhoneOff className="h-6 w-6" />
              )
            ) : (
              <Mic className="h-6 w-6" />
            )}
          </button>
        </div>

        <div className="mt-5">
          {!isConnected ? (
            <button
              type="button"
              onClick={() => onStart()}
              disabled={isConnecting}
              className="rounded-lg bg-white px-5 py-2.5 text-sm font-medium text-[#0B1C2C] transition-colors hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white disabled:opacity-60 whitespace-nowrap shrink-0"
            >
              {isConnecting ? copy.connecting : copy.startButton}
            </button>
          ) : (
            <button
              type="button"
              onClick={onStop}
              className="rounded-lg border border-white/25 bg-transparent px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white whitespace-nowrap shrink-0"
            >
              {copy.endButton}
            </button>
          )}
        </div>

        {!isConnected && transcript.length === 0 && (
          <p className="mt-4 max-w-md text-xs leading-relaxed text-slate-300">
            {copy.idleHint}
          </p>
        )}
      </div>

      {/* Error Message */}
      {errorMessage && (
        <div
          role="alert"
          className="mb-4 rounded-lg border border-rose-300/30 bg-rose-950/50 px-4 py-3 text-xs leading-relaxed text-rose-100"
        >
          {errorMessage}
        </div>
      )}

      {/* Live Transcript or Suggested Starters */}
      <div className="border-t border-white/10 pt-4">
        {transcript.length > 0 ? (
          <div className="max-h-40 space-y-3 overflow-y-auto pr-1 text-left">
            {transcript.map((entry) => (
              <div key={entry.id} className="text-xs leading-relaxed">
                <span className="font-medium text-slate-300">
                  {entry.role === "user" ? copy.youLabel : copy.assistantLabel}
                </span>
                <span className="mx-2 text-slate-500" aria-hidden="true">
                  ·
                </span>
                <span className="text-white/95">{entry.text}</span>
              </div>
            ))}
            <div ref={transcriptEndRef} />
          </div>
        ) : (
          <div className="space-y-2">
            <p className="text-xs font-medium text-slate-300">{copy.startersLabel}</p>
            <div className="flex flex-col gap-1.5">
              {copy.starters.map((starter) => (
                <button
                  key={starter}
                  type="button"
                  onClick={() => handleStarterClick(starter)}
                  disabled={isConnecting}
                  className="text-left text-xs text-slate-200 underline-offset-4 transition-colors hover:text-white hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white disabled:opacity-50"
                >
                  {starter}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Text Prompt Fallback Input */}
        <form onSubmit={handleFormSubmit} className="mt-4 flex items-center gap-2">
          <input
            type="text"
            value={draftText}
            onChange={(e) => setDraftText(e.target.value)}
            placeholder={copy.inputPlaceholder}
            aria-label={copy.inputPlaceholder}
            className="min-w-0 flex-1 rounded-lg border border-white/15 bg-[#0B1C2C] px-3.5 py-2 text-xs text-white placeholder:text-slate-400 focus:border-white/40 focus:outline-none"
          />
          <button
            type="submit"
            disabled={!draftText.trim() || isConnecting}
            aria-label={copy.sendLabel}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/20 bg-white/10 text-white transition-colors hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white disabled:opacity-40 shrink-0"
          >
            <Send className="h-3.5 w-3.5" />
          </button>
        </form>
      </div>
    </div>
  );
};

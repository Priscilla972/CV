import "dotenv/config";
import express from "express";
import http from "http";
import path from "path";
import { fileURLToPath } from "url";
import { WebSocketServer, WebSocket } from "ws";
import { GoogleGenAI, Modality, type LiveServerMessage } from "@google/genai";
import {
  buildSystemInstruction,
  handleVoiceTurn,
  type SupportedLanguage,
  type VoiceTurnInput,
} from "./lib/priscillaVoiceServer";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Dedicated module-scope Live API client configured for v1beta
const liveAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: "v1beta",
  httpOptions: {
    headers: {
      "User-Agent": "aistudio-build",
    },
  },
});

async function startServer() {
  const app = express();
  const server = http.createServer(app);

  app.use(express.json({ limit: "10mb" }));

  app.get("/api/health", (_req, res) => {
    res.json({
      ok: true,
      hasApiKey: Boolean(process.env.GEMINI_API_KEY),
      liveWs: true,
    });
  });

  app.post("/api/voice-turn", async (req, res) => {
    try {
      const result = await handleVoiceTurn(req.body as VoiceTurnInput);
      res.json(result);
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "Failed to process voice turn on the server.";
      res.status(500).json({ error: message });
    }
  });

  const wss = new WebSocketServer({ server, path: "/live" });

  wss.on("connection", async (clientWs: WebSocket, req) => {
    const requestUrl = new URL(req.url ?? "/live", "http://localhost");
    const rawLang = requestUrl.searchParams.get("lang");
    let currentLang: SupportedLanguage =
      rawLang === "fr" || rawLang === "de" ? rawLang : "en";

    if (!process.env.GEMINI_API_KEY) {
      clientWs.send(
        JSON.stringify({
          type: "error",
          message:
            "Gemini API key is not configured. Please add GEMINI_API_KEY in Settings > Secrets.",
        })
      );
      clientWs.close();
      return;
    }

    let session: Awaited<ReturnType<typeof liveAi.live.connect>> | null = null;
    let isClosed = false;

    const sendSafe = (payload: Record<string, unknown>) => {
      if (clientWs.readyState === WebSocket.OPEN) {
        clientWs.send(JSON.stringify(payload));
      }
    };

    try {
      session = await liveAi.live.connect({
        model: "gemini-4-live",
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: "Kore" },
            },
          },
          inputAudioTranscription: {},
          outputAudioTranscription: {},
          systemInstruction: buildSystemInstruction(currentLang),
        },
        callbacks: {
          onmessage: (message: LiveServerMessage) => {
            const content = message.serverContent;
            if (!content) return;

            if (content.inputTranscription?.text) {
              sendSafe({
                type: "inputTranscript",
                text: content.inputTranscription.text,
              });
            }

            if (content.outputTranscription?.text) {
              sendSafe({
                type: "outputTranscript",
                text: content.outputTranscription.text,
              });
            }

            for (const part of content.modelTurn?.parts ?? []) {
              if (part.inlineData?.data) {
                sendSafe({
                  type: "audio",
                  data: part.inlineData.data,
                });
              }
            }

            if (content.interrupted) {
              sendSafe({ type: "interrupted" });
            }

            if (content.turnComplete) {
              sendSafe({ type: "turnComplete" });
            }
          },
          onerror: (err: unknown) => {
            const msg =
              err instanceof Error
                ? err.message
                : "Gemini Live session encountered an error.";
            sendSafe({ type: "error", message: msg });
          },
          onclose: () => {
            if (!isClosed) {
              sendSafe({
                type: "closed",
                message: "Voice session ended.",
              });
            }
          },
        },
      });

      if (isClosed) {
        session.close();
        return;
      }

      sendSafe({ type: "ready", language: currentLang });
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : "Unable to connect to Gemini Live API.";
      sendSafe({ type: "error", message: msg });
      clientWs.close();
      return;
    }

    clientWs.on("message", (raw) => {
      if (!session || isClosed) return;
      try {
        const msg = JSON.parse(raw.toString()) as {
          type?: string;
          data?: string;
          text?: string;
          language?: string;
        };

        if (msg.type === "audio" && typeof msg.data === "string") {
          session.sendRealtimeInput({
            audio: {
              data: msg.data,
              mimeType: "audio/pcm;rate=16000",
            },
          });
        } else if (
          msg.type === "text" &&
          typeof msg.text === "string" &&
          msg.text.trim()
        ) {
          session.sendRealtimeInput({
            text: msg.text.trim(),
          });
        } else if (
          msg.type === "language" &&
          (msg.language === "en" ||
            msg.language === "fr" ||
            msg.language === "de")
        ) {
          currentLang = msg.language;
          session.sendContextUpdate({
            systemInstruction: buildSystemInstruction(currentLang),
          });
          sendSafe({ type: "languageUpdated", language: currentLang });
        }
      } catch {
        // Ignore malformed client payloads
      }
    });

    clientWs.on("close", () => {
      isClosed = true;
      if (session) {
        try {
          session.close();
        } catch {
          // Ignore close errors
        }
      }
    });
  });

  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, "dist");
    app.use(express.static(distDir));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distDir, "index.html"));
    });
  }

  const port = Number(process.env.PORT) || 3000;
  server.listen(port, "0.0.0.0", () => {
    console.log(`Server listening on http://0.0.0.0:${port}`);
  });
}

startServer();

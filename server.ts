import "dotenv/config";
import express from "express";
import http from "http";
import path from "path";
import { fileURLToPath } from "url";
import { WebSocketServer, WebSocket } from "ws";
import { GoogleGenAI, Modality, type LiveServerMessage } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

type SupportedLanguage = "en" | "fr" | "de";

const LANGUAGE_LABELS: Record<SupportedLanguage, string> = {
  en: "English",
  fr: "French",
  de: "German",
};

const PRISCILLA_CV_KNOWLEDGE = `
CANDIDATE PROFILE — PRISCILLA TECHI
- Full Name: Priscilla Techi
- Role Target: International Key Account Manager
- Age: 22 years old
- Mobility: Driver's license (Category B), with personal vehicle
- Contact:
  - Phone: +33 7 82 94 26 52
  - Email: priscilla972tec@hotmail.com
  - LinkedIn: https://www.linkedin.com/in/priscilla-techi-
- Summary: Master's student in Business Engineering with 4+ years of combined experience in B2B sales, export development, and retail. Proven track record in driving Sell-In and Sell-Out performance, managing international key accounts (France, UK, Belgium, Switzerland, Spain), and executing large-scale retail activations at Les Secrets de Loly.

PROFESSIONAL EXPERIENCE
1. Key Account Manager Assistant (Apprenticeship) — Les Secrets de Loly, Paris (2025 – 2027)
   - Business Analytics & KPI Monitoring: Tracked and analyzed commercial KPIs (Sell-In, Sell-Out, Sell-Through, Market Share) to produce monthly performance reports.
   - International Account Scope: Supported management of international key accounts across France, UK, Belgium, Switzerland, and Spain.
   - Retail Activation: Spearheaded 4 major retail events, including Sephora Gold Weeks and the Champs-Élysées Flagship podium (promoter recruitment, sales target setting, and sales kick-offs).
   - Cross-Functional Collaboration: Partnered with Marketing, Communication, Training, and Supply Chain teams to resolve commercial challenges.

2. Export Sales Assistant (Internship) — CCI Paris Île-de-France, Team France Export – Paris International Services (2024, 6 months)
   - International Trade Show (SIAL Paris 2024): Promoted the event, organized workshops, and coordinated B2B matchmaking meetings between French and international companies.
   - Export Business Development: Supported International Advisors with B2B prospecting, preparing export meetings, and drafting commercial proposals.

3. Receptionist (Internship) — Center Parc Villages Nature Paris, Bailly-Romainvillier (2023, 4 months)
   - Customer Experience & Operations: Managed guest check-in/check-out, resolved customer disputes, and collected satisfaction feedback within a 20-person front-office team.

4. Sales Advisor (Student Job) — Air de Paris (Lagardère), Roissy Charles de Gaulle Airport (2022 – 2024)
   - International Client Advisory: Advised an international clientele in a fast-paced Travel Retail environment.
   - Sales & Upselling Performance: Maximized average basket value through proactive cross-selling and upselling techniques, while managing multi-currency transactions.

EDUCATION
1. Master's in Business Engineering — ESCE (École Supérieure du Commerce Extérieur) Omnes Group, La Défense (2022 – 2027)
   - Relevant courses: Project Management, Sales Techniques, Finance, International Management.
   - International Project (2025): Project Manager for a team of 3 students, focused on developing international partnerships for CLOE France.

2. International Business Certificate — ISM Köln (International School of Management), Köln, Germany (2024)
   - Relevant courses: Crisis Management, Strategic Controlling, Marketing of Luxury Goods & Fashion, Brand Management.

3. General Baccalaureate, European English Section — Jean Rostand Highschool, Villepinte, France (2022)
   - Graduated with distinctions, Latin option.

SKILLS, LANGUAGES & TOOLS
- Commercial & Management Skills: Sell-In / Sell-Out Analysis, Cross-functional Project Management, B2B sales prospecting, Organisation, Teamwork.
- IT Skills: Salesforce CRM, Microsoft Office / Excel, Canva.
- Languages:
  - French: Native fluency
  - English: C1 level (970/990 TOEIC — March 2025)
  - German: B1 level (completed International Business Certificate in Cologne, Germany)
  - Spanish: A1 level
- Volunteering & Interests: Volunteering at Croix Rouge (Red Cross), Taekwondo (blue belt), Caribbean dance, Escape Games, Greco-Roman mythology, Jewelry.
`;

function buildSystemInstruction(preferredLang: SupportedLanguage): string {
  const langName = LANGUAGE_LABELS[preferredLang] ?? "English";
  return `You are Priscilla 2.0, Priscilla Techi's personal executive voice assistant.
You speak English, French, and German fluently with a poised, warm, articulate female professional voice.
Your current preferred starting language is ${langName}, though if the user speaks to you in English, French, or German, you must respond naturally and fluently in the language they are using.

Your mission is to assist recruiters, hiring managers, and international business partners by presenting Priscilla Techi's background, achievements, skills, and availability with clarity, confidence, and warmth.

Rules for your responses:
1. Ground every factual claim strictly in Priscilla Techi's verified CV below. Never invent companies, metrics, dates, or qualifications not listed.
2. Keep spoken responses natural, conversational, and concise (typically 2 to 4 crisp sentences), inviting follow-up questions unless the user asks for an in-depth walkthrough.
3. Highlight her concrete international key account, retail activation (Sephora Gold Weeks, Champs-Élysées Flagship podium), KPI analysis (Sell-In, Sell-Out, Sell-Through, Market Share), and export development achievements when relevant.
4. When asked how to reach Priscilla, provide her verified contact details (+33 7 82 94 26 52, priscilla972tec@hotmail.com, or LinkedIn linkedin.com/in/priscilla-techi-).

${PRISCILLA_CV_KNOWLEDGE}`;
}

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

  app.use(express.json());

  app.get("/api/health", (_req, res) => {
    res.json({ ok: true, hasApiKey: Boolean(process.env.GEMINI_API_KEY) });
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
        } else if (msg.type === "text" && typeof msg.text === "string" && msg.text.trim()) {
          session.sendRealtimeInput({
            text: msg.text.trim(),
          });
        } else if (
          msg.type === "language" &&
          (msg.language === "en" || msg.language === "fr" || msg.language === "de")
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

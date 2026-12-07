import { GoogleGenAI, ThinkingLevel } from "@google/genai";

export type SupportedLanguage = "en" | "fr" | "de";

export const LANGUAGE_LABELS: Record<SupportedLanguage, string> = {
  en: "English",
  fr: "French",
  de: "German",
};

export const PRISCILLA_CV_KNOWLEDGE = `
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
   - Sales & Upselling Performance: Maximized average basket value through proactive cross-selling and upselling techniques while managing multi-currency transactions.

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

export function buildSystemInstruction(preferredLang: SupportedLanguage): string {
  const langName = LANGUAGE_LABELS[preferredLang] ?? "English";
  return `You are Priscilla 2.0, Priscilla Techi's personal executive voice assistant.
You speak English, French, and German fluently with a poised, warm, articulate female professional voice.
Your current preferred starting language is ${langName}, though if the user speaks to you in English, French, or German, you must respond naturally and fluently in the language they are using.

Your mission is to assist recruiters, hiring managers, and international business partners by presenting Priscilla Techi's background, achievements, skills, and availability with clarity, confidence, and warmth.

Rules for your responses:
1. Ground every factual claim strictly in Priscilla Techi's verified CV below. Never invent companies, metrics, dates, or qualifications not listed.
2. Keep spoken responses natural, conversational, and concise (typically 2 to 4 crisp sentences), inviting follow-up questions unless the user asks for an in-depth walkthrough. Do not use markdown formatting, bullet symbols, or asterisks in your replies.
3. Highlight her concrete international key account, retail activation (Sephora Gold Weeks, Champs-Élysées Flagship podium), KPI analysis (Sell-In, Sell-Out, Sell-Through, Market Share), and export development achievements when relevant.
4. When asked how to reach Priscilla, provide her verified contact details (+33 7 82 94 26 52, priscilla972tec@hotmail.com, or LinkedIn linkedin.com/in/priscilla-techi-).

${PRISCILLA_CV_KNOWLEDGE}`;
}

let cachedAi: GoogleGenAI | null = null;
let cachedTtsAi: GoogleGenAI | null = null;

function getAi(): GoogleGenAI {
  if (!cachedAi) {
    cachedAi = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }
  return cachedAi;
}

function getTtsAi(): GoogleGenAI {
  if (!cachedTtsAi) {
    cachedTtsAi = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      apiVersion: "v1beta",
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }
  return cachedTtsAi;
}

export interface VoiceTurnInput {
  audioBase64?: string;
  mimeType?: string;
  text?: string;
  language?: SupportedLanguage;
  history?: Array<{ role: "user" | "assistant"; text: string }>;
}

export interface VoiceTurnResult {
  userTranscript: string;
  replyText: string;
  audioBase64: string | null;
  mimeType: string;
}

export async function handleVoiceTurn(
  input: VoiceTurnInput
): Promise<VoiceTurnResult> {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error(
      "GEMINI_API_KEY is not configured. Please add GEMINI_API_KEY in your environment settings."
    );
  }

  const ai = getAi();
  const ttsAi = getTtsAi();
  const language: SupportedLanguage =
    input.language === "fr" || input.language === "de" ? input.language : "en";

  let userText = (input.text ?? "").trim();

  if (!userText && input.audioBase64) {
    const transcribeResp = await ai.models.generateContent({
      model: "gemini-3.5-transcribe",
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: input.mimeType || "audio/wav",
              data: input.audioBase64,
            },
          },
          {
            text: "Transcribe the spoken audio accurately in its original language (English, French, or German). Return only the spoken words, or an empty string if silent/inaudible.",
          },
        ],
      },
    });
    userText = (transcribeResp.text ?? "").trim();
  }

  if (!userText) {
    return {
      userTranscript: "",
      replyText: "",
      audioBase64: null,
      mimeType: "audio/wav",
    };
  }

  const historyTurns = (input.history ?? [])
    .slice(-8)
    .filter((t) => t.text && t.text.trim())
    .map((t) => ({
      role: t.role === "assistant" ? "model" : "user",
      parts: [{ text: t.text.trim() }],
    }));

  const textResp = await ai.models.generateContent({
    model: "gemini-4-hydrogen",
    contents: [
      ...historyTurns,
      { role: "user", parts: [{ text: userText }] },
    ],
    config: {
      systemInstruction: buildSystemInstruction(language),
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
    },
  });

  const replyText = (textResp.text ?? "")
    .replace(/\*\*/g, "")
    .replace(/\*/g, "")
    .trim();

  if (!replyText) {
    return {
      userTranscript: userText,
      replyText: "",
      audioBase64: null,
      mimeType: "audio/wav",
    };
  }

  const styleByLang: Record<SupportedLanguage, string> = {
    en: "Warm, poised, articulate female executive assistant speaking fluent English",
    fr: "Warm, poised, articulate female executive assistant speaking fluent French",
    de: "Warm, poised, articulate female executive assistant speaking fluent German",
  };

  const ttsResp = await ttsAi.models.generateContent({
    model: "gemini-3.8-flash-lite-tts",
    contents: [
      {
        role: "user",
        parts: [
          {
            text: replyText,
            speechMetadata: {
              style: styleByLang[language],
            },
          },
        ],
      },
    ],
    config: {
      responseModalities: ["AUDIO"],
      speechConfig: {
        voiceConfig: {
          prebuiltVoiceConfig: { voiceName: "Kore" },
        },
      },
    },
  });

  const audioBase64 =
    ttsResp.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data ?? null;

  return {
    userTranscript: userText,
    replyText,
    audioBase64,
    mimeType: "audio/wav",
  };
}

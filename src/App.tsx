import { useState } from "react";
import { ArrowUpRight, Download, Mail, Phone } from "lucide-react";
import { VoiceStudio } from "./components/VoiceStudio";
import {
  CV_CONTENT,
  LANGUAGE_OPTIONS,
  type SupportedLanguage,
} from "./data/priscillaProfile";
import { useGeminiLiveVoice } from "./hooks/useGeminiLiveVoice";

const CV_PDF_URL = "/assets/aistudio/CV_Priscilla_TECHI_b9db4fe5.pdf";

export default function App() {
  const [language, setLanguage] = useState<SupportedLanguage>("en");
  const content = CV_CONTENT[language];

  const {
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
  } = useGeminiLiveVoice();

  const handleLanguageChange = (nextLang: SupportedLanguage) => {
    setLanguage(nextLang);
    if (status === "connected") {
      updateLanguage(nextLang);
    }
  };

  const handleStartVoice = (prompt?: string) => {
    void connect(language, prompt);
  };

  const handleAskIntroduction = () => {
    const studioEl = document.getElementById("voice-studio");
    studioEl?.scrollIntoView({ behavior: "smooth" });
    const introPrompt = content.studio.starters[0];
    if (status === "connected") {
      sendTextPrompt(introPrompt);
    } else {
      void connect(language, introPrompt);
    }
  };

  return (
    <div className="min-h-screen bg-white text-[#0B1C2C]">
      {/* Dark Blue Editorial Header & Voice Studio Hero */}
      <div className="bg-[#0B1C2C] text-white">
        {/* Strict 3-Zone Top Bar Contract */}
        <header className="mx-auto flex max-w-6xl items-center justify-between gap-8 border-b border-white/10 px-6 py-5 lg:px-8">
          <a
            href="#voice-studio"
            className="font-serif text-xl font-medium tracking-tight text-white whitespace-nowrap shrink-0"
          >
            Priscilla Techi
          </a>

          <nav
            aria-label="Primary"
            className="hidden md:flex items-center gap-7 text-sm text-slate-300"
          >
            <a
              href="#voice-studio"
              className="transition-colors hover:text-white hover:underline underline-offset-4 whitespace-nowrap shrink-0"
            >
              {content.nav.studio}
            </a>
            <a
              href="#experience"
              className="transition-colors hover:text-white hover:underline underline-offset-4 whitespace-nowrap shrink-0"
            >
              {content.nav.experience}
            </a>
            <a
              href="#education"
              className="transition-colors hover:text-white hover:underline underline-offset-4 whitespace-nowrap shrink-0"
            >
              {content.nav.education}
            </a>
            <a
              href="#contact"
              className="transition-colors hover:text-white hover:underline underline-offset-4 whitespace-nowrap shrink-0"
            >
              {content.nav.contact}
            </a>
          </nav>

          <a
            href={CV_PDF_URL}
            download="CV_Priscilla_TECHI.pdf"
            className="inline-flex items-center gap-2 rounded-lg bg-white px-4 py-2 text-xs font-medium text-[#0B1C2C] transition-colors hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white whitespace-nowrap shrink-0"
          >
            <Download className="h-3.5 w-3.5" />
            <span>{content.nav.downloadCv}</span>
          </a>
        </header>

        {/* Hero Split */}
        <section
          id="voice-studio"
          className="mx-auto max-w-6xl px-6 py-14 lg:px-8 lg:py-20"
        >
          <div className="grid grid-cols-1 items-stretch gap-12 lg:grid-cols-12 lg:gap-12">
            {/* Left Editorial Column */}
            <div className="flex flex-col justify-between lg:col-span-6">
              <div>
                <p className="text-xs tracking-wide text-slate-300">
                  {content.hero.kicker}
                </p>

                <h1
                  className="mt-4 font-serif text-4xl font-medium leading-[1.08] tracking-tight text-white sm:text-5xl lg:text-[3.5rem]"
                  style={{ textWrap: "balance" }}
                >
                  {content.hero.headline}
                </h1>

                <p className="mt-6 max-w-xl text-base leading-relaxed text-slate-200">
                  {content.hero.subtitle}
                </p>
              </div>

              <div className="mt-10 border-t border-white/10 pt-6">
                <p className="text-xs font-medium text-slate-300">
                  {content.hero.languageLabel}
                </p>
                <div
                  role="group"
                  aria-label={content.hero.languageLabel}
                  className="mt-3 inline-flex items-center gap-1 rounded-lg border border-white/15 bg-[#10253A] p-1"
                >
                  {LANGUAGE_OPTIONS.map((opt) => {
                    const active = language === opt.code;
                    return (
                      <button
                        key={opt.code}
                        type="button"
                        onClick={() => handleLanguageChange(opt.code)}
                        aria-pressed={active}
                        className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white whitespace-nowrap shrink-0 ${
                          active
                            ? "bg-white text-[#0B1C2C]"
                            : "text-slate-300 hover:text-white"
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>

                <p className="mt-4 text-xs tracking-wide text-slate-300">
                  {content.hero.quickMeta}
                </p>
              </div>
            </div>

            {/* Right Interactive Voice Studio */}
            <div className="lg:col-span-6">
              <VoiceStudio
                language={language}
                copy={content.studio}
                status={status}
                errorMessage={errorMessage}
                isMuted={isMuted}
                isSpeaking={isSpeaking}
                inputLevel={inputLevel}
                outputLevel={outputLevel}
                transcript={transcript}
                onStart={handleStartVoice}
                onStop={disconnect}
                onToggleMute={toggleMute}
                onSendText={sendTextPrompt}
              />
            </div>
          </div>
        </section>
      </div>

      {/* Full-Width 4-Column Highlights Strip on White */}
      <section className="border-b border-slate-200 bg-white">
        <div className="mx-auto grid max-w-6xl grid-cols-2 divide-y divide-slate-200 px-6 sm:grid-cols-4 sm:divide-x sm:divide-y-0 lg:px-8">
          {content.highlights.map((item, idx) => (
            <div
              key={item.label}
              className={`py-7 ${idx > 0 ? "sm:pl-8" : ""} sm:pr-6`}
            >
              <p className="font-serif text-3xl font-medium tracking-tight text-[#0B1C2C] tabular-nums">
                {item.value}
              </p>
              <p className="mt-1 text-xs text-slate-600">{item.label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Experience Section on Crisp White */}
      <main className="bg-white">
        <section
          id="experience"
          className="mx-auto max-w-6xl px-6 py-16 lg:px-8 lg:py-24"
        >
          <div className="max-w-2xl">
            <h2 className="font-serif text-3xl font-medium tracking-tight text-[#0B1C2C] sm:text-4xl">
              {content.sections.experienceTitle}
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-600">
              {content.sections.experienceSubtitle}
            </p>
          </div>

          <div className="mt-12 divide-y divide-slate-200 border-t border-b border-slate-200">
            {content.experiences.map((exp) => (
              <article
                key={`${exp.period}-${exp.organization}`}
                className="grid grid-cols-1 gap-4 py-8 lg:grid-cols-12 lg:gap-8"
              >
                <div className="lg:col-span-4">
                  <p className="text-sm font-medium text-[#0B1C2C] tabular-nums">
                    {exp.period}
                    {exp.duration ? (
                      <span className="font-normal text-slate-500">
                        {" "}
                        · {exp.duration}
                      </span>
                    ) : null}
                  </p>
                  <p className="mt-1 text-sm text-slate-600">{exp.organization}</p>
                  <p className="mt-0.5 text-xs text-slate-500">{exp.location}</p>
                </div>

                <div className="lg:col-span-8">
                  <h3 className="font-serif text-2xl font-medium tracking-tight text-[#0B1C2C]">
                    {exp.role}
                  </h3>
                  <ul className="mt-3 space-y-2.5 text-sm leading-relaxed text-slate-700">
                    {exp.highlights.map((bullet) => (
                      <li key={bullet} className="flex gap-3">
                        <span
                          aria-hidden="true"
                          className="mt-2 h-1 w-1 shrink-0 rounded-full bg-[#0B1C2C]/60"
                        />
                        <span>{bullet}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* Education & Capabilities Section on White */}
        <section
          id="education"
          className="mx-auto max-w-6xl border-t border-slate-200 px-6 py-16 lg:px-8 lg:py-24"
        >
          <div className="grid grid-cols-1 gap-16 lg:grid-cols-12 lg:gap-12">
            {/* Academic Path */}
            <div className="lg:col-span-7">
              <h2 className="font-serif text-3xl font-medium tracking-tight text-[#0B1C2C] sm:text-4xl">
                {content.sections.educationTitle}
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-600">
                {content.sections.educationSubtitle}
              </p>

              <div className="mt-10 divide-y divide-slate-200 border-t border-b border-slate-200">
                {content.education.map((edu) => (
                  <article key={`${edu.period}-${edu.degree}`} className="py-7">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <h3 className="font-serif text-2xl font-medium tracking-tight text-[#0B1C2C]">
                        {edu.degree}
                      </h3>
                      <span className="text-xs font-medium text-slate-500 tabular-nums">
                        {edu.period}
                      </span>
                    </div>
                    <p className="mt-1 text-sm text-slate-700">
                      {edu.institution} · {edu.location}
                    </p>
                    <ul className="mt-3 space-y-1.5 text-sm leading-relaxed text-slate-600">
                      {edu.details.map((detail) => (
                        <li key={detail}>{detail}</li>
                      ))}
                    </ul>
                  </article>
                ))}
              </div>
            </div>

            {/* Competencies, Languages, Tools & Interests */}
            <div className="space-y-10 lg:col-span-5 lg:pl-10">
              <div>
                <h3 className="font-serif text-2xl font-medium tracking-tight text-[#0B1C2C]">
                  {content.sections.competenciesTitle}
                </h3>
                <ul className="mt-4 space-y-2 text-sm text-slate-700">
                  {content.competencies.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>

              <div className="border-t border-slate-200 pt-8">
                <h3 className="font-serif text-2xl font-medium tracking-tight text-[#0B1C2C]">
                  {content.sections.languagesTitle}
                </h3>
                <ul className="mt-4 space-y-2 text-sm text-slate-700">
                  {content.languages.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>

              <div className="border-t border-slate-200 pt-8">
                <h3 className="font-serif text-2xl font-medium tracking-tight text-[#0B1C2C]">
                  {content.sections.toolsTitle}
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-slate-700">
                  {content.tools.join(" · ")}
                </p>
              </div>

              <div className="border-t border-slate-200 pt-8">
                <h3 className="font-serif text-2xl font-medium tracking-tight text-[#0B1C2C]">
                  {content.sections.interestsTitle}
                </h3>
                <ul className="mt-4 space-y-2 text-sm text-slate-700">
                  {content.interests.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Minimalist Dark Blue Contact Footer */}
      <footer id="contact" className="bg-[#0B1C2C] text-white">
        <div className="mx-auto max-w-6xl px-6 py-16 lg:px-8 lg:py-20">
          <div className="grid grid-cols-1 items-end gap-10 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <h2 className="font-serif text-3xl font-medium tracking-tight text-white sm:text-4xl">
                {content.sections.contactTitle}
              </h2>
              <p className="mt-3 max-w-lg text-sm leading-relaxed text-slate-300">
                {content.sections.contactSubtitle}
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-x-8 gap-y-3 text-sm text-slate-200">
                <a
                  href={`tel:${content.contact.phone.replace(/\s+/g, "")}`}
                  className="inline-flex items-center gap-2 transition-colors hover:text-white"
                >
                  <Phone className="h-4 w-4 text-slate-400" />
                  <span className="tabular-nums">{content.contact.phone}</span>
                </a>
                <a
                  href={`mailto:${content.contact.email}`}
                  className="inline-flex items-center gap-2 transition-colors hover:text-white"
                >
                  <Mail className="h-4 w-4 text-slate-400" />
                  <span>{content.contact.email}</span>
                </a>
                <a
                  href={content.contact.linkedinUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 transition-colors hover:text-white"
                >
                  <span>{content.contact.linkedinLabel}</span>
                  <ArrowUpRight className="h-4 w-4 text-slate-400" />
                </a>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 lg:col-span-5 lg:justify-end">
              <button
                type="button"
                onClick={handleAskIntroduction}
                className="rounded-lg bg-white px-5 py-2.5 text-xs font-medium text-[#0B1C2C] transition-colors hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white whitespace-nowrap shrink-0"
              >
                {content.sections.askIntroButton}
              </button>
              <a
                href={CV_PDF_URL}
                download="CV_Priscilla_TECHI.pdf"
                className="inline-flex items-center gap-2 rounded-lg border border-white/25 px-4 py-2.5 text-xs font-medium text-white transition-colors hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white whitespace-nowrap shrink-0"
              >
                <Download className="h-3.5 w-3.5" />
                <span>{content.nav.downloadCv}</span>
              </a>
            </div>
          </div>

          <div className="mt-12 flex flex-col justify-between gap-4 border-t border-white/10 pt-6 text-xs text-slate-400 sm:flex-row sm:items-center">
            <span>Priscilla Techi · International Key Account Manager</span>
            <span>{content.contact.ageAndMobility}</span>
          </div>
        </div>
      </footer>
    </div>
  );
}

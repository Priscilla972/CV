export type SupportedLanguage = "en" | "fr" | "de";

export interface ExperienceItem {
  period: string;
  duration?: string;
  role: string;
  organization: string;
  location: string;
  highlights: string[];
}

export interface EducationItem {
  period: string;
  degree: string;
  institution: string;
  location: string;
  details: string[];
}

export interface LocalizedContent {
  nav: {
    studio: string;
    experience: string;
    education: string;
    contact: string;
    downloadCv: string;
  };
  hero: {
    kicker: string;
    headline: string;
    subtitle: string;
    languageLabel: string;
    quickMeta: string;
  };
  studio: {
    title: string;
    voiceLabel: string;
    idleHint: string;
    connecting: string;
    listening: string;
    speaking: string;
    muted: string;
    startButton: string;
    endButton: string;
    muteButton: string;
    unmuteButton: string;
    inputPlaceholder: string;
    sendLabel: string;
    transcriptEmpty: string;
    youLabel: string;
    assistantLabel: string;
    startersLabel: string;
    starters: string[];
  };
  highlights: {
    value: string;
    label: string;
  }[];
  sections: {
    experienceTitle: string;
    experienceSubtitle: string;
    educationTitle: string;
    educationSubtitle: string;
    competenciesTitle: string;
    languagesTitle: string;
    toolsTitle: string;
    interestsTitle: string;
    contactTitle: string;
    contactSubtitle: string;
    askIntroButton: string;
  };
  experiences: ExperienceItem[];
  education: EducationItem[];
  competencies: string[];
  languages: string[];
  tools: string[];
  interests: string[];
  contact: {
    ageAndMobility: string;
    phone: string;
    email: string;
    linkedinLabel: string;
    linkedinUrl: string;
  };
}

export const LANGUAGE_OPTIONS: { code: SupportedLanguage; label: string }[] = [
  { code: "en", label: "English" },
  { code: "fr", label: "Français" },
  { code: "de", label: "Deutsch" },
];

export const CV_CONTENT: Record<SupportedLanguage, LocalizedContent> = {
  en: {
    nav: {
      studio: "Voice Studio",
      experience: "Experience",
      education: "Education",
      contact: "Contact",
      downloadCv: "Download CV",
    },
    hero: {
      kicker: "International Key Account Manager · Paris",
      headline: "Meet Priscilla Techi, in your language.",
      subtitle:
        "Master's student in Business Engineering with 4+ years of combined experience across B2B sales, export development, and international retail activation. Converse live in English, French, or German.",
      languageLabel: "Conversation language",
      quickMeta: "English C1 (TOEIC 970/990) · French Native · German B1",
    },
    studio: {
      title: "Priscilla 2.0",
      voiceLabel: "Executive Voice Assistant · Female Professional Voice",
      idleHint:
        "Start a live conversation or choose a topic below to hear about Priscilla's career, KPI methodology, and international readiness.",
      connecting: "Connecting to voice session…",
      listening: "Listening — speak naturally",
      speaking: "Speaking",
      muted: "Microphone muted",
      startButton: "Start Voice Conversation",
      endButton: "End Conversation",
      muteButton: "Mute Mic",
      unmuteButton: "Unmute Mic",
      inputPlaceholder: "Or type a question for Priscilla 2.0…",
      sendLabel: "Send",
      transcriptEmpty: "Live conversation transcript will appear here.",
      youLabel: "You",
      assistantLabel: "Priscilla 2.0",
      startersLabel: "Suggested topics",
      starters: [
        "Introduce Priscilla's background in 30 seconds.",
        "Tell me about her retail activations at Les Secrets de Loly.",
        "How does her export and international education fit a Key Account role?",
      ],
    },
    highlights: [
      { value: "4+ Years", label: "B2B Sales, Export & Retail" },
      { value: "970 / 990", label: "TOEIC Score · C1 English" },
      { value: "5 Markets", label: "FR, UK, BE, CH & ES Accounts" },
      { value: "2027", label: "ESCE Business Engineering" },
    ],
    sections: {
      experienceTitle: "Professional Experience",
      experienceSubtitle:
        "Commercial execution across key account management, trade promotion, and international travel retail.",
      educationTitle: "Education",
      educationSubtitle:
        "Academic grounding in international commerce, luxury marketing, and business engineering.",
      competenciesTitle: "Core Competencies",
      languagesTitle: "Languages",
      toolsTitle: "IT & CRM Tools",
      interestsTitle: "Volunteering & Interests",
      contactTitle: "Direct Contact",
      contactSubtitle:
        "Available for international key account, business development, and retail activation opportunities.",
      askIntroButton: "Ask Priscilla 2.0 for an Introduction",
    },
    experiences: [
      {
        period: "2025 – 2027",
        duration: "Apprenticeship",
        role: "Key Account Manager Assistant",
        organization: "Les Secrets de Loly",
        location: "Paris",
        highlights: [
          "Business Analytics & KPI Monitoring: Tracked and analyzed commercial KPIs (Sell-In, Sell-Out, Sell-Through, Market Share) to produce monthly performance reports across France, UK, Belgium, Switzerland, and Spain.",
          "Retail Activation: Spearheaded 4 major retail events, including Sephora Gold Weeks and the Champs-Élysées Flagship podium (promoter recruitment, sales target setting, and sales kick-offs).",
          "Cross-Functional Collaboration: Partnered with Marketing, Communication, Training, and Supply Chain teams to resolve commercial challenges.",
        ],
      },
      {
        period: "2024",
        duration: "6 months · Internship",
        role: "Export Sales Assistant",
        organization: "CCI Paris Île-de-France · Team France Export",
        location: "Paris International Services",
        highlights: [
          "International Trade Show (SIAL Paris 2024): Promoted the event, organized workshops, and coordinated B2B matchmaking meetings between French and international companies.",
          "Export Business Development: Supported International Advisors with B2B prospecting, preparing export meetings, and drafting commercial proposals.",
        ],
      },
      {
        period: "2023",
        duration: "4 months · Internship",
        role: "Receptionist",
        organization: "Center Parc Villages Nature Paris",
        location: "Bailly-Romainvillier",
        highlights: [
          "Customer Experience & Operations: Managed guest check-in and check-out, resolved customer disputes, and collected satisfaction feedback within a 20-person front-office team.",
        ],
      },
      {
        period: "2022 – 2024",
        duration: "Student Job",
        role: "Sales Advisor",
        organization: "Air de Paris (Lagardère)",
        location: "Roissy Charles de Gaulle Airport",
        highlights: [
          "International Client Advisory: Advised an international clientele in a fast-paced Travel Retail environment.",
          "Sales & Upselling Performance: Maximized average basket value through proactive cross-selling and upselling techniques while managing multi-currency transactions.",
        ],
      },
    ],
    education: [
      {
        period: "2022 – 2027",
        degree: "Master's in Business Engineering",
        institution: "ESCE (École Supérieure du Commerce Extérieur) · Omnes Group",
        location: "La Défense",
        details: [
          "Relevant courses: Project Management, Sales Techniques, Finance, International Management.",
          "International Project (2025): Project Manager for a team of 3 students developing international partnerships for CLOE France.",
        ],
      },
      {
        period: "2024",
        degree: "International Business Certificate",
        institution: "ISM Köln (International School of Management)",
        location: "Köln, Germany",
        details: [
          "Relevant courses: Crisis Management, Strategic Controlling, Marketing of Luxury Goods & Fashion, Brand Management.",
        ],
      },
      {
        period: "2022",
        degree: "General Baccalaureate, European English Section",
        institution: "Jean Rostand Highschool",
        location: "Villepinte, France",
        details: ["With distinctions, Latin option."],
      },
    ],
    competencies: [
      "Sell-In / Sell-Out Analysis",
      "Cross-functional Project Management",
      "B2B Sales Prospecting",
      "Organisation",
      "Teamwork",
    ],
    languages: [
      "French — Native",
      "English — C1 (970/990 TOEIC, March 2025)",
      "German — B1",
      "Spanish — A1",
    ],
    tools: ["Salesforce CRM", "Microsoft Office / Excel", "Canva"],
    interests: [
      "Volunteering — Croix Rouge",
      "Sports — Taekwondo (blue belt), Caribbean dance",
      "Culture — Escape Games, Greco-Roman mythology, Jewelry",
    ],
    contact: {
      ageAndMobility: "22 years old · Driver's license (Category B), personal vehicle",
      phone: "+33 7 82 94 26 52",
      email: "priscilla972tec@hotmail.com",
      linkedinLabel: "linkedin.com/in/priscilla-techi-",
      linkedinUrl: "https://www.linkedin.com/in/priscilla-techi-",
    },
  },

  fr: {
    nav: {
      studio: "Studio Vocal",
      experience: "Expériences",
      education: "Formation",
      contact: "Contact",
      downloadCv: "Télécharger le CV",
    },
    hero: {
      kicker: "International Key Account Manager · Paris",
      headline: "Découvrez Priscilla Techi, dans votre langue.",
      subtitle:
        "Étudiante en Master Ingénierie d'Affaires avec plus de 4 ans d'expérience combinée en vente B2B, développement export et retail. Échangez en direct en anglais, français ou allemand.",
      languageLabel: "Langue de conversation",
      quickMeta: "Anglais C1 (TOEIC 970/990) · Français natif · Allemand B1",
    },
    studio: {
      title: "Priscilla 2.0",
      voiceLabel: "Assistante Vocale Exécutive · Voix Féminine",
      idleHint:
        "Lancez une conversation vocale en direct ou choisissez un thème ci-dessous pour découvrir le parcours et les réalisations de Priscilla.",
      connecting: "Connexion à la session vocale…",
      listening: "À l'écoute — parlez naturellement",
      speaking: "Réponse en cours",
      muted: "Microphone coupé",
      startButton: "Démarrer la conversation",
      endButton: "Terminer la session",
      muteButton: "Couper le micro",
      unmuteButton: "Activer le micro",
      inputPlaceholder: "Ou posez votre question à Priscilla 2.0…",
      sendLabel: "Envoyer",
      transcriptEmpty: "La transcription en direct apparaîtra ici.",
      youLabel: "Vous",
      assistantLabel: "Priscilla 2.0",
      startersLabel: "Sujets suggérés",
      starters: [
        "Présentez le profil de Priscilla en 30 secondes.",
        "Parlez-moi de ses activations retail chez Les Secrets de Loly.",
        "Quel est son parcours à l'export et en Allemagne ?",
      ],
    },
    highlights: [
      { value: "4+ ans", label: "Vente B2B, Export & Retail" },
      { value: "970 / 990", label: "Score TOEIC · Anglais C1" },
      { value: "5 Marchés", label: "FR, UK, BE, CH & ES" },
      { value: "2027", label: "Master ESCE La Défense" },
    ],
    sections: {
      experienceTitle: "Expériences Professionnelles",
      experienceSubtitle:
        "Pilotage de grands comptes internationaux, développement export et animations retail d'envergure.",
      educationTitle: "Formation Académique",
      educationSubtitle:
        "Parcours en commerce international, marketing du luxe et ingénierie d'affaires.",
      competenciesTitle: "Compétences Clés",
      languagesTitle: "Langues",
      toolsTitle: "Outils & CRM",
      interestsTitle: "Engagements & Centres d'intérêt",
      contactTitle: "Contact Direct",
      contactSubtitle:
        "Disponible pour échanger autour d'opportunités en gestion de grands comptes internationaux et développement commercial.",
      askIntroButton: "Demander une présentation à Priscilla 2.0",
    },
    experiences: [
      {
        period: "2025 – 2027",
        duration: "Alternance",
        role: "Assistante Key Account Manager",
        organization: "Les Secrets de Loly",
        location: "Paris",
        highlights: [
          "Analyse Business & Suivi des KPI : Suivi et analyse des indicateurs commerciaux (Sell-In, Sell-Out, Sell-Through, Parts de marché) pour les rapports mensuels sur les comptes internationaux (France, Royaume-Uni, Belgique, Suisse, Espagne).",
          "Activation Retail : Pilotage de 4 événements majeurs, dont les Sephora Gold Weeks et le podium Flagship Champs-Élysées (recrutement d'animateurs, objectifs de vente et kick-offs).",
          "Collaboration Transverse : Coordination avec les équipes Marketing, Communication, Formation et Supply Chain.",
        ],
      },
      {
        period: "2024",
        duration: "6 mois · Stage",
        role: "Assistante Commerciale Export",
        organization: "CCI Paris Île-de-France · Team France Export",
        location: "Paris Services Internationaux",
        highlights: [
          "Salon International (SIAL Paris 2024) : Promotion de l'événement, organisation d'ateliers et coordination de rendez-vous B2B entre entreprises françaises et internationales.",
          "Développement Export : Appui aux conseillers internationaux pour la prospection B2B, la préparation des rendez-vous et la rédaction de propositions commerciales.",
        ],
      },
      {
        period: "2023",
        duration: "4 mois · Stage",
        role: "Réceptionniste",
        organization: "Center Parc Villages Nature Paris",
        location: "Bailly-Romainvillier",
        highlights: [
          "Expérience Client & Opérations : Gestion des arrivées et départs, résolution des litiges clients et collecte des retours de satisfaction au sein d'une équipe de 20 personnes.",
        ],
      },
      {
        period: "2022 – 2024",
        duration: "Job étudiant",
        role: "Conseillère de Vente",
        organization: "Air de Paris (Lagardère)",
        location: "Aéroport Roissy Charles de Gaulle",
        highlights: [
          "Conseil Clientèle Internationale : Accompagnement d'une clientèle internationale dans un environnement Travel Retail exigeant.",
          "Performance Commerciale : Optimisation du panier moyen via des techniques proactives de vente additionnelle et de montée en gamme, avec gestion multi-devises.",
        ],
      },
    ],
    education: [
      {
        period: "2022 – 2027",
        degree: "Master en Ingénierie d'Affaires",
        institution: "ESCE (École Supérieure du Commerce Extérieur) · Groupe Omnes",
        location: "La Défense",
        details: [
          "Cours clés : Gestion de projet, Techniques de vente, Finance, Management international.",
          "Projet International (2025) : Cheffe de projet pour une équipe de 3 étudiants, développement de partenariats internationaux pour CLOE France.",
        ],
      },
      {
        period: "2024",
        degree: "International Business Certificate",
        institution: "ISM Köln (International School of Management)",
        location: "Cologne, Allemagne",
        details: [
          "Cours clés : Gestion de crise, Contrôle stratégique, Marketing du luxe et de la mode, Brand Management.",
        ],
      },
      {
        period: "2022",
        degree: "Baccalauréat Général, Section Européenne Anglais",
        institution: "Lycée Jean Rostand",
        location: "Villepinte, France",
        details: ["Mention, option Latin."],
      },
    ],
    competencies: [
      "Analyse Sell-In / Sell-Out",
      "Gestion de projet transverse",
      "Prospection commerciale B2B",
      "Organisation",
      "Travail d'équipe",
    ],
    languages: [
      "Français — Langue maternelle",
      "Anglais — Niveau C1 (TOEIC 970/990, mars 2025)",
      "Allemand — Niveau B1",
      "Espagnol — Niveau A1",
    ],
    tools: ["Salesforce CRM", "Microsoft Office / Excel", "Canva"],
    interests: [
      "Bénévolat — Croix-Rouge",
      "Sports — Taekwondo (ceinture bleue), Danse caribéenne",
      "Culture — Escape Games, Mythologie gréco-romaine, Joaillerie",
    ],
    contact: {
      ageAndMobility: "22 ans · Permis B avec véhicule personnel",
      phone: "+33 7 82 94 26 52",
      email: "priscilla972tec@hotmail.com",
      linkedinLabel: "linkedin.com/in/priscilla-techi-",
      linkedinUrl: "https://www.linkedin.com/in/priscilla-techi-",
    },
  },

  de: {
    nav: {
      studio: "Sprachstudio",
      experience: "Erfahrung",
      education: "Ausbildung",
      contact: "Kontakt",
      downloadCv: "Lebenslauf PDF",
    },
    hero: {
      kicker: "International Key Account Manager · Paris",
      headline: "Lernen Sie Priscilla Techi in Ihrer Sprache kennen.",
      subtitle:
        "Masterstudentin im Bereich Business Engineering mit über 4 Jahren kombinierter Erfahrung in B2B-Vertrieb, Exportentwicklung und Retail. Sprechen Sie live auf Englisch, Französisch oder Deutsch.",
      languageLabel: "Gesprächssprache",
      quickMeta: "Englisch C1 (TOEIC 970/990) · Französisch Muttersprache · Deutsch B1",
    },
    studio: {
      title: "Priscilla 2.0",
      voiceLabel: "Executive Sprachassistentin · Weibliche Stimme",
      idleHint:
        "Starten Sie ein Live-Gespräch oder wählen Sie unten ein Thema aus, um mehr über Priscillas Werdegang und Erfolge zu erfahren.",
      connecting: "Verbindung zur Sprachsitzung wird hergestellt…",
      listening: "Hört zu — sprechen Sie frei",
      speaking: "Spricht",
      muted: "Mikrofon stummgeschaltet",
      startButton: "Sprachgespräch starten",
      endButton: "Gespräch beenden",
      muteButton: "Mikrofon stumm",
      unmuteButton: "Mikrofon aktiv",
      inputPlaceholder: "Oder fragen Sie Priscilla 2.0 schriftlich…",
      sendLabel: "Senden",
      transcriptEmpty: "Das Live-Transkript erscheint hier.",
      youLabel: "Sie",
      assistantLabel: "Priscilla 2.0",
      startersLabel: "Gesprächsthemen",
      starters: [
        "Stellen Sie Priscillas Profil in 30 Sekunden vor.",
        "Welche Retail-Aktivierungen hat sie bei Les Secrets de Loly geleitet?",
        "Welche Erfahrungen hat sie im Export und in Deutschland gesammelt?",
      ],
    },
    highlights: [
      { value: "4+ Jahre", label: "B2B-Vertrieb, Export & Retail" },
      { value: "970 / 990", label: "TOEIC-Ergebnis · Englisch C1" },
      { value: "5 Märkte", label: "FR, UK, BE, CH & ES" },
      { value: "2027", label: "ESCE Business Engineering" },
    ],
    sections: {
      experienceTitle: "Berufserfahrung",
      experienceSubtitle:
        "Internationale Key-Account-Betreuung, Exportförderung und großangelegte Retail-Aktivierungen.",
      educationTitle: "Ausbildung",
      educationSubtitle:
        "Akademische Laufbahn in internationalem Handel, Luxusmarketing und Business Engineering.",
      competenciesTitle: "Kernkompetenzen",
      languagesTitle: "Sprachen",
      toolsTitle: "IT & CRM-Systeme",
      interestsTitle: "Engagement & Interessen",
      contactTitle: "Direktkontakt",
      contactSubtitle:
        "Verfügbar für Positionen im internationalen Key Account Management, Business Development und Retail.",
      askIntroButton: "Vorstellung von Priscilla 2.0 anfordern",
    },
    experiences: [
      {
        period: "2025 – 2027",
        duration: "Duales Masterstudium",
        role: "Key Account Manager Assistant",
        organization: "Les Secrets de Loly",
        location: "Paris",
        highlights: [
          "Business Analytics & KPI-Monitoring: Auswertung kommerzieller KPIs (Sell-In, Sell-Out, Sell-Through, Marktanteil) für monatliche Performance-Berichte in Frankreich, Großbritannien, Belgien, der Schweiz und Spanien.",
          "Retail-Aktivierung: Leitung von 4 großen Retail-Events, darunter Sephora Gold Weeks und das Flagship-Podium auf den Champs-Élysées (Promoter-Recruiting, Zielvorgaben und Sales Kick-offs).",
          "Bereichsübergreifende Zusammenarbeit: Enge Abstimmung mit Marketing, Kommunikation, Training und Supply Chain.",
        ],
      },
      {
        period: "2024",
        duration: "6 Monate · Praktikum",
        role: "Export Sales Assistant",
        organization: "CCI Paris Île-de-France · Team France Export",
        location: "Paris International Services",
        highlights: [
          "Internationale Fachmesse (SIAL Paris 2024): Vermarktung der Messe, Organisation von Workshops und Koordination von B2B-Matchmaking-Terminen zwischen französischen und internationalen Unternehmen.",
          "Export-Geschäftsentwicklung: Unterstützung der Exportberater bei B2B-Akquise, Meeting-Vorbereitung und Angebotserstellung.",
        ],
      },
      {
        period: "2023",
        duration: "4 Monate · Praktikum",
        role: "Rezeptionistin",
        organization: "Center Parc Villages Nature Paris",
        location: "Bailly-Romainvillier",
        highlights: [
          "Kundenerlebnis & Betrieb: Betreuung von Check-in/Check-out, Konfliktlösung und Erhebung von Kundenzufriedenheit in einem 20-köpfigen Front-Office-Team.",
        ],
      },
      {
        period: "2022 – 2024",
        duration: "Studentenjob",
        role: "Verkaufsberaterin",
        organization: "Air de Paris (Lagardère)",
        location: "Flughafen Roissy Charles de Gaulle",
        highlights: [
          "Internationale Kundenberatung: Beratung eines internationalen Publikums im schnelllebigen Travel-Retail-Umfeld.",
          "Umsatz- & Upselling-Performance: Steigerung des durchschnittlichen Warenkorbs durch proaktives Cross- und Upselling sowie Mehrwährungstransaktionen.",
        ],
      },
    ],
    education: [
      {
        period: "2022 – 2027",
        degree: "Master in Business Engineering",
        institution: "ESCE (École Supérieure du Commerce Extérieur) · Omnes Group",
        location: "La Défense",
        details: [
          "Schwerpunkte: Projektmanagement, Vertriebstechniken, Finanzen, Internationales Management.",
          "Internationales Projekt (2025): Projektleiterin eines 3-köpfigen Teams zum Aufbau internationaler Partnerschaften für CLOE France.",
        ],
      },
      {
        period: "2024",
        degree: "International Business Certificate",
        institution: "ISM Köln (International School of Management)",
        location: "Köln, Deutschland",
        details: [
          "Schwerpunkte: Krisenmanagement, Strategisches Controlling, Marketing für Luxusgüter & Mode, Markenführung.",
        ],
      },
      {
        period: "2022",
        degree: "Allgemeines Abitur, Europäischer Englischzweig",
        institution: "Lycée Jean Rostand",
        location: "Villepinte, Frankreich",
        details: ["Mit Auszeichnung, Wahlfach Latein."],
      },
    ],
    competencies: [
      "Sell-In / Sell-Out Analyse",
      "Funktionsübergreifendes Projektmanagement",
      "B2B-Vertriebsakquise",
      "Organisation",
      "Teamarbeit",
    ],
    languages: [
      "Französisch — Muttersprache",
      "Englisch — Niveau C1 (970/990 TOEIC, März 2025)",
      "Deutsch — Niveau B1",
      "Spanisch — Niveau A1",
    ],
    tools: ["Salesforce CRM", "Microsoft Office / Excel", "Canva"],
    interests: [
      "Ehrenamt — Croix Rouge (Rotes Kreuz)",
      "Sport — Taekwondo (Blaugurt), Karibischer Tanz",
      "Kultur — Escape Games, Griechisch-römische Mythologie, Schmuck",
    ],
    contact: {
      ageAndMobility: "22 Jahre · Führerschein (Klasse B) mit eigenem Fahrzeug",
      phone: "+33 7 82 94 26 52",
      email: "priscilla972tec@hotmail.com",
      linkedinLabel: "linkedin.com/in/priscilla-techi-",
      linkedinUrl: "https://www.linkedin.com/in/priscilla-techi-",
    },
  },
};

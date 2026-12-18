// ------------------------------------------------------------------
// Tailored versions of my résumé, for applications. Each starts from
// app/data/resume.ts and swaps in the bullets, order and skills that
// suit one kind of role. The site never shows these.
//
//     npm run resumes:tailored     (writes resumes-out/<version>.pdf)
//
// Every claim here is true and checkable: numbers about Ten Deep come
// from its code (github.com/RyanRaiSaini/Ten-Deep) or from Ryan.
// SQL is not a skill of mine: never list it.
// ------------------------------------------------------------------

import type { resume as Base, ResumeEntry, ResumeSection } from "./resume";

type Resume = typeof Base;

export type VersionId = "dataeng" | "data" | "product" | "software" | "ai" | "qa" | "fanatics";

export const versionNames: Record<VersionId, string> = {
  dataeng: "Data engineering",
  data: "Data & analytics",
  product: "Product management",
  software: "Software engineering",
  ai: "AI & machine learning",
  qa: "QA, test & automation",
  fanatics: "Fanatics (product, sports & collectibles)",
};

// Takes the base résumé (passed in, so this file can be run by plain
// Node without resolving imports) and returns every version.
export function makeVersions(resume: Resume): Record<VersionId, Resume> {
  // ---- the pieces each version is put together from ----

  const education = resume.sections[0];

  const bhive = (bullets: string[]): ResumeEntry => ({
    title: "AI Data Engineer Intern · BHive, City of Brampton · Brampton, ON",
    date: "Jun. 2026 – Aug. 2026",
    subtitle: "",
    location: "",
    bullets,
  });

  const bdc = (bullets: string[]): ResumeEntry => ({
    title: "Logistics & Operations (Part-Time) · Bleeding Disorders Canada · Ontario",
    date: "Oct. 2024 – Present",
    subtitle: "",
    location: "",
    bullets,
  });

  const tenDeep = (tools: string, bullets: string[]): ResumeEntry => ({
    title: `Ten Deep | ${tools}`,
    date: "Nov. 2026 – Present",
    subtitle: "",
    location: "",
    bullets,
  });

  const empyrean = (bullets: string[]): ResumeEntry => ({
    title: "Empyrean | Python, PyTorch, YOLO11, MediaPipe, OpenCV, Grok Vision, FastAPI",
    date: "Nov. 2026",
    subtitle: "",
    location: "",
    bullets,
  });

  const makeAWish = (bullets: string[]): ResumeEntry => ({
    title: "Youth Advisory Board Member · Make-A-Wish Canada · Toronto, ON",
    date: "Aug. 2026 – Present",
    subtitle: "",
    location: "",
    bullets,
  });

  const baseWish = resume.sections.find((s) => s.heading === "Leadership")!.entries[0];

  const awards = resume.skills.find((s) => s.label === "Awards")!;

  function build(sections: ResumeSection[], skills: { label: string; value: string }[]): Resume {
    return { ...resume, sections: [education, ...sections], skills: [...skills, awards] };
  }

  // ---- shared bullets ----

  const B = {
    bhivePipeline:
      "Built an AI-assisted research and filtering pipeline in **Python**, Java and Excel that screened **6,000+** Brampton companies and surfaced prospects aligned with BHive projects and sales priorities",
    bhiveRegistry:
      "Structured the research into a shared registry (industry, headcount, revenue, sources) so the team could filter prospects and build project-specific outreach lists",
    bhiveVendors:
      "Evaluated technology vendors across construction, healthcare, manufacturing and trucking, supporting discussions with **Procore, Rockwell Automation and SOTI** through research, demos and follow-ups",
    bhiveOutreach: "Ran a personalized outreach program of **300+ emails** and supported onboarding for **50+ startups**",
    bdcEvents:
      "Coordinated community events including the “Just the Dads” weekend for **50+** families, managing logistics and allocating **$7,500** in funding from **Bayer, Pfizer** and local nonprofits",
    bdcComms:
      "Wrote website articles and produced marketing materials and public calls for **125+** vendors, coordinating sponsor communications for **150+** families and partners",
    tdLaunch:
      "Designed and launched an NBA draft-and-simulation game that reached a peak of **350+ players**, built on **20,000+ real player-seasons** (1957–2026) with real contracts and an 82-game season engine",
    tdData:
      "Built a **Python** data pipeline that fits every player’s rating to real Basketball-Reference statistics and honours (usage, win shares, All-NBA), keeping 2026–27 rosters current",
    tdLive:
      "Shipped live multiplayer draft rooms for up to **8 players** that stay in sync in under a second (**800 ms** updates on a shared server clock), backed by **700+ automated tests** and released in **11 languages**",
    tdEtl:
      "Built a **Python** (NumPy) batch pipeline that ingests Basketball-Reference season, team and salary pages for **1957–2026**, cleans and joins them by player, season and team, and writes **20,000+ player-seasons** to one versioned module per season",
    tdModel:
      "Rated every player with a formula fitted to hand-checked ratings (box plus-minus, usage, win shares, honours), with a separate fit for pre-1984 seasons whose stats were never recorded, and real contracts scaled to each season’s cap",
    tdIngest:
      "Designed an idempotent event-ingestion API on Vercel serverless functions and blob storage: each event is validated, rate-limited and stored once per (event, day, anonymous player), so retries never double-count and no personal data is kept",
    tdTests:
      "Wrote **700+ automated tests** (Vitest unit tests, Playwright end-to-end flows, API fuzzing and long-running soak tests) that gate every release of the game and its server",
    tdAgents:
      "Directed development with AI coding agents (Claude Code): wrote the specs and acceptance tests, reviewed every change and decided what shipped",
    tdProduct:
      "Own the product end to end, from discovery and specs to testing and launch: daily and weekly challenges, a career mode and live rooms, prioritized from player analytics and feedback",
    tdCards:
      "Designed a **digital collectible card** system: player cards in **6 tiers and 7 finishes** (holo to cosmic) with **published pull odds**, duplicates that level cards up, and share links that unfurl into card images",
    empLead:
      "Led a team of four at HackUMass XIV to build **AI-powered smart glasses** for blind and low-vision users that name what the wearer touches down to the brand; won the **SpaceXSI “Hackathon A-Team”** prize",
    empPipeline:
      "Architected a **10-module real-time vision pipeline**; fine-tuned YOLO11 to **0.885 mAP50** and reached **90% brand-level accuracy** at a **435 ms** median response, across **25,000+ lines** and **330+ tests**",
    empModel:
      "Fine-tuned **YOLO11** on 8 custom objects to **0.885 mAP50** and combined it with MediaPipe hand tracking and Grok Vision, reaching **90% brand-level accuracy** (54/60) at a **435 ms** median response",
    empEng: "Architected a **10-module real-time pipeline** in **FastAPI**, shipping **25,000+ lines** across **32 merged PRs** with **330+ automated tests**",
    wishBoard:
      "Represent youth wish recipients on Make-A-Wish Canada’s national advisory board (STARboard), speaking with **100+ sponsors** and supporting fundraising events that raised **$50,000+** for wishes",
    wishAllStar:
      "Selected for a Make-A-Wish experience at NBA All-Star 2026 in Los Angeles, interviewing **Kevin Durant, Shai Gilgeous-Alexander, Adam Silver** and **Magic Johnson** for a published story on sports inclusion",
  };

  const tools = {
    general: "TypeScript, React Native, Expo, Python, Upstash Redis, Vercel",
    data: "Python, TypeScript, React Native, Upstash Redis, Vercel",
    test: "TypeScript, Vitest, Playwright, Python, Upstash Redis, Vercel",
  };

  const dataTools = "Python, NumPy, TypeScript, Vercel Functions, Blob storage, Upstash Redis";

  const leadership: ResumeSection = { heading: "Leadership", entries: [baseWish] };

  // ---- the versions ----

  return {
    // Data engineering: pipelines, ETL, ingestion and data platforms.
    // Evidence: scripts/rosters (batch ETL) and api/metrics.ts
    // (idempotent ingestion) in Ten Deep; BHive's research pipeline.
    dataeng: build(
      [
        { heading: "Projects", entries: [tenDeep(dataTools, [B.tdEtl, B.tdModel, B.tdIngest, B.tdLaunch]), empyrean([B.empPipeline])] },
        { heading: "Experience", entries: [bhive([B.bhivePipeline, B.bhiveRegistry]), bdc([B.bdcEvents])] },
        leadership,
      ],
      [
        { label: "Languages", value: "Python, TypeScript, JavaScript, Java, Racket" },
        { label: "Data Engineering", value: "Batch ETL, web scraping, data cleaning, joins and validation, idempotent event ingestion, NumPy, pandas, Excel" },
        { label: "Tools & Platforms", value: "Git/GitHub, Vercel (Functions, Blob), Upstash Redis, FastAPI, Claude Code, Cursor" },
      ],
    ),

    // Banks' data, analytics and data-specialist roles
    data: build(
      [
        { heading: "Experience", entries: [bhive([B.bhivePipeline, B.bhiveRegistry, B.bhiveVendors]), bdc([B.bdcEvents, B.bdcComms])] },
        { heading: "Projects", entries: [tenDeep(tools.data, [B.tdData, B.tdLaunch, B.tdLive]), empyrean([B.empLead, B.empPipeline])] },
        leadership,
      ],
      [
        { label: "Languages", value: "Python, TypeScript, JavaScript, Java, HTML/CSS, Racket" },
        { label: "Data & Analytics", value: "pandas, Excel, Power BI, data cleaning and validation, web scraping, Basketball-Reference data" },
        { label: "Tools & Platforms", value: "Git/GitHub, Vercel, Upstash Redis, FastAPI, Claude Code, Cursor, Adobe CC" },
      ],
    ),

    // Product management and product analyst roles
    product: build(
      [
        { heading: "Experience", entries: [bhive([B.bhivePipeline, B.bhiveVendors, B.bhiveOutreach]), bdc([B.bdcEvents, B.bdcComms])] },
        { heading: "Projects", entries: [tenDeep(tools.general, [B.tdLaunch, B.tdProduct, B.tdAgents]), empyrean([B.empLead, B.empPipeline])] },
        leadership,
      ],
      [
        { label: "Product", value: "Discovery and specs, prioritization, user feedback, product analytics, launch checklists" },
        { label: "Technical", value: "Python, TypeScript, React, React Native, Next.js, FastAPI, Git/GitHub, Vercel" },
        { label: "Tools", value: "Claude Code, Cursor, Excel, Power BI, Adobe CC" },
      ],
    ),

    // Software developer and engineer roles
    software: build(
      [
        { heading: "Projects", entries: [tenDeep(tools.general, [B.tdLaunch, B.tdLive, B.tdData]), empyrean([B.empLead, B.empModel, B.empEng])] },
        { heading: "Experience", entries: [bhive([B.bhivePipeline, B.bhiveRegistry]), bdc([B.bdcEvents])] },
        leadership,
      ],
      [
        { label: "Languages", value: "Python, TypeScript, JavaScript, Java, HTML/CSS, Racket" },
        { label: "Frameworks & Libraries", value: "React, React Native, Expo, Next.js, FastAPI, PyTorch, OpenCV, Vitest, Playwright" },
        { label: "Tools & Platforms", value: "Git/GitHub, Vercel, Upstash Redis, Claude Code, Cursor" },
      ],
    ),

    // Applied AI, machine learning and AI-tooling roles
    ai: build(
      [
        { heading: "Projects", entries: [empyrean([B.empLead, B.empModel, B.empEng]), tenDeep(tools.general, [B.tdLaunch, B.tdData, B.tdAgents])] },
        { heading: "Experience", entries: [bhive([B.bhivePipeline, B.bhiveRegistry]), bdc([B.bdcEvents])] },
        leadership,
      ],
      [
        { label: "Languages", value: "Python, TypeScript, JavaScript, Java, Racket" },
        { label: "AI & ML", value: "PyTorch, Ultralytics YOLO, MediaPipe, OpenCV, Roboflow, vision-language models (Grok Vision), LLM-assisted pipelines" },
        { label: "Tools & Platforms", value: "FastAPI, React, Git/GitHub, Vercel, Upstash Redis, Claude Code, Codex, Cursor" },
      ],
    ),

    // Quality engineering, SDET, test automation and reliability roles
    qa: build(
      [
        { heading: "Projects", entries: [tenDeep(tools.test, [B.tdTests, B.tdLive, B.tdLaunch]), empyrean([B.empLead, B.empEng, B.empModel])] },
        { heading: "Experience", entries: [bhive([B.bhivePipeline, B.bhiveRegistry, B.bhiveVendors]), bdc([B.bdcEvents])] },
        leadership,
      ],
      [
        { label: "Languages", value: "Python, TypeScript, JavaScript, Java, HTML/CSS" },
        { label: "Testing", value: "Vitest, Playwright (end-to-end), API fuzzing, soak tests, regression suites" },
        { label: "Tools & Platforms", value: "Git/GitHub, Vercel, Upstash Redis, FastAPI, React, Claude Code, Cursor" },
      ],
    ),

    // Fanatics: product, sports and collectibles (Card Tech and the
    // trading-card product team). Product evidence comes from Ten Deep's
    // idea board (src/outreach), analytics (api/metrics.ts) and card
    // images (api/pull.ts). The NBA Cares line is Ryan's own account of
    // All-Star 2026.
    fanatics: build(
      [
        {
          heading: "Projects",
          entries: [
            tenDeep("Product lead · TypeScript, React Native, Python, Vercel", [
              "Launched an NBA draft-and-simulation game that reached a peak of **350+ players**, built on **20,000+ real player-seasons** with real contracts; own the roadmap end to end, from discovery and specs to testing, launch and App Store preparation",
              "Run discovery from a scored idea board: each feature written as **problem, user, evidence, assumptions and a measurable success metric**, then prioritized by value and shareability (e.g. a fair-challenge mode giving every challenger identical opponents)",
              "Designed a **digital collectible card** system: **6 rarity tiers × 7 finishes** with **published pull odds**, duplicate level-ups, and server-rendered card images so every pull unfurls as a card in Messages, Discord and X",
              "Built privacy-first **product analytics** (unique daily players, runs and shares by type, no personal data) to measure each launch; direct development with AI coding agents, writing specs and acceptance criteria behind **700+ automated tests**",
            ]),
            empyrean([B.empLead]),
          ],
        },
        {
          heading: "Leadership",
          entries: [
            makeAWish([
              "Supported **Fanatics** and **NBA Cares** youth programming at NBA All-Star 2026 in Los Angeles with Make-A-Wish, helping run sporting events for **500+ kids**",
              "Interviewed **Kevin Durant, Shai Gilgeous-Alexander, Adam Silver** and **Magic Johnson** at All-Star 2026 for a published story on sports inclusion",
              "Represent youth wish recipients on Make-A-Wish Canada’s national advisory board, speaking with **100+ sponsors** and supporting events that raised **$50,000+**",
            ]),
          ],
        },
        {
          heading: "Experience",
          entries: [
            bhive([
              B.bhivePipeline,
              "Ran product evaluations of technology vendors (**Procore, Rockwell Automation, SOTI**) through research, demos and follow-ups, comparing fit for local companies",
            ]),
            bdc([B.bdcEvents]),
          ],
        },
      ],
      [
        { label: "Product", value: "Discovery, specs, prioritization, success metrics, product analytics, launch, AI-assisted development" },
        { label: "Collectibles & Sports", value: "Card rarity, finishes and pull-odds design; NBA rosters and contracts (1957–2026)" },
        { label: "Technical", value: "Python, TypeScript, React, React Native, Next.js, FastAPI, Git/GitHub, Vercel" },
      ],
    ),
  };
}

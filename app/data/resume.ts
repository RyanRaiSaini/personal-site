// ------------------------------------------------------------------
// My résumé, as data. The résumé page on the site and the PDF people
// download are both made from this file, so they can never disagree.
//
// **Double asterisks** make text bold.
//
// After changing anything here, rebuild the PDF:
//     npm run resume
//
// There is deliberately no phone number: this copy is public.
// ------------------------------------------------------------------

export type ResumeEntry = {
  title: string; // bold, left
  date: string; // right
  subtitle: string; // italic, left
  location: string; // italic, right
  bullets: string[];
};

export type ResumeSection = {
  heading: string;
  entries: ResumeEntry[];
};

export const resume = {
  name: "Ryan Rai Saini",
  contact: [
    { text: "ryanraisaini.com", href: "https://www.ryanraisaini.com" },
    { text: "linkedin.com/in/ryanraisaini", href: "https://www.linkedin.com/in/ryanraisaini" },
    { text: "github.com/RyanRaiSaini", href: "https://github.com/RyanRaiSaini" },
    { text: "ryansinquires@gmail.com", href: "mailto:ryansinquires@gmail.com" },
  ],
  sections: [
    {
      heading: "Education",
      entries: [
        {
          title: "University of Waterloo",
          date: "Expected: Fall 2031",
          subtitle: "Honours Bachelor of Mathematics",
          location: "Waterloo, ON",
          bullets: [
            "**Relevant Coursework:** Designing Functional Programs, Algebra, Calculus 1, Microeconomics",
          ],
        },
      ],
    },
    {
      heading: "Experience",
      entries: [
        {
          title: "AI Data Engineer Intern · BHive, City of Brampton · Brampton, ON",
          date: "Jun. 2026 – Aug. 2026",
          subtitle: "",
          location: "",
          bullets: [
            "Built an AI-assisted research and filtering pipeline in **Python**, Java and Excel that screened **6,000+** Brampton companies and surfaced prospects aligned with BHive projects and sales priorities",
            "Structured the research into a shared registry (industry, headcount, revenue, sources) so the team could filter prospects and build project-specific outreach lists",
            "Evaluated technology vendors across construction, healthcare, manufacturing and trucking, supporting discussions with **Procore, Rockwell Automation and SOTI**; ran **300+** personalized outreach emails and onboarding for **50+ startups**",
          ],
        },
        {
          title: "Logistics & Operations (Part-Time) · Bleeding Disorders Canada · Ontario",
          date: "Oct. 2024 – Present",
          subtitle: "",
          location: "",
          bullets: [
            "Coordinated community events including the “Just the Dads” weekend for **50+** families, managing logistics and allocating **$7,500** in funding from **Bayer, Pfizer** and local nonprofits",
            "Wrote website articles and produced marketing materials and public calls for **125+** vendors, coordinating sponsor communications for **150+** families and partners",
          ],
        },
      ],
    },
    {
      heading: "Projects",
      entries: [
        {
          title: "Ten Deep | TypeScript, React Native, Expo, Python, Upstash Redis, Vercel",
          date: "Nov. 2026 – Present",
          subtitle: "",
          location: "",
          bullets: [
            "Designed and launched an NBA draft-and-simulation game that reached a peak of **350+ players**, built on **20,000+ real player-seasons** (1957–2026) with real contracts and an 82-game season engine",
            "Built a **Python** data pipeline that fits every player’s rating to real Basketball-Reference statistics and honours (usage, win shares, All-NBA), keeping 2026–27 rosters current",
            "Shipped live multiplayer draft rooms for up to **8 players** that stay in sync in under a second (**800 ms** updates on a shared server clock), backed by **700+ automated tests** and released in **11 languages**",
          ],
        },
        {
          title: "Empyrean | Python, PyTorch, YOLO11, MediaPipe, OpenCV, Grok Vision, FastAPI",
          date: "Nov. 2026",
          subtitle: "",
          location: "",
          bullets: [
            "Led a team of four at HackUMass XIV to build **AI-powered smart glasses** for blind and low-vision users that name what the wearer touches down to the brand; won the **SpaceXSI “Hackathon A-Team”** prize",
            "Architected a **10-module real-time vision pipeline**; fine-tuned YOLO11 to **0.885 mAP50** and reached **90% brand-level accuracy** at a **435 ms** median response, across **25,000+ lines** and **330+ tests**",
          ],
        },
      ],
    },
    {
      heading: "Leadership",
      entries: [
        {
          title: "Youth Advisory Board Member · Make-A-Wish Canada · Toronto, ON",
          date: "Aug. 2026 – Present",
          subtitle: "",
          location: "",
          bullets: [
            "Represent youth wish recipients on Make-A-Wish Canada’s national advisory board (STARboard), speaking with **100+ sponsors** and supporting fundraising events that raised **$50,000+** for wishes",
            "Selected for a Make-A-Wish experience at NBA All-Star 2026 in Los Angeles, interviewing **Kevin Durant, Shai Gilgeous-Alexander, Adam Silver** and **Magic Johnson** for a published story on sports inclusion",
          ],
        },
      ],
    },
  ] as ResumeSection[],
  skills: [
    { label: "Languages", value: "Python, TypeScript, JavaScript, Java, HTML/CSS, Racket" },
    { label: "Frameworks & Libraries", value: "React, React Native, Next.js, FastAPI, PyTorch, Ultralytics YOLO, OpenCV, pandas, Vitest, Playwright" },
    { label: "Tools & Platforms", value: "Git/GitHub, Vercel, Upstash Redis, Claude Code, Cursor, Excel, Power BI, Adobe CC" },
    { label: "Awards", value: "John Plater Scholarship ($8,000), President’s Scholarship of Distinction ($4,000), Leader of Tomorrow Canada Hemophilia Award" },
  ],
  pdf: {
    file: "Ryan-Saini-Resume.pdf",
    title: "Ryan Rai Saini – Résumé",
  },
};

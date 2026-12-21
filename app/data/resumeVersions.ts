// ------------------------------------------------------------------
// Tailored versions of my résumé, for applications. The site never
// shows these.
//
//     npm run resumes:tailored     (writes resumes-out/<version>.pdf)
//
// THE RULE (Ryan, 2026-12-21): a version uses the words of
// app/data/resume.ts exactly, in the same layout: sections and entries
// stay in the base order (Education, Experience, Projects, Leadership).
// A version may only change the order of the bullets inside an entry
// and which bullets are kept, and must stay one page.
// No new bullets, no rewording, no new skills lines.
// SQL is not a skill of mine: never list it.
// ------------------------------------------------------------------

import type { resume as Base } from "./resume";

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
  // A version says, for an entry (found by the start of its title), which
  // of its original bullets to keep and in what order (0 = first).
  // Entries it doesn't mention keep all their bullets as they are.
  type Plan = Record<string, number[]>;
  const build = (plan: Plan): Resume => ({
    ...resume,
    sections: resume.sections.map((s) => ({
      ...s,
      entries: s.entries.map((e) => {
        const key = Object.keys(plan).find((k) => e.title.startsWith(k));
        if (!key) return e;
        return { ...e, bullets: plan[key].map((i) => {
          const b = e.bullets[i];
          if (b === undefined) throw new Error(`"${key}" has no bullet ${i}`);
          return b;
        }) };
      }),
    })),
  });

  // The original bullets, by position:
  //   BHive (AI Data Engineer Intern): 0 research pipeline · 1 shared registry · 2 vendors, outreach and onboarding
  //   Bleeding Disorders Canada (Logistics & Operations): 0 community events · 1 articles and vendor communications
  //   Ten Deep: 0 launch (350+ players) · 1 Python data pipeline · 2 live rooms, 700+ tests
  //   Empyrean: 0 led the team, prize · 1 vision pipeline and accuracy
  //   Make-A-Wish (Youth Advisory Board): 0 advisory board · 1 All-Star 2026 interviews
  const BH = "AI Data Engineer Intern", BDC = "Logistics & Operations", TD = "Ten Deep", EMP = "Empyrean", MAW = "Youth Advisory Board";

  return {
    // Data engineering: pipeline bullets lead in each entry
    dataeng: build({ [BH]: [0, 1, 2], [BDC]: [0], [TD]: [1, 0, 2], [EMP]: [1, 0] }),
    // Banks' data, analytics and data-specialist roles
    data: build({ [BH]: [0, 1, 2], [BDC]: [0, 1], [TD]: [1, 0, 2], [EMP]: [1, 0] }),
    // Product management and product analyst roles
    product: build({ [BH]: [0, 2, 1], [BDC]: [0, 1], [TD]: [0, 2, 1], [EMP]: [0, 1] }),
    // Software developer and engineer roles: the live, tested product leads
    software: build({ [BH]: [0, 1, 2], [BDC]: [0], [TD]: [0, 2, 1], [EMP]: [1, 0] }),
    // Applied AI and machine learning roles: the vision model and data pipeline lead
    ai: build({ [BH]: [0, 1, 2], [BDC]: [0], [TD]: [1, 0, 2], [EMP]: [1, 0] }),
    // Quality engineering and test automation: the 700+ tests lead
    qa: build({ [BH]: [0, 1, 2], [BDC]: [0], [TD]: [2, 0, 1], [EMP]: [1, 0] }),
    // Fanatics: sports product; the All-Star 2026 line leads Make-A-Wish
    fanatics: build({ [BH]: [0, 2], [TD]: [0, 2, 1], [EMP]: [0, 1], [MAW]: [1, 0] }),
  };
}

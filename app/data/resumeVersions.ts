// ------------------------------------------------------------------
// Tailored versions of my résumé, for applications. The site never
// shows these.
//
//     npm run resumes:tailored     (writes resumes-out/<version>.pdf)
//
// THE RULE (Ryan, 2026-12-21): a version uses the words of
// app/data/resume.ts exactly. It may only change the order of the
// sections, the order of the bullets, and which bullets are kept.
// No new bullets, no rewording, no new skills lines.
// SQL is not a skill of mine: never list it.
// ------------------------------------------------------------------

import type { resume as Base, ResumeSection } from "./resume";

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
  const [education, ...rest] = resume.sections;
  const entries = rest.flatMap((s) => s.entries);

  // One entry of the original, found by the start of its title, keeping
  // the original bullets at these positions (0 = first), in this order.
  const pick = (titleStart: string, order: number[]) => {
    const e = entries.find((x) => x.title.startsWith(titleStart));
    if (!e) throw new Error(`No résumé entry starts with "${titleStart}"`);
    return { ...e, bullets: order.map((i) => {
      const b = e.bullets[i];
      if (b === undefined) throw new Error(`"${titleStart}" has no bullet ${i}`);
      return b;
    }) };
  };
  const section = (heading: string, list: ReturnType<typeof pick>[]): ResumeSection => ({ heading, entries: list });

  // The original bullets, by position:
  //   BHive:     0 research pipeline · 1 shared registry · 2 vendors, outreach and onboarding
  //   BDC:       0 community events · 1 articles and vendor communications
  //   Ten Deep:  0 launch (350+ players) · 1 Python data pipeline · 2 live rooms, 700+ tests
  //   Empyrean:  0 led the team, prize · 1 vision pipeline and accuracy
  //   Make-A-Wish: 0 advisory board · 1 All-Star 2026 interviews
  const bhive = (o: number[]) => pick("AI Data Engineer Intern", o);
  const bdc = (o: number[]) => pick("Logistics & Operations", o);
  const tenDeep = (o: number[]) => pick("Ten Deep", o);
  const empyrean = (o: number[]) => pick("Empyrean", o);
  const wish = (o: number[]) => pick("Youth Advisory Board", o);

  const build = (sections: ResumeSection[]): Resume => ({ ...resume, sections: [education, ...sections] });

  return {
    // Data engineering: the BHive data role first, then the pipeline work in Ten Deep.
    dataeng: build([
      section("Experience", [bhive([0, 1, 2]), bdc([0])]),
      section("Projects", [tenDeep([1, 0, 2]), empyrean([1, 0])]),
      section("Leadership", [wish([0, 1])]),
    ]),

    // Banks' data, analytics and data-specialist roles
    data: build([
      section("Experience", [bhive([0, 1, 2]), bdc([0, 1])]),
      section("Projects", [tenDeep([1, 0, 2]), empyrean([1, 0])]),
      section("Leadership", [wish([0, 1])]),
    ]),

    // Product management and product analyst roles
    product: build([
      section("Projects", [tenDeep([0, 2, 1]), empyrean([0, 1])]),
      section("Experience", [bhive([0, 2, 1]), bdc([0, 1])]),
      section("Leadership", [wish([0, 1])]),
    ]),

    // Software developer and engineer roles
    software: build([
      section("Projects", [tenDeep([0, 2, 1]), empyrean([1, 0])]),
      section("Experience", [bhive([0, 1, 2]), bdc([0])]),
      section("Leadership", [wish([0, 1])]),
    ]),

    // Applied AI and machine learning roles
    ai: build([
      section("Projects", [empyrean([1, 0]), tenDeep([1, 0, 2])]),
      section("Experience", [bhive([0, 1, 2]), bdc([0])]),
      section("Leadership", [wish([0, 1])]),
    ]),

    // Quality engineering, test automation and reliability roles
    qa: build([
      section("Projects", [tenDeep([2, 0, 1]), empyrean([1, 0])]),
      section("Experience", [bhive([0, 1, 2]), bdc([0])]),
      section("Leadership", [wish([0, 1])]),
    ]),

    // Fanatics: sports product, so Ten Deep and All-Star 2026 lead
    fanatics: build([
      section("Projects", [tenDeep([0, 2, 1]), empyrean([0, 1])]),
      section("Leadership", [wish([1, 0])]),
      section("Experience", [bhive([0, 2]), bdc([0, 1])]),
    ]),
  };
}

// Builds the tailored résumés in app/data/resumeVersions.ts as PDFs.
//
//     npm run resumes:tailored [-- <folder>]
//
// Writes <folder>/<version>.pdf (resumes-out/ by default, which git
// ignores: these are sent to employers, not served by the site).

import { mkdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { resume } from "../app/data/resume.ts";
import { makeVersions } from "../app/data/resumeVersions.ts";
import { renderResume } from "./resume-pdf.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const outDir = path.resolve(root, process.argv[2] ?? "resumes-out");
await mkdir(outDir, { recursive: true });

let overflow = false;
for (const [id, version] of Object.entries(makeVersions(resume))) {
  const file = path.join(outDir, `${id}.pdf`);
  const spare = await renderResume(version, file);
  console.log(`${id.padEnd(9)} ${spare < 0 ? `runs ${-spare} pt onto a second page` : `one page, ${spare} pt spare`}`);
  if (spare < 0) overflow = true;
}
if (overflow) process.exitCode = 1;

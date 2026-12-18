// Builds the downloadable résumé PDF from app/data/resume.ts.
//
//     npm run resume
//
// Writes public/resume/Ryan-Saini-Resume.pdf. The drawing itself is in
// scripts/resume-pdf.mjs, shared with the tailored versions
// (npm run resumes:tailored). This public copy has no phone number.

import { mkdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { resume } from "../app/data/resume.ts";
import { renderResume } from "./resume-pdf.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const outDir = path.join(root, "public", "resume");
await mkdir(outDir, { recursive: true });
const outFile = path.join(outDir, resume.pdf.file);

const spare = await renderResume(resume, outFile);
console.log(`Wrote ${path.relative(root, outFile)}`);
if (spare < 0) console.warn(`Warning: the résumé runs ${-spare} points past the bottom margin. Shorten app/data/resume.ts to bring it back to one page.`);
else console.log(`One page, with ${spare} points of space left at the bottom.`);

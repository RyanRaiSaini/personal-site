// ------------------------------------------------------------------
// Writes my résumé as LaTeX (Jake Gutierrez's template, the layout the
// PDF already uses), for tools that tailor a .tex résumé per posting.
//
//     npm run resume:latex        (writes resumes-out/master/main.tex)
//
// The master is my résumé exactly as app/data/resume.ts has it: same
// words, same order. A tailored copy may only reorder bullets and
// sections and drop bullets to fit (Ryan's rule, 2026-12-21); it never
// rewords one. No phone number: the public rules apply here too.
// ------------------------------------------------------------------

import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { resume } from "../app/data/resume.ts";

const OUT = path.resolve("resumes-out/master");

// LaTeX special characters, then **bold**.
function tex(s) {
  const esc = String(s)
    .replace(/\\/g, "\\textbackslash{}")
    .replace(/([&%$#_{}])/g, "\\$1")
    .replace(/~/g, "\\textasciitilde{}")
    .replace(/\^/g, "\\textasciicircum{}")
    .replace(/×/g, "$\\times$")
    .replace(/→/g, "$\\rightarrow$")
    .replace(/\+/g, "+");
  return esc.replace(/\*\*(.+?)\*\*/g, "\\textbf{$1}");
}

// "Role · Company · Place" -> bold role, italic company, plain place (as the PDF draws it).
function titleLine(title) {
  if (title.includes(" | ")) {
    const [name, tools] = title.split(" | ");
    return `\\textbf{${tex(name)}} $|$ \\emph{${tex(tools)}}`;
  }
  const parts = title.split(" · ");
  if (parts.length === 1) return `\\textbf{${tex(title)}}`;
  const [role, company, ...rest] = parts;
  return [`\\textbf{${tex(role)}}`, `\\emph{${tex(company)}}`, ...rest.map(tex)].join(" $\\cdot$ ");
}

function master() {
  return { sections: resume.sections, skills: resume.skills };
}

const PREAMBLE = String.raw`\documentclass[letterpaper,11pt]{article}
\usepackage[utf8]{inputenc}
\usepackage[T1]{fontenc}
\usepackage{latexsym}
\usepackage[empty]{fullpage}
\usepackage{titlesec}
\usepackage{marvosym}
\usepackage[usenames,dvipsnames]{color}
\usepackage{verbatim}
\usepackage{enumitem}
\usepackage[hidelinks]{hyperref}
\usepackage{fancyhdr}
\usepackage[english]{babel}
\usepackage{tabularx}
\usepackage{textcomp}
\input{glyphtounicode}

\pagestyle{fancy}
\fancyhf{}
\fancyfoot{}
\renewcommand{\headrulewidth}{0pt}
\renewcommand{\footrulewidth}{0pt}
\addtolength{\oddsidemargin}{-0.5in}
\addtolength{\evensidemargin}{-0.5in}
\addtolength{\textwidth}{1in}
\addtolength{\topmargin}{-.3in}
\addtolength{\textheight}{0.6in}
\urlstyle{same}
\raggedbottom
\raggedright
\setlength{\tabcolsep}{0in}
\titleformat{\section}{\vspace{-4pt}\scshape\raggedright\large}{}{0em}{}[\color{black}\titlerule \vspace{-5pt}]
\pdfgentounicode=1

\newcommand{\resumeItem}[1]{\item\small{{#1 \vspace{-2pt}}}}
\newcommand{\resumeSubheading}[4]{
  \vspace{-2pt}\item
    \begin{tabular*}{0.97\textwidth}[t]{l@{\extracolsep{\fill}}r}
      \textbf{#1} & #2 \\
      \textit{\small#3} & \textit{\small #4} \\
    \end{tabular*}\vspace{-7pt}
}
\newcommand{\resumeLine}[2]{
  \item
    \begin{tabular*}{0.97\textwidth}{l@{\extracolsep{\fill}}r}
      \small#1 & #2 \\
    \end{tabular*}\vspace{-7pt}
}
\renewcommand\labelitemii{$\vcenter{\hbox{\tiny$\bullet$}}$}
\newcommand{\resumeSubHeadingListStart}{\begin{itemize}[leftmargin=0.15in, label={}]}
\newcommand{\resumeSubHeadingListEnd}{\end{itemize}}
\newcommand{\resumeItemListStart}{\begin{itemize}}
\newcommand{\resumeItemListEnd}{\end{itemize}\vspace{-5pt}}
`;

function render({ sections, skills }) {
  const out = [PREAMBLE, "\\begin{document}", ""];
  const contact = resume.contact.map((c) => `\\href{${c.href}}{\\underline{${tex(c.text)}}}`).join(" $|$ ");
  out.push("\\begin{center}", `  \\textbf{\\Huge \\scshape ${tex(resume.name)}} \\\\ \\vspace{1pt}`, `  \\small ${contact}`, "\\end{center}", "");
  for (const s of sections) {
    out.push(`\\section{${tex(s.heading)}}`, "  \\resumeSubHeadingListStart");
    for (const e of s.entries) {
      if (e.subtitle || e.location) out.push(`    \\resumeSubheading{${tex(e.title)}}{${tex(e.date)}}{${tex(e.subtitle)}}{${tex(e.location)}}`);
      else out.push(`    \\resumeLine{${titleLine(e.title)}}{${tex(e.date)}}`);
      if (e.bullets.length) {
        out.push("      \\resumeItemListStart");
        for (const b of e.bullets) out.push(`        \\resumeItem{${tex(b)}}`);
        out.push("      \\resumeItemListEnd");
      }
    }
    out.push("  \\resumeSubHeadingListEnd", "");
  }
  out.push("\\section{Technical Skills}", " \\begin{itemize}[leftmargin=0.15in, label={}]", "    \\small{\\item{");
  out.push(skills.map((s) => `     \\textbf{${tex(s.label)}}{: ${tex(s.value)}}`).join(" \\\\\n"));
  out.push("    }}", " \\end{itemize}", "", "\\end{document}", "");
  return out.join("\n");
}

mkdirSync(OUT, { recursive: true });
const m = master();
writeFileSync(path.join(OUT, "main.tex"), render(m));
console.log(`wrote ${path.join(OUT, "main.tex")}: ${m.sections.reduce((n, s) => n + s.entries.reduce((k, e) => k + e.bullets.length, 0), 0)} bullets`);

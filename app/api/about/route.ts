import { about, profile, projects } from "../../data/portfolio";

// The About text as JSON, for other sites and apps of mine to show (Ten Deep's
// "About the maker" page reads it). Built from the same data as the About section,
// so editing app/data/portfolio.ts updates both. No email address or phone number.
// It touches no request data, so it is built once when the site is deployed.

export function GET() {
  const body = {
    version: 1,
    name: profile.name,
    headline: profile.headline,
    seeking: profile.seeking,
    siteUrl: profile.siteUrl,
    paragraphs: about.paragraphs,
    facts: about.facts,
    links: [
      { label: "Website", href: profile.siteUrl },
      { label: "GitHub", href: profile.githubUrl },
      { label: "LinkedIn", href: profile.linkedinUrl },
    ],
    projects: projects.map((p) => ({ id: p.id, title: p.title, summary: p.summary, href: `${profile.siteUrl}/projects` })),
  };
  return Response.json(body, {
    headers: {
      // Anyone may read it from a browser: it is public text.
      "Access-Control-Allow-Origin": "*",
      "Cache-Control": "public, max-age=300, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}

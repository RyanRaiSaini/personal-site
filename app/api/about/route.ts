import { gameAbout, profile } from "../../data/portfolio";
import { gamePhotos, type Photo } from "../../data/photos";

// The "About the maker" page in Ten Deep, my basketball game, as JSON: name,
// headline, the short basketball story, photos and links. Built from
// app/data/portfolio.ts (gameAbout, profile) and app/data/photos.ts (gamePhotos),
// so editing those updates the game. No email address or phone number: the game
// shows its own support address. It touches no request data, so it is built once
// when the site is deployed.

const picture = (p: Photo, src: string) => ({
  src: `${profile.siteUrl}${src}`,
  alt: p.alt,
  caption: p.caption,
  width: p.width,
  height: p.height,
});

export function GET() {
  const body = {
    version: 2,
    name: profile.name,
    headline: profile.headline,
    siteUrl: profile.siteUrl,
    story: gameAbout.story,
    lead: picture(gamePhotos.lead, gamePhotos.lead.src),
    photos: gamePhotos.more.map((p) => picture(p, p.thumb)),
    links: [
      { label: "Website", href: profile.siteUrl },
      { label: "LinkedIn", href: profile.linkedinUrl },
    ],
  };
  return Response.json(body, {
    headers: {
      // Anyone may read it from a browser: it is public text.
      "Access-Control-Allow-Origin": "*",
      "Cache-Control": "public, max-age=300, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}

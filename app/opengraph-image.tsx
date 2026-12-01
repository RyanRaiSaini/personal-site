import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { profile, shareCard } from "./data/portfolio";

// The picture shown when a link to the site is shared (LinkedIn,
// messages, Slack, email): the stadium itself under the floodlights, with
// my name set in the corner the way the home screen and a broadcast
// caption it, in the site's own lettering (Saira).
//
// The background is a picture of the site (assets/og/stadium.jpg, taken
// with the camera high in the stands at half past five); the fonts are
// Saira's files (assets/og/, SIL Open Font License). After a change,
// LinkedIn keeps its old copy until the page is run through its Post
// Inspector (linkedin.com/post-inspector).

export const alt = `${profile.name}: ${profile.headline}`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// read once, at build time, so the picture is drawn once and served as a file
const asset = (name: string) => readFile(join(process.cwd(), "assets/og", name));
const [stadium, heavy, semibold, text] = await Promise.all([asset("stadium.jpg"), asset("saira-condensed-800.ttf"), asset("saira-condensed-600.ttf"), asset("saira-500.ttf")]);
const background = `data:image/jpeg;base64,${stadium.toString("base64")}`;

export default async function OpengraphImage() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", position: "relative", fontFamily: "Saira" }}>
        {/* eslint-disable-next-line @next/next/no-img-element -- drawn into the picture, not shown on a page */}
        <img src={background} width={1200} height={630} alt="" style={{ position: "absolute", top: 0, left: 0 }} />
        {/* dark on the left, where the words sit; clear over the pitch */}
        <div style={{ position: "absolute", inset: 0, display: "flex", background: "linear-gradient(90deg, rgba(4,7,18,0.9) 0%, rgba(4,7,18,0.72) 42%, rgba(4,7,18,0.15) 75%, rgba(4,7,18,0) 100%)" }} />
        <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 220, display: "flex", background: "linear-gradient(180deg, rgba(4,7,18,0) 0%, rgba(4,7,18,0.6) 100%)" }} />

        <div style={{ position: "absolute", left: 56, bottom: 56, display: "flex", flexDirection: "column", width: 700 }}>
          {/* the name plate, as on the home screen: club blue, a gold edge */}
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              padding: "26px 34px 30px",
              borderLeft: "8px solid #f5c84c",
              background: "linear-gradient(160deg, rgba(23,56,160,0.96) 0%, rgba(11,29,82,0.95) 50%, rgba(7,17,44,0.95) 100%)",
            }}
          >
            <div style={{ fontFamily: "Saira Condensed SemiBold", fontSize: 30, color: "#f5c84c", letterSpacing: 1 }}>{profile.location}</div>
            <div style={{ fontFamily: "Saira Condensed", fontSize: 104, lineHeight: 0.95, color: "#ffffff", textTransform: "uppercase", marginTop: 4, transform: "skewX(-7deg)", transformOrigin: "left bottom" }}>
              {profile.name}
            </div>
            <div style={{ fontSize: 27, lineHeight: 1.35, color: "#dbe3f6", marginTop: 16 }}>{profile.headline}</div>
          </div>
        </div>

        <div style={{ position: "absolute", right: 48, top: 44, display: "flex", alignItems: "center", gap: 14, padding: "12px 22px", background: "rgba(4,7,18,0.72)", border: "2px solid rgba(245,200,76,0.7)" }}>
          <div style={{ width: 12, height: 12, borderRadius: 99, background: "#f5c84c" }} />
          <div style={{ fontFamily: "Saira Condensed SemiBold", fontSize: 26, color: "#ffffff", letterSpacing: 0.5 }}>{shareCard.tagline}</div>
        </div>
      </div>
    ),
    {
      ...size,
      fonts: [
        { name: "Saira Condensed", data: heavy, weight: 800, style: "normal" },
        { name: "Saira Condensed SemiBold", data: semibold, weight: 600, style: "normal" },
        { name: "Saira", data: text, weight: 500, style: "normal" },
      ],
    },
  );
}

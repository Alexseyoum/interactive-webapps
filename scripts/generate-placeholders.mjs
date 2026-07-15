/**
 * Generates placeholder equirectangular panoramas + thumbnails for the
 * demo-architecture tour: a procedural gradient "room" with a degree grid,
 * compass labels, and door markers exactly where the tour config places
 * its link-hotspots — so scene-to-scene navigation is visually verifiable.
 *
 * Keep the PORTAL/INFO positions in sync with content/tours/demo-architecture.json.
 *
 * Usage: npm run assets:placeholders
 */
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const W = 4096;
const H = 2048;
const OUT = path.join(process.cwd(), "public", "tours", "demo-architecture");

/** Equirectangular mapping: yaw -180..180 → x, pitch 90..-90 → y. */
const X = (yaw) => ((yaw + 180) / 360) * W;
const Y = (pitch) => ((90 - pitch) / 180) * H;

const SCENES = [
  {
    id: "lobby",
    title: "LOBBY",
    sky: ["#134e4a", "#5eead4"],
    ground: ["#0f766e", "#042f2e"],
    portals: [{ yaw: 0, pitch: -5, label: "Hallway" }],
    infos: [{ yaw: -60, pitch: 5, label: "Reception" }],
  },
  {
    id: "hallway",
    title: "HALLWAY",
    sky: ["#78350f", "#fcd34d"],
    ground: ["#92400e", "#451a03"],
    portals: [
      { yaw: 0, pitch: -5, label: "Master Suite" },
      { yaw: 180, pitch: -5, label: "Lobby" },
    ],
    infos: [],
  },
  {
    id: "room",
    title: "MASTER SUITE",
    sky: ["#4c1d95", "#c4b5fd"],
    ground: ["#5b21b6", "#1e1b4b"],
    portals: [{ yaw: 180, pitch: -5, label: "Hallway" }],
    infos: [{ yaw: 60, pitch: 10, label: "24 m²" }],
  },
];

const FONT = `font-family="Arial, Helvetica, sans-serif"`;

function grid() {
  let g = "";
  for (let yaw = -180; yaw <= 180; yaw += 30) {
    const x = X(yaw);
    g += `<line x1="${x}" y1="0" x2="${x}" y2="${H}" stroke="rgba(255,255,255,0.14)" stroke-width="3"/>`;
    if (yaw < 180) {
      g += `<text x="${x + 14}" y="${Y(-8)}" font-size="40" ${FONT} fill="rgba(255,255,255,0.55)">${yaw}°</text>`;
    }
  }
  for (const pitch of [-60, -30, 30, 60]) {
    g += `<line x1="0" y1="${Y(pitch)}" x2="${W}" y2="${Y(pitch)}" stroke="rgba(255,255,255,0.10)" stroke-width="3"/>`;
  }
  g += `<line x1="0" y1="${Y(0)}" x2="${W}" y2="${Y(0)}" stroke="rgba(255,255,255,0.35)" stroke-width="4"/>`;
  for (const [yaw, label] of [[0, "FRONT"], [90, "RIGHT"], [-90, "LEFT"]]) {
    g += `<text x="${X(yaw)}" y="${Y(14)}" font-size="72" font-weight="bold" ${FONT} fill="rgba(255,255,255,0.75)" text-anchor="middle">${label}</text>`;
  }
  // BACK sits on the seam — draw at both edges.
  for (const x of [0, W]) {
    g += `<text x="${x}" y="${Y(14)}" font-size="72" font-weight="bold" ${FONT} fill="rgba(255,255,255,0.75)" text-anchor="middle">BACK</text>`;
  }
  return g;
}

/** Draws a group at x and wrapped copies so art crossing the seam tiles correctly. */
function wrapped(cx, draw) {
  return [cx, cx - W, cx + W].map((x) => draw(x)).join("");
}

function portal(p) {
  const w = 220;
  const h = 340;
  const cy = Y(p.pitch);
  return wrapped(X(p.yaw), (cx) => `
    <g>
      <rect x="${cx - w / 2}" y="${cy - h / 2}" width="${w}" height="${h}" rx="18"
            fill="rgba(2,6,23,0.55)" stroke="rgba(255,255,255,0.9)" stroke-width="6"/>
      <text x="${cx}" y="${cy + 24}" font-size="96" ${FONT} fill="#ffffff" text-anchor="middle">➜</text>
      <text x="${cx}" y="${cy - h / 2 - 28}" font-size="52" font-weight="bold" ${FONT}
            fill="#ffffff" text-anchor="middle">${p.label}</text>
      <text x="${cx}" y="${cy + h / 2 + 56}" font-size="36" ${FONT}
            fill="rgba(255,255,255,0.6)" text-anchor="middle">link-hotspot</text>
    </g>`);
}

function infoMarker(m) {
  const cy = Y(m.pitch);
  return wrapped(X(m.yaw), (cx) => `
    <g>
      <circle cx="${cx}" cy="${cy}" r="44" fill="rgba(2,6,23,0.55)" stroke="rgba(255,255,255,0.9)" stroke-width="5"/>
      <text x="${cx}" y="${cy + 18}" font-size="56" font-weight="bold" ${FONT} fill="#ffffff" text-anchor="middle">i</text>
      <text x="${cx}" y="${cy - 70}" font-size="40" ${FONT} fill="rgba(255,255,255,0.8)" text-anchor="middle">${m.label}</text>
    </g>`);
}

function sceneSvg(s) {
  return `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${s.sky[0]}"/>
      <stop offset="100%" stop-color="${s.sky[1]}"/>
    </linearGradient>
    <linearGradient id="ground" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${s.ground[0]}"/>
      <stop offset="100%" stop-color="${s.ground[1]}"/>
    </linearGradient>
  </defs>
  <rect x="0" y="0" width="${W}" height="${H / 2}" fill="url(#sky)"/>
  <rect x="0" y="${H / 2}" width="${W}" height="${H / 2}" fill="url(#ground)"/>
  ${grid()}
  <text x="${X(0)}" y="${Y(38)}" font-size="170" font-weight="bold" ${FONT}
        fill="#ffffff" text-anchor="middle" opacity="0.95">${s.title}</text>
  <text x="${X(0)}" y="${Y(30)}" font-size="54" ${FONT}
        fill="rgba(255,255,255,0.7)" text-anchor="middle">scene: ${s.id}</text>
  <text x="${X(0)}" y="${Y(-38)}" font-size="44" ${FONT}
        fill="rgba(255,255,255,0.45)" text-anchor="middle">PLACEHOLDER · equirectangular ${W}×${H} · demo-architecture</text>
  ${s.portals.map(portal).join("")}
  ${s.infos.map(infoMarker).join("")}
</svg>`;
}

for (const dir of ["panos", "thumbs", "branding"]) {
  fs.mkdirSync(path.join(OUT, dir), { recursive: true });
}

for (const scene of SCENES) {
  const svg = Buffer.from(sceneSvg(scene));
  const pano = path.join(OUT, "panos", `${scene.id}.jpg`);
  const thumb = path.join(OUT, "thumbs", `${scene.id}.jpg`);
  await sharp(svg).jpeg({ quality: 82 }).toFile(pano);
  await sharp(svg).resize(512, 256).jpeg({ quality: 72 }).toFile(thumb);
  const kb = (b) => `${Math.round(fs.statSync(b).size / 1024)} KB`;
  console.log(`✓ ${scene.id}: pano ${kb(pano)}, thumb ${kb(thumb)}`);
}

const logo = `<svg width="360" height="72" viewBox="0 0 360 72" xmlns="http://www.w3.org/2000/svg">
  <rect x="0" y="8" width="10" height="56" rx="3" fill="#0ea5e9"/>
  <text x="26" y="38" font-family="Arial, Helvetica, sans-serif" font-size="30" font-weight="bold" fill="#ffffff">DEMO</text>
  <text x="26" y="64" font-family="Arial, Helvetica, sans-serif" font-size="22" letter-spacing="6" fill="#94a3b8">ARCHITECTURE</text>
</svg>`;
fs.writeFileSync(path.join(OUT, "branding", "logo.svg"), logo);
console.log("✓ branding/logo.svg");

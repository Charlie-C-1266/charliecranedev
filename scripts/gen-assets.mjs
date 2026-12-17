// Generate the site's binary brand assets into static/ (committed, then copied
// verbatim into public/ by build-site.mjs). Run manually after changing the
// favicon or the OG card design:  `npm run gen:assets`.
//
// It is NOT part of the deploy build (`build:site`): rasterising needs headless
// Chromium (Playwright, a devDependency), which isn't available in the Vercel
// build. Baking the PNG/ICO/OG once and committing them keeps the deploy build
// lightweight and dependency-free.
//
// Produces, all from the single source static/favicon.svg + the self-hosted
// Geist fonts:
//   apple-touch-icon.png (180)  icon-192.png  icon-512.png  favicon-32.png
//   favicon.ico (32, PNG-in-ICO)   og.png (1200×630 social card)

import { readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const staticDir = join(root, "static");

/** Wrap a PNG in a single-image ICO container (Vista+ accepts PNG payloads). */
function pngToIco(png, size) {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(1, 2); // type: icon
  header.writeUInt16LE(1, 4); // image count
  const entry = Buffer.alloc(16);
  entry.writeUInt8(size >= 256 ? 0 : size, 0); // width  (0 ⇒ 256)
  entry.writeUInt8(size >= 256 ? 0 : size, 1); // height
  entry.writeUInt16LE(1, 4); // colour planes
  entry.writeUInt16LE(32, 6); // bits per pixel
  entry.writeUInt32LE(png.length, 8); // image size
  entry.writeUInt32LE(header.length + entry.length, 12); // offset
  return Buffer.concat([header, entry, png]);
}

/** Data URI for a local font file, so the OG card renders in-brand offline. */
async function fontUri(file) {
  const bytes = await readFile(join(staticDir, "fonts", file));
  return `data:font/woff2;base64,${bytes.toString("base64")}`;
}

/** The 1200×630 Open Graph / Twitter share card, in the site's light (ivory) style. */
async function ogCardHtml() {
  const sans = await fontUri("geist.woff2");
  const mono = await fontUri("geist-mono.woff2");
  return `<!doctype html><meta charset="utf-8"><style>
    @font-face{font-family:"Geist";font-weight:100 900;src:url(${sans}) format("woff2")}
    @font-face{font-family:"Geist Mono";font-weight:100 900;src:url(${mono}) format("woff2")}
    *{margin:0;padding:0;box-sizing:border-box}
    html,body{width:1200px;height:630px}
    body{background:#F7F3E8;color:#141414;font-family:"Geist",sans-serif;
      padding:88px 96px;display:flex;flex-direction:column;justify-content:space-between}
    .eyebrow{font-family:"Geist Mono",monospace;font-size:26px;color:#5C5C58}
    h1{font-weight:600;font-size:150px;line-height:1;letter-spacing:-.035em}
    h1 .stop{color:#15803D}
    .domain{font-family:"Geist Mono",monospace;font-weight:500;font-size:34px;color:#141414;
      padding-top:28px;border-top:2px solid #E2DCCC}
    .domain .tld{color:#5C5C58}
  </style>
  <p class="eyebrow">Senior Test Engineer · Test Automation &amp; DevOps · Bristol, UK</p>
  <h1>Charlie Crane<span class="stop">.</span></h1>
  <p class="domain">charliecrane<span class="tld">.dev</span></p>`;
}

async function main() {
  const browser = await chromium.launch();
  const page = await browser.newPage({ deviceScaleFactor: 1 });
  const svg = await readFile(join(staticDir, "favicon.svg"), "utf8");

  // Square icon PNGs. The page background matches the tile, so the rounded
  // corners fill in solid — iOS/Android add their own masking.
  for (const { size, name } of [
    { size: 180, name: "apple-touch-icon.png" },
    { size: 192, name: "icon-192.png" },
    { size: 512, name: "icon-512.png" },
    { size: 32, name: "favicon-32.png" },
  ]) {
    await page.setViewportSize({ width: size, height: size });
    await page.setContent(
      `<!doctype html><meta charset="utf-8"><style>
        html,body{margin:0;width:${size}px;height:${size}px;background:#F7F3E8}
        svg{width:${size}px;height:${size}px;display:block}</style>${svg}`,
    );
    const png = await page.screenshot({ clip: { x: 0, y: 0, width: size, height: size } });
    await writeFile(join(staticDir, name), png);
    console.log(`static/${name}  (${size}×${size})`);
  }

  const ico = pngToIco(await readFile(join(staticDir, "favicon-32.png")), 32);
  await writeFile(join(staticDir, "favicon.ico"), ico);
  console.log(`static/favicon.ico  (32×32, ${ico.length} bytes)`);

  await page.setViewportSize({ width: 1200, height: 630 });
  await page.setContent(await ogCardHtml(), { waitUntil: "load" });
  await page.evaluate(() => document.fonts.ready);
  const og = await page.screenshot({ clip: { x: 0, y: 0, width: 1200, height: 630 } });
  await writeFile(join(staticDir, "og.png"), og);
  console.log(`static/og.png  (1200×630, ${og.length} bytes)`);

  await browser.close();
}

await main();

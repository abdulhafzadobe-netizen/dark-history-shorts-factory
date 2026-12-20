/**
 * Generates local MVP test assets with sharp (SVG -> raster). No external APIs.
 *  - public/assets/sample/bg_test.webp  (1080x1920 opaque battlefield backdrop)
 *  - public/assets/sample/fg_test.png   (1080x1920 TRANSPARENT foreground silhouettes)
 * Run BEFORE quality gate / render (CI does this automatically).
 */
import sharp from 'sharp';
import {mkdir, stat} from 'node:fs/promises';
import {join} from 'node:path';

const W = 1080;
const H = 1920;
const outDir = join(process.cwd(), 'public', 'assets', 'sample');

const bgSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <defs>
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#232830"/>
      <stop offset="42%" stop-color="#3d332a"/>
      <stop offset="72%" stop-color="#5a4632"/>
      <stop offset="100%" stop-color="#2b2119"/>
    </linearGradient>
    <radialGradient id="sun" cx="50%" cy="38%" r="30%">
      <stop offset="0%" stop-color="#d4a373" stop-opacity="0.85"/>
      <stop offset="55%" stop-color="#d4a373" stop-opacity="0.25"/>
      <stop offset="100%" stop-color="#d4a373" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="${W}" height="${H}" fill="url(#sky)"/>
  <rect width="${W}" height="1150" fill="url(#sun)"/>
  <circle cx="540" cy="720" r="95" fill="#e8c188" opacity="0.9"/>
  <!-- distant mountains -->
  <polygon points="0,980 180,760 340,920 520,720 700,900 880,740 1080,940 1080,1150 0,1150" fill="#2e2a26"/>
  <polygon points="0,1080 240,900 430,1040 640,880 840,1030 1080,920 1080,1300 0,1300" fill="#3a3128"/>
  <!-- battlefield ground -->
  <rect y="1180" width="${W}" height="740" fill="#241c15"/>
  <polygon points="0,1180 1080,1180 1080,1920 0,1920" fill="#2e251b" opacity="0.6"/>
  <!-- smoke columns -->
  <ellipse cx="250" cy="1000" rx="70" ry="140" fill="#151312" opacity="0.35"/>
  <ellipse cx="830" cy="960" rx="90" ry="170" fill="#151312" opacity="0.3"/>
  <ellipse cx="580" cy="1060" rx="55" ry="110" fill="#151312" opacity="0.28"/>
  <!-- distant banners (faction colours) -->
  <g>
    <rect x="196" y="1010" width="8" height="150" fill="#171310"/>
    <polygon points="204,1012 284,1032 204,1056" fill="#9e2a2b"/>
    <rect x="876" y="1000" width="8" height="160" fill="#171310"/>
    <polygon points="876,1002 796,1022 876,1046" fill="#1d3557"/>
  </g>
  <!-- ground texture specks -->
  <g fill="#171310" opacity="0.5">
    <rect x="120" y="1400" width="60" height="10"/><rect x="700" y="1500" width="80" height="12"/>
    <rect x="340" y="1650" width="90" height="12"/><rect x="900" y="1320" width="55" height="9"/>
    <rect x="80" y="1750" width="110" height="14"/><rect x="520" y="1580" width="70" height="10"/>
  </g>
</svg>`;

// Transparent foreground: ONLY silhouettes in the lower third + side pillars.
// Everything else stays transparent so 2.5D parallax is visible.
const fgSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <!-- left broken pillar -->
  <g fill="#0b0c0e">
    <polygon points="30,1920 30,1150 70,1080 120,1130 150,1100 150,1920"/>
    <polygon points="150,1350 230,1330 230,1920 150,1920"/>
  </g>
  <!-- right broken pillar -->
  <g fill="#0b0c0e">
    <polygon points="1050,1920 1050,1200 1005,1120 960,1170 930,1140 930,1920"/>
    <polygon points="930,1420 850,1400 850,1920 930,1920"/>
  </g>
  <!-- bottom rocky ridge -->
  <polygon points="0,1760 180,1680 360,1745 560,1665 760,1735 940,1685 1080,1750 1080,1920 0,1920" fill="#0b0c0e"/>
  <!-- gold rim light on ridge -->
  <polygon points="0,1760 180,1680 360,1745 560,1665 760,1735 940,1685 1080,1750 1080,1785 940,1720 760,1770 560,1700 360,1780 180,1715 0,1795" fill="#d4a373" opacity="0.55"/>
  <!-- silhouetted soldier with raised spear, centre-left on the ridge -->
  <g fill="#0b0c0e">
    <rect x="402" y="1520" width="14" height="180"/>
    <circle cx="409" cy="1502" r="26"/>
    <polygon points="409,1545 452,1605 438,1618 404,1570"/>
    <polygon points="408,1280 414,1280 430,1520 420,1520"/>
    <polygon points="414,1280 414,1252 446,1286"/>
    <polygon points="370,1630 428,1630 442,1700 356,1700"/>
  </g>
  <!-- silhouetted soldier kneeling, centre-right -->
  <g fill="#0b0c0e">
    <circle cx="700" cy="1605" r="24"/>
    <polygon points="688,1625 712,1625 728,1695 700,1695 686,1660"/>
    <polygon points="640,1695 760,1695 772,1730 628,1730"/>
    <rect x="742" y="1580" width="10" height="120"/>
    <polygon points="742,1580 742,1556 774,1586"/>
  </g>
  <!-- scattered rocks / debris -->
  <g fill="#0b0c0e">
    <polygon points="250,1860 320,1835 360,1875 300,1900 240,1895"/>
    <polygon points="780,1880 850,1855 890,1895 830,1915 770,1905"/>
    <polygon points="480,1890 530,1870 555,1905 510,1920 475,1910"/>
  </g>
</svg>`;

async function main() {
  await mkdir(outDir, {recursive: true});

  const bgPath = join(outDir, 'bg_test.webp');
  const fgPath = join(outDir, 'fg_test.png');

  await sharp(Buffer.from(bgSvg)).webp({quality: 82}).toFile(bgPath);
  await sharp(Buffer.from(fgSvg)).png().toFile(fgPath);

  for (const p of [bgPath, fgPath]) {
    const s = await stat(p);
    console.log(`asset created: ${p} (${s.size} bytes)`);
    if (s.size === 0) throw new Error(`generated asset is empty: ${p}`);
  }
  console.log('TEST ASSETS GENERATED');
}

main().catch((err) => {
  console.error('ASSET GENERATION FAILED:', err);
  process.exit(1);
});

// Custom editorial dual-pane Markdown mark for MD Studio.
import { deflateSync, crc32 } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';

function uint32(n) {
  const b = Buffer.alloc(4);
  b.writeUInt32BE(n >>> 0);
  return b;
}

function chunk(type, data) {
  const input = Buffer.concat([Buffer.from(type), data]);
  return Buffer.concat([uint32(data.length), input, uint32(crc32(input))]);
}

function mix(a, b, t) {
  return Math.round(a + (b - a) * t);
}

function roundRectSignedDist(x, y, cx, cy, hw, hh, r) {
  const dx = Math.abs(x - cx) - hw + r;
  const dy = Math.abs(y - cy) - hh + r;
  return Math.hypot(Math.max(dx, 0), Math.max(dy, 0)) + Math.min(Math.max(dx, dy), 0) - r;
}

function segmentDist(px, py, ax, ay, bx, by) {
  const abx = bx - ax, aby = by - ay;
  const lenSq = abx * abx + aby * aby || 1;
  const t = Math.max(0, Math.min(1, ((px - ax) * abx + (py - ay) * aby) / lenSq));
  return Math.hypot(px - (ax + abx * t), py - (ay + aby * t));
}

function cover(dist, aa) {
  return Math.max(0, Math.min(1, 0.5 - dist / aa));
}

const BG = [0x2f, 0x5b, 0x4a];      // Deep forest ink green
const PAPER = [0xf6, 0xf4, 0xef];   // Warm editorial paper
const PAPER_ALT = [0xe8, 0xe3, 0xd8]; // Subtle right-pane paper tint
const INK = [0x2f, 0x5b, 0x4a];     // Matching forest mark inside page
const LINE = [0x9e, 0xad, 0xa5];    // Quiet preview lines

mkdirSync('icons', { recursive: true });
for (const n of [180, 192, 512]) {
  const data = Buffer.alloc((n * 3 + 1) * n);
  const aa = 1.1 / n;
  for (let py = 0; py < n; py++) {
    const rowOff = py * (n * 3 + 1) + 1;
    const y = (py + 0.5) / n;
    for (let px = 0; px < n; px++) {
      const x = (px + 0.5) / n;
      let r = BG[0], g = BG[1], b = BG[2];

      // Subtle paper sheet
      const sheet = roundRectSignedDist(x, y, 0.5, 0.5, 0.34, 0.27, 0.055);
      const aSheet = cover(sheet, aa);
      if (aSheet > 0) {
        const rightHalf = x > 0.5 ? cover(0.5 - x, aa) : 0;
        const pr = mix(PAPER[0], PAPER_ALT[0], rightHalf);
        const pg = mix(PAPER[1], PAPER_ALT[1], rightHalf);
        const pb = mix(PAPER[2], PAPER_ALT[2], rightHalf);
        r = mix(r, pr, aSheet);
        g = mix(g, pg, aSheet);
        b = mix(b, pb, aSheet);

        // Center divider hairline
        const divDist = Math.abs(x - 0.5) - 0.008;
        const aDiv = cover(divDist, aa) * aSheet * cover(Math.abs(y - 0.5) - 0.22, aa);
        r = mix(r, INK[0], aDiv * 0.28);
        g = mix(g, INK[1], aDiv * 0.28);
        b = mix(b, INK[2], aDiv * 0.28);

        // Left pane: crisp geometric "M" glyph
        const sw = 0.024;
        const mDist = Math.min(
          segmentDist(x, y, 0.245, 0.60, 0.245, 0.40),
          segmentDist(x, y, 0.245, 0.40, 0.33, 0.525),
          segmentDist(x, y, 0.33, 0.525, 0.415, 0.40),
          segmentDist(x, y, 0.415, 0.40, 0.415, 0.60)
        ) - sw;
        const aM = cover(mDist, aa) * aSheet;
        if (aM > 0) {
          r = mix(r, INK[0], aM);
          g = mix(g, INK[1], aM);
          b = mix(b, INK[2], aM);
        }

        // Right pane: 3 calm editorial text lines
        const bar1 = roundRectSignedDist(x, y, 0.635, 0.405, 0.095, 0.024, 0.012);
        const bar2 = roundRectSignedDist(x, y, 0.655, 0.505, 0.115, 0.016, 0.008);
        const bar3 = roundRectSignedDist(x, y, 0.625, 0.59, 0.085, 0.016, 0.008);
        const aH = cover(bar1, aa) * aSheet;
        const aB = Math.max(cover(bar2, aa), cover(bar3, aa)) * aSheet;
        if (aH > 0) {
          r = mix(r, INK[0], aH * 0.85);
          g = mix(g, INK[1], aH * 0.85);
          b = mix(b, INK[2], aH * 0.85);
        }
        if (aB > 0) {
          r = mix(r, LINE[0], aB);
          g = mix(g, LINE[1], aB);
          b = mix(b, LINE[2], aB);
        }
      }

      const off = rowOff + px * 3;
      data[off] = r;
      data[off + 1] = g;
      data[off + 2] = b;
    }
  }
  const png = Buffer.concat([
    Buffer.from('89504e470d0a1a0a', 'hex'),
    chunk('IHDR', Buffer.concat([uint32(n), uint32(n), Buffer.from([8, 2, 0, 0, 0])])),
    chunk('IDAT', deflateSync(data)),
    chunk('IEND', Buffer.alloc(0))
  ]);
  writeFileSync('icons/app-' + n + '.png', png);
}
console.log('Generated MD Studio icons (180, 192, 512)');

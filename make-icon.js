const fs = require('fs');
const zlib = require('zlib');

const SIZE = 256;
const rawData = Buffer.alloc(SIZE * (SIZE * 4 + 1));

// CRC table
const crcTable = [];
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
  crcTable[n] = c;
}
function crc32(buf) {
  let crc = 0 ^ (-1);
  for (let i = 0; i < buf.length; i++) crc = (crc >>> 8) ^ crcTable[(crc ^ buf[i]) & 0xFF];
  return (crc ^ (-1)) >>> 0;
}
function makeChunk(type, data) {
  const len = data.length;
  const buf = Buffer.alloc(8 + len + 4);
  buf.writeUInt32BE(len, 0);
  buf.write(type, 4);
  data.copy(buf, 8);
  const slice = buf.slice(4, 8 + len);
  buf.writeUInt32BE(crc32(slice), 8 + len);
  return buf;
}

// ---- helpers ----
function setPixel(x, y, r, g, b, a) {
  if (x < 0 || x >= SIZE || y < 0 || y >= SIZE) return;
  const rowStride = SIZE * 4 + 1;
  const off = y * rowStride + 1 + x * 4;
  rawData[off]     = r;
  rawData[off + 1] = g;
  rawData[off + 2] = b;
  rawData[off + 3] = a;
}
function getPixel(x, y) {
  if (x < 0 || x >= SIZE || y < 0 || y >= SIZE) return [0,0,0,0];
  const rowStride = SIZE * 4 + 1;
  const off = y * rowStride + 1 + x * 4;
  return [rawData[off], rawData[off+1], rawData[off+2], rawData[off+3]];
}
function blend(x, y, r, g, b, alpha) {
  const [br, bg, bb, ba] = getPixel(x, y);
  const a = alpha / 255;
  setPixel(x, y,
    Math.round(r * a + br * (1 - a)),
    Math.round(g * a + bg * (1 - a)),
    Math.round(b * a + bb * (1 - a)),
    Math.min(255, ba + Math.round(alpha * (1 - ba / 255)))
  );
}

// ---- draw filled AA circle ----
function fillCircle(cx, cy, radius, r, g, b, a) {
  for (let y = Math.floor(cy - radius - 1); y <= cy + radius + 1; y++) {
    for (let x = Math.floor(cx - radius - 1); x <= cx + radius + 1; x++) {
      const dist = Math.sqrt((x - cx) ** 2 + (y - cy) ** 2);
      const alpha = Math.max(0, Math.min(1, radius + 0.5 - dist));
      if (alpha > 0) blend(x, y, r, g, b, Math.round(a * alpha));
    }
  }
}

// ---- draw filled rounded rect ----
function fillRoundedRect(x0, y0, w, h, radius, r, g, b, a) {
  for (let py = y0; py < y0 + h; py++) {
    for (let px = x0; px < x0 + w; px++) {
      // Distance to nearest corner center
      const cx = Math.max(x0 + radius, Math.min(x0 + w - radius, px));
      const cy = Math.max(y0 + radius, Math.min(y0 + h - radius, py));
      const dist = Math.sqrt((px - cx) ** 2 + (py - cy) ** 2);
      const alpha = Math.max(0, Math.min(1, radius + 0.5 - dist));
      if (alpha > 0) blend(px, py, r, g, b, Math.round(a * alpha));
    }
  }
}

// ---- draw thick antialiased line ----
function drawLine(x0, y0, x1, y1, thickness, r, g, b, a) {
  const dx = x1 - x0, dy = y1 - y0;
  const len = Math.sqrt(dx * dx + dy * dy);
  const nx = -dy / len, ny = dx / len;
  const steps = Math.ceil(len * 2);
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const mx = x0 + dx * t, my = y0 + dy * t;
    for (let w = -thickness - 1; w <= thickness + 1; w += 0.5) {
      const px = Math.round(mx + nx * w);
      const py = Math.round(my + ny * w);
      const edgeDist = Math.abs(w) - thickness;
      const alpha = edgeDist > 0 ? Math.max(0, 1 - edgeDist) : 1;
      if (alpha > 0) blend(px, py, r, g, b, Math.round(a * alpha));
    }
  }
}

// ============================================================
// 1. Background — deep midnight navy gradient
// ============================================================
for (let y = 0; y < SIZE; y++) {
  rawData[y * (SIZE * 4 + 1)] = 0; // filter byte per row
  for (let x = 0; x < SIZE; x++) {
    // subtle radial glow from center
    const nx = (x / SIZE) * 2 - 1;
    const ny = (y / SIZE) * 2 - 1;
    const dist = Math.sqrt(nx * nx + ny * ny);
    const glow = Math.max(0, 1 - dist * 1.1);
    const bgR = Math.round(9  + glow * 14);
    const bgG = Math.round(11 + glow * 10);
    const bgB = Math.round(26 + glow * 20);
    setPixel(x, y, bgR, bgG, bgB, 255);
  }
}

// ============================================================
// 2. Outer glow rings (neon pink + cyan halo behind card)
// ============================================================
const CX = SIZE / 2, CY = SIZE / 2;
const CARD = 180, CORNER = 38;
const cardX = CX - CARD / 2, cardY = CY - CARD / 2;

// Pink glow halo
for (let r2 = 12; r2 >= 1; r2--) {
  const a2 = Math.round(18 * (r2 / 12));
  fillRoundedRect(cardX - r2, cardY - r2, CARD + r2*2, CARD + r2*2, CORNER + r2, 255, 61, 166, a2);
}
// Cyan secondary halo (offset)
for (let r2 = 8; r2 >= 1; r2--) {
  const a2 = Math.round(10 * (r2 / 8));
  fillRoundedRect(cardX - r2 + 4, cardY - r2 + 4, CARD + r2*2, CARD + r2*2, CORNER + r2, 53, 230, 255, a2);
}

// ============================================================
// 3. Card — dark indigo with slight gradient
// ============================================================
// Card base
fillRoundedRect(cardX, cardY, CARD, CARD, CORNER, 17, 21, 43, 255);
// Subtle inner highlight at top
for (let iy = 0; iy < 60; iy++) {
  const alpha = Math.round(30 * (1 - iy / 60));
  fillRoundedRect(cardX, cardY + iy, CARD, 1, 0, 255, 255, 255, alpha);
}
// Thin neon border
for (let rb = 2; rb >= 1; rb--) {
  const ab = rb === 2 ? 200 : 100;
  // top-left to top-right
  drawLine(cardX + CORNER, cardY + rb, cardX + CARD - CORNER, cardY + rb, 0.6, 255, 61, 166, ab);
  // bottom
  drawLine(cardX + CORNER, cardY + CARD - rb, cardX + CARD - CORNER, cardY + CARD - rb, 0.6, 53, 230, 255, ab);
  // left
  drawLine(cardX + rb, cardY + CORNER, cardX + rb, cardY + CARD - CORNER, 0.6, 255, 61, 166, ab);
  // right
  drawLine(cardX + CARD - rb, cardY + CORNER, cardX + CARD - rb, cardY + CARD - CORNER, 0.6, 53, 230, 255, ab);
}

// ============================================================
// 4. The letter "A" — white bold, centered lower
// ============================================================
// Drawn with thick lines mimicking the logo's chunky "A"
const aCX = CX - 4; // center slightly left to leave room for dot
const aTop = cardY + 44;
const aBot = cardY + CARD - 44;
const aW = 72; // half-width of A legs

// Left leg
drawLine(aCX - aW/2, aBot, aCX, aTop, 7, 255, 255, 255, 255);
// Right leg
drawLine(aCX, aTop, aCX + aW/2, aBot, 7, 255, 255, 255, 255);
// Crossbar
const crossY = aTop + (aBot - aTop) * 0.58;
drawLine(aCX - aW/2 * 0.52, crossY, aCX + aW/2 * 0.52, crossY, 5.5, 255, 255, 255, 255);

// Round the apex
fillCircle(aCX, aTop + 4, 7, 255, 255, 255, 255);

// ============================================================
// 5. Neon dot — top right of the A, neon pink with cyan halo
// ============================================================
const dotX = aCX + aW / 2 + 12;
const dotY = aTop + 2;

// Glow layers
fillCircle(dotX, dotY, 16, 255, 61, 166, 40);
fillCircle(dotX, dotY, 11, 255, 61, 166, 80);
fillCircle(dotX, dotY, 8,  255, 61, 166, 160);
// Core dot
fillCircle(dotX, dotY, 6,  255, 61, 166, 255);
// Bright center
fillCircle(dotX - 1, dotY - 1, 2, 255, 160, 220, 255);

// ============================================================
// 6. Encode PNG
// ============================================================
const ihdr = Buffer.alloc(13);
ihdr.writeUInt32BE(SIZE, 0); ihdr.writeUInt32BE(SIZE, 4);
ihdr[8] = 8; ihdr[9] = 6;

const compressed = zlib.deflateSync(rawData);
const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
const chunkIHDR = makeChunk('IHDR', ihdr);
const chunkIDAT = makeChunk('IDAT', compressed);
const chunkIEND = makeChunk('IEND', Buffer.alloc(0));

const pngBuf = Buffer.concat([signature, chunkIHDR, chunkIDAT, chunkIEND]);
fs.writeFileSync('images/icon.png', pngBuf);
console.log('Icon generated:', pngBuf.length, 'bytes');

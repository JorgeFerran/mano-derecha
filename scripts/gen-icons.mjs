/**
 * Genera los iconos PNG de la app (sin dependencias): cuadrado asfalto con el
 * rombo rojo inclinado y las dos flechas blancas del logo. Uso: node scripts/gen-icons.mjs
 */
import { writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';

const crcTable = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc = (buf) => { let c = 0xffffffff; for (const b of buf) c = crcTable[(c ^ b) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type), data]);
  const c = Buffer.alloc(4); c.writeUInt32BE(crc(td));
  return Buffer.concat([len, td, c]);
}
function png(size, px) {
  const raw = Buffer.alloc((size * 4 + 1) * size);
  for (let y = 0; y < size; y++) { raw[y * (size * 4 + 1)] = 0; for (let x = 0; x < size; x++) px(x, y).forEach((v, i) => { raw[y * (size * 4 + 1) + 1 + x * 4 + i] = v; }); }
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(size, 0); ihdr.writeUInt32BE(size, 4); ihdr[8] = 8; ihdr[9] = 6;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}
// Distancia de un punto a un segmento (para dibujar trazos con antialias).
const segDist = (px, py, ax, ay, bx, by) => { const dx = bx - ax, dy = by - ay; const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy))); return Math.hypot(px - ax - t * dx, py - ay - t * dy); };
// Flechas del logo en coordenadas 0..24 (mismo dibujo que el SVG de la cabecera).
const STROKES = [[4, 9, 17, 9], [13, 5, 17, 9], [17, 9, 13, 13], [20, 15, 7, 15], [11, 11, 7, 15], [7, 15, 11, 19]];
const BG = [11, 12, 15], RED = [225, 11, 43], WHITE = [255, 255, 255];

function draw(size, { maskable }) {
  const S = 4; // supermuestreo
  return png(size, (x, y) => {
    let acc = [0, 0, 0];
    for (let sy = 0; sy < S; sy++) for (let sx = 0; sx < S; sx++) {
      const u = (x + (sx + 0.5) / S) / size, v = (y + (sy + 0.5) / S) / size;
      let c = BG;
      // Rombo rojo inclinado (skewX -12°), más pequeño en la versión "maskable" (zona segura).
      const half = maskable ? 0.27 : 0.34, cx = 0.5 + (v - 0.5) * Math.tan(12 * Math.PI / 180);
      const inRed = Math.abs(u - cx) <= half && Math.abs(v - 0.5) <= half;
      if (inRed) {
        c = RED;
        const lx = (u - cx) / (2 * half) * 24 + 12, ly = (v - 0.5) / (2 * half) * 24 + 12;
        const d = Math.min(...STROKES.map((s) => segDist(lx, ly, ...s)));
        if (d <= 1.25) c = WHITE;
      }
      acc = acc.map((a, i) => a + c[i]);
    }
    return [...acc.map((a) => Math.round(a / (S * S))), 255];
  });
}
const out = (f) => new URL('../public/img/' + f, import.meta.url);
writeFileSync(out('icon-192.png'), draw(192, { maskable: false }));
writeFileSync(out('icon-512.png'), draw(512, { maskable: false }));
writeFileSync(out('icon-maskable-512.png'), draw(512, { maskable: true }));
writeFileSync(out('apple-touch-icon.png'), draw(180, { maskable: true }));
console.log('Iconos generados en public/img');

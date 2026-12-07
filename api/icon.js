// Dibuja el ícono de la app (una llama) como PNG, sin librerías.
// /api/icon?s=192&v=cliente|rep|staff
const zlib = require('zlib');

const TEMAS = {
  cliente: { fondo: [217, 58, 38], fuera: [255, 255, 255], dentro: [255, 194, 61] },
  rep: { fondo: [255, 194, 61], fuera: [217, 58, 38], dentro: [255, 255, 255] },
  staff: { fondo: [36, 26, 21], fuera: [217, 58, 38], dentro: [255, 194, 61] }
};

function enLlama(x, y, cx, cy, w) {
  // Pentágono superior + elipse inferior
  const p = [[cx, cy - 1.15 * w], [cx + 0.55 * w, cy - 0.35 * w], [cx + 0.62 * w, cy + 0.25 * w], [cx - 0.62 * w, cy + 0.25 * w], [cx - 0.55 * w, cy - 0.35 * w]];
  let dentro = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    if ((p[i][1] > y) !== (p[j][1] > y) && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) dentro = !dentro;
  }
  if (dentro) return true;
  const ex = (x - cx) / (0.62 * w), ey = (y - (cy + 0.25 * w)) / (0.6 * w);
  return ex * ex + ey * ey <= 1;
}

function pintar(s, tema) {
  const t = TEMAS[tema] || TEMAS.cliente, cx = s / 2, cy = s * 0.53, w = s * 0.30;
  const filas = Buffer.alloc((s * 3 + 1) * s);
  const muestras = [0.25, 0.75];
  for (let y = 0; y < s; y++) {
    const o = y * (s * 3 + 1);
    filas[o] = 0;
    for (let x = 0; x < s; x++) {
      let r = 0, g = 0, b = 0;
      for (const dy of muestras) for (const dx of muestras) {
        const px = x + dx, py = y + dy;
        const c = enLlama(px, py, cx, cy + w * 0.32, w * 0.5) ? t.dentro : enLlama(px, py, cx, cy, w) ? t.fuera : t.fondo;
        r += c[0]; g += c[1]; b += c[2];
      }
      const k = o + 1 + x * 3;
      filas[k] = r / 4; filas[k + 1] = g / 4; filas[k + 2] = b / 4;
    }
  }
  return filas;
}

const TABLA = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
function crc(buf) { let c = 0xffffffff; for (const b of buf) c = TABLA[(c ^ b) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; }
function bloque(tipo, datos) {
  const largo = Buffer.alloc(4); largo.writeUInt32BE(datos.length);
  const td = Buffer.concat([Buffer.from(tipo, 'ascii'), datos]);
  const c = Buffer.alloc(4); c.writeUInt32BE(crc(td));
  return Buffer.concat([largo, td, c]);
}
function png(s, tema) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(s, 0); ihdr.writeUInt32BE(s, 4); ihdr[8] = 8; ihdr[9] = 2; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), bloque('IHDR', ihdr), bloque('IDAT', zlib.deflateSync(pintar(s, tema), { level: 9 })), bloque('IEND', Buffer.alloc(0))]);
}

module.exports = (req, res) => {
  const u = new URL(req.url, 'http://x');
  const s = Math.max(16, Math.min(1024, parseInt(u.searchParams.get('s'), 10) || 192));
  const v = u.searchParams.get('v') || 'cliente';
  res.setHeader('Content-Type', 'image/png');
  res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
  res.end(png(s, v));
};
module.exports.png = png;

// Junta las capturas de la prueba en láminas: node scripts/contact-sheet.mjs edge-en
import fs from 'node:fs'
import path from 'node:path'
import sharp from 'sharp'
const dir = path.resolve(import.meta.dirname, '..', 'test-results', process.argv[2] ?? 'edge-en')
const files = fs.readdirSync(dir).filter((f) => f.endsWith('.png') && !f.startsWith('lamina'))
const W = 300, H = 650, COLS = 6
for (let p = 0; p * 12 < files.length; p++) {
  const part = files.slice(p * 12, p * 12 + 12)
  const composite = await Promise.all(part.map(async (f, i) => ({ input: await sharp(path.join(dir, f)).resize(W - 10, H - 10, { fit: 'cover', position: 'top' }).toBuffer(), left: (i % COLS) * W + 5, top: Math.floor(i / COLS) * H + 5 })))
  await sharp({ create: { width: W * COLS, height: H * Math.ceil(part.length / COLS), channels: 3, background: '#888' } }).composite(composite).jpeg({ quality: 85 }).toFile(path.join(dir, `lamina-${p}.jpg`))
}

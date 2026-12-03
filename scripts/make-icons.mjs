// Genera los iconos de la app a partir de un SVG: npm run icons
import fs from 'node:fs'
import path from 'node:path'
import sharp from 'sharp'

const out = path.resolve(import.meta.dirname, '..', 'public')
const face = `
  <path d="M100 44V26" stroke="#e9e0ff" stroke-width="7" stroke-linecap="round"/>
  <path d="M100 6l4 9 9 4-9 4-4 9-4-9-9-4 9-4z" fill="#ff7a66"/>
  <path d="M74 40h52c25 0 44 19 44 44v32c0 25-19 44-44 44H92l-36 20c5-9 6-17 4-24-18-6-30-21-30-40V84c0-25 19-44 44-44z" fill="#fff"/>
  <circle cx="73" cy="94" r="15" fill="#2a2042"/><circle cx="127" cy="94" r="15" fill="#2a2042"/>
  <circle cx="78" cy="88" r="5" fill="#fff"/><circle cx="132" cy="88" r="5" fill="#fff"/>
  <circle cx="50" cy="120" r="8" fill="#ff7a66"/><circle cx="150" cy="120" r="8" fill="#ff7a66"/>
  <path d="M82 120q18 26 36 0z" fill="#7c4dff" stroke="#7c4dff" stroke-width="5" stroke-linejoin="round"/>`
const svg = (scale, radius = 0) => {
  const off = (200 - 200 * scale) / 2
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8f66ff"/><stop offset="1" stop-color="#6a35ec"/></linearGradient></defs><rect width="200" height="200" rx="${radius}" fill="url(#g)"/><g transform="translate(${off} ${off + 2}) scale(${scale})">${face}</g></svg>`
}
const png = (s, size, name) => sharp(Buffer.from(s), { density: 400 }).resize(size, size).png().toFile(path.join(out, name))

fs.writeFileSync(path.join(out, 'favicon.svg'), svg(0.82, 44))
await png(svg(0.76), 180, 'apple-touch-icon.png')
await png(svg(0.82, 44), 192, 'icon-192.png')
await png(svg(0.82, 44), 512, 'icon-512.png')
await png(svg(0.62), 512, 'icon-maskable-512.png')
console.log('Iconos creados en public/')

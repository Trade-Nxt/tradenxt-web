import sharp from 'sharp'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const src = path.join(__dirname, 'public', 'images', 'logo.png')

for (const size of [192, 512]) {
  await sharp(src)
    .resize(size, size, { fit: 'contain', background: { r: 15, g: 30, b: 61, alpha: 1 } })
    .png()
    .toFile(path.join(__dirname, 'public', 'icons', `icon-${size}.png`))
  console.log(`✅ icon-${size}.png created`)
}

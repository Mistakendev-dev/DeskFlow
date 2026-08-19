import sharp from 'sharp'
import pngToIco from 'png-to-ico'
import { readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

/**
 * Rasterizes build/logo.svg into the app icons: build/icon.ico (Windows — installer, exe,
 * taskbar, tray, Start Menu) and build/icon.png (512px, used as the source for the renderer's
 * favicon-equivalent needs). Re-run after editing logo.svg.
 */

const __dirname = fileURLToPath(new URL('.', import.meta.url))
const root = resolve(__dirname, '..')
const svgPath = resolve(root, 'build', 'logo.svg')
const svg = readFileSync(svgPath)

const ICO_SIZES = [16, 24, 32, 48, 64, 128, 256]

async function main() {
  const pngBuffers = await Promise.all(
    ICO_SIZES.map((size) => sharp(svg, { density: 384 }).resize(size, size).png().toBuffer())
  )

  const icoBuffer = await pngToIco(pngBuffers)
  writeFileSync(resolve(root, 'build', 'icon.ico'), icoBuffer)
  console.log('wrote build/icon.ico')

  const png512 = await sharp(svg, { density: 384 }).resize(512, 512).png().toBuffer()
  writeFileSync(resolve(root, 'build', 'icon.png'), png512)
  console.log('wrote build/icon.png')
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})

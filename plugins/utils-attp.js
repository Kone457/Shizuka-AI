import fs from 'fs'
import path from 'path'
import { promisify } from 'util'
import { execFile } from 'child_process'
import moment from 'moment-timezone'
import { createCanvas, GlobalFonts } from '@napi-rs/canvas'
import { sticker } from '../lib/sticker.js'
import { getBotConfig } from '../lib/botconfig.js'

const exec = promisify(execFile)

const fontCandidates = [
  './node_modules/dejavu-fonts-ttf/ttf/DejaVuSans-Bold.ttf',
  './src/fonts/font.ttf',
  '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',
  '/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf'
]

let FONT_FAMILY = 'sans-serif'
for (const p of fontCandidates) {
  try {
    if (fs.existsSync(p) && GlobalFonts.registerFromPath(p, 'TtpFont')) {
      FONT_FAMILY = 'TtpFont'
      break
    }
  } catch {}
}

const COLORS = ['#FF3B30', '#FF9500', '#FFCC00', '#34C759', '#00C7BE', '#007AFF', '#AF52DE', '#FF2D55']

function layout(ctx, text, size = 420) {
  const words = text.split(/\s+/)
  let fontSize = 96
  let lines = []

  const wrap = s => {
    ctx.font = `bold ${s}px ${FONT_FAMILY}`
    lines = []
    let current = ''
    for (const word of words) {
      const test = current ? `${current} ${word}` : word
      if (ctx.measureText(test).width > size && current) {
        lines.push(current)
        current = word
      } else {
        current = test
      }
    }
    if (current) lines.push(current)
  }

  while (fontSize > 20) {
    wrap(fontSize)
    if (lines.length * fontSize * 1.15 <= 460) break
    fontSize -= 2
  }
  wrap(fontSize)
  return { lines, fontSize }
}

function draw(ctx, lines, fontSize, color) {
  ctx.clearRect(0, 0, 512, 512)
  ctx.font = `bold ${fontSize}px ${FONT_FAMILY}`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.lineJoin = 'round'
  ctx.lineWidth = Math.max(4, fontSize / 10)
  ctx.strokeStyle = '#000000'
  ctx.fillStyle = color

  const lineHeight = fontSize * 1.15
  const startY = 256 - ((lines.length - 1) * lineHeight) / 2

  lines.forEach((line, i) => {
    const y = startY + i * lineHeight
    ctx.strokeText(line, 256, y)
    ctx.fillText(line, 256, y)
  })
}

let handler = async (m, { conn, args, command }) => {
  const isAnimated = command === 'attp'
  const hora = moment.tz('America/Havana').locale('es').format('hh:mm A')
  const fecha = moment.tz('America/Havana').locale('es').format('dddd, DD [de] MMMM [de] YYYY')
  const wm = `Bot: ${getBotConfig(conn, 'packname')}\nUsuario: ${m.pushName || 'Usuario'}\nHora: ${hora}\nFecha: ${fecha}\nDueño: ${global.author}\n${global.dev}`

  if (!args[0]) {
    return conn.reply(m.chat, `《✧》 Ingresa el texto para el sticker.\nEjemplo: .${command} hola`, m)
  }

  let tempDir

  try {
    const text = args.join(' ').trim()
    const baseDir = global.tmpDir || './tmp'

    await fs.promises.mkdir(baseDir, { recursive: true })
    tempDir = await fs.promises.mkdtemp(path.join(baseDir, 'ttp-'))

    const canvas = createCanvas(512, 512)
    const ctx = canvas.getContext('2d')
    const { lines, fontSize } = layout(ctx, text)

    let buffer

    if (!isAnimated) {
      draw(ctx, lines, fontSize, '#FFFFFF')
      buffer = canvas.toBuffer('image/png')
    } else {
      const frames = COLORS.length * 2

      for (let i = 0; i < frames; i++) {
        draw(ctx, lines, fontSize, COLORS[i % COLORS.length])
        await fs.promises.writeFile(
          path.join(tempDir, `frame-${String(i).padStart(3, '0')}.png`),
          canvas.toBuffer('image/png')
        )
      }

      const output = path.join(tempDir, 'attp.webp')

      await exec('ffmpeg', [
        '-y',
        '-framerate', '8',
        '-i', path.join(tempDir, 'frame-%03d.png'),
        '-vf', 'scale=512:512:flags=lanczos,fps=8',
        '-loop', '0',
        '-c:v', 'libwebp',
        '-lossless', '1',
        '-preset', 'default',
        '-an',
        output
      ])

      buffer = await fs.promises.readFile(output)
    }

    const stiker = await sticker(buffer, false, '', wm)

    if (!stiker) {
      return conn.reply(m.chat, '《✧》 No se pudo convertir en sticker.', m)
    }

    await conn.sendMessage(m.chat, { sticker: stiker }, { quoted: m })
  } catch (e) {
    console.error(e)
    return conn.reply(m.chat, '《✧》 Error al generar el sticker.', m)
  } finally {
    if (tempDir) {
      await fs.promises.rm(tempDir, { recursive: true, force: true }).catch(() => {})
    }
  }
}

handler.help = ['attp', 'ttp']
handler.tags = ['tools']
handler.command = ['attp', 'ttp']

export default handler
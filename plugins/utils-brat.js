import fs from 'fs'
import path from 'path'
import { promisify } from 'util'
import { execFile } from 'child_process'
import moment from 'moment-timezone'
import { createCanvas, GlobalFonts } from '@napi-rs/canvas'
import { sticker } from '../lib/sticker.js'
import { getBotConfig } from '../lib/botconfig.js'

const exec = promisify(execFile)

const FONT_PATH = './src/fonts/font.ttf'
const FONT_URL = 'https://github.com/dejavu-fonts/dejavu-fonts/raw/master/ttf/DejaVuSans-Bold.ttf'

let FONT_FAMILY = 'sans-serif'

try {
  if (!fs.existsSync(FONT_PATH)) {
    await fs.promises.mkdir(path.dirname(FONT_PATH), { recursive: true })
    const res = await fetch(FONT_URL)
    if (res.ok) await fs.promises.writeFile(FONT_PATH, Buffer.from(await res.arrayBuffer()))
  }
  if (fs.existsSync(FONT_PATH) && GlobalFonts.registerFromPath(FONT_PATH, 'BratFont')) {
    FONT_FAMILY = 'BratFont'
  }
} catch {}

let handler = async (m, { conn, args }) => {
  const hora = moment.tz('America/Havana').locale('es').format('hh:mm A')
  const fecha = moment.tz('America/Havana').locale('es').format('dddd, DD [de] MMMM [de] YYYY')
  const wm = `Bot: ${getBotConfig(conn, 'packname')}\nUsuario: ${m.pushName || 'Usuario'}\nHora: ${hora}\nFecha: ${fecha}\nDueño: ${global.author}\n${global.dev}`

  let thumb = null

  try {
    const ppUrl = await conn.profilePictureUrl(m.sender, 'image')
    const res = await fetch(ppUrl)
    if (res.ok) thumb = Buffer.from(await res.arrayBuffer())
  } catch {
    try {
      const res = await fetch('https://files.evogb.win/UTpc8M.jpg')
      if (res.ok) thumb = Buffer.from(await res.arrayBuffer())
    } catch {}
  }

  const fkontak = {
    key: { fromMe: false, participant: '0@s.whatsapp.net' },
    message: {
      contactMessage: {
        displayName: m.pushName || 'Usuario',
        vcard: `BEGIN:VCARD\nVERSION:3.0\nN:;${m.pushName || 'Usuario'};;;\nFN:${m.pushName || 'Usuario'}\nitem1.TEL;waid=${m.sender.replace(/[^0-9]/g, '')}:${m.sender}\nitem1.X-ABLabel:Cel\nEND:VCARD`,
        jpegThumbnail: thumb || fs.readFileSync('./src/logo.jpg')
      }
    }
  }

  if (!args[0]) {
    return conn.reply(m.chat, '《✧》 Ingresa el texto para el vídeo.', m, { quoted: fkontak })
  }

  let tempDir

  try {
    const text = args.join(' ').trim().toLowerCase()
    const baseDir = global.tmpDir || './tmp'

    await fs.promises.mkdir(baseDir, { recursive: true })
    tempDir = await fs.promises.mkdtemp(path.join(baseDir, 'brat-'))

    const width = 512
    const height = 512
    const frames = 24
    const canvas = createCanvas(width, height)
    const ctx = canvas.getContext('2d')

    const words = text.split(/\s+/)
    let lines = []
    let fontSize = 76

    const wrap = size => {
      ctx.font = `bold ${size}px ${FONT_FAMILY}`
      lines = []
      let current = ''

      for (const word of words) {
        const test = current ? `${current} ${word}` : word

        if (ctx.measureText(test).width > 460 && current) {
          lines.push(current)
          current = word
        } else {
          current = test
        }
      }

      if (current) lines.push(current)
    }

    while (fontSize > 24) {
      wrap(fontSize)
      if (lines.length * fontSize * 1.05 <= 450) break
      fontSize -= 2
    }

    wrap(fontSize)

    for (let i = 0; i < frames; i++) {
      ctx.fillStyle = '#8ACE00'
      ctx.fillRect(0, 0, width, height)

      ctx.save()
      ctx.translate(width / 2, height / 2)
      ctx.rotate(Math.sin(i * 0.8) * 0.005)

      ctx.fillStyle = '#000000'
      ctx.font = `bold ${fontSize}px ${FONT_FAMILY}`
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'

      const lineHeight = fontSize * 1.05
      const startY = -((lines.length - 1) * lineHeight) / 2

      lines.forEach((line, index) => {
        ctx.fillText(line, 0, startY + index * lineHeight, 460)
      })

      ctx.restore()

      await fs.promises.writeFile(
        path.join(tempDir, `frame-${String(i).padStart(3, '0')}.png`),
        canvas.toBuffer('image/png')
      )
    }

    const output = path.join(tempDir, 'brat.webp')

    await exec('ffmpeg', [
      '-y',
      '-framerate', '12',
      '-i', path.join(tempDir, 'frame-%03d.png'),
      '-vf', 'scale=512:512:flags=lanczos,fps=12',
      '-loop', '0',
      '-c:v', 'libwebp',
      '-quality', '75',
      '-preset', 'default',
      '-an',
      output
    ])

    const buffer = await fs.promises.readFile(output)
    const stiker = await sticker(buffer, false, '', wm)

    if (!stiker) {
      return conn.reply(m.chat, '《✧》 No se pudo convertir el vídeo en sticker.', m, { quoted: fkontak })
    }

    await conn.sendMessage(m.chat, {
      sticker: stiker,
      forwardingScore: 0,
      isForwarded: false
    }, { quoted: fkontak })

  } catch (e) {
    console.error(e)
    return conn.reply(m.chat, '《✧》 Error al generar el vídeo.', m, { quoted: fkontak })
  } finally {
    if (tempDir) {
      await fs.promises.rm(tempDir, { recursive: true, force: true }).catch(() => {})
    }
  }
}

handler.help = ['brat']
handler.tags = ['tools']
handler.command = ['brat']

export default handler
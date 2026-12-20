import fs from 'fs'
import axios from 'axios'
import moment from 'moment-timezone'
import { createCanvas } from '@napi-rs/canvas'
import { sticker } from '../lib/sticker.js'
import { getBotConfig } from '../lib/botconfig.js'

let handler = async (m, { conn, args }) => {
  const hora = moment.tz('America/Havana').locale('es').format('hh:mm A')
  const fecha = moment.tz('America/Havana').locale('es').format('dddd, DD [de] MMMM [de] YYYY')
  const wm = `Bot: ${getBotConfig(conn, 'packname')}\nUsuario: ${m.pushName || 'Usuario'}\nHora: ${hora}\nFecha: ${fecha}\nDueño: ${global.author}\n${global.dev}`

  let thumb = null

  try {
    const ppUrl = await conn.profilePictureUrl(m.sender, 'image')
    const res = await axios.get(ppUrl, { responseType: 'arraybuffer' })
    thumb = Buffer.from(res.data)
  } catch {
    try {
      const res = await axios.get('https://files.evogb.win/UTpc8M.jpg', { responseType: 'arraybuffer' })
      thumb = Buffer.from(res.data)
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
    return conn.reply(m.chat, "《✧》 Ingresa el texto para el sticker.", m, { quoted: fkontak })
  }

  try {
    const text = args.join(' ').trim()
    const canvas = createCanvas(512, 512)
    const ctx = canvas.getContext('2d')

    ctx.fillStyle = '#8ACE00'
    ctx.fillRect(0, 0, 512, 512)

    const words = text.split(/\s+/)
    let lines = []
    let fontSize = 76

    const wrap = size => {
      ctx.font = `900 ${size}px Arial`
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

    while (fontSize > 20) {
      wrap(fontSize)
      if (lines.length * fontSize * 1.05 <= 450) break
      fontSize -= 2
    }

    wrap(fontSize)

    ctx.fillStyle = '#000000'
    ctx.font = `900 ${fontSize}px Arial`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'

    const lineHeight = fontSize * 1.05
    const startY = 256 - ((lines.length - 1) * lineHeight) / 2

    lines.forEach((line, index) => {
      ctx.fillText(line, 256, startY + index * lineHeight, 460)
    })

    const buffer = canvas.toBuffer('image/png')
    const stiker = await sticker(buffer, false, '', wm)

    if (!stiker) {
      return conn.reply(m.chat, '《✧》 No se pudo convertir la imagen en sticker.', m, { quoted: fkontak })
    }

    await conn.sendMessage(m.chat, {
      sticker: stiker,
      forwardingScore: 0,
      isForwarded: false
    }, { quoted: fkontak })

  } catch (e) {
    console.error(e)
    return conn.reply(m.chat, '《✧》 Error al generar el sticker.', m, { quoted: fkontak })
  }
}

handler.help = ['brat']
handler.tags = ['tools']
handler.command = ['brat']

export default handler

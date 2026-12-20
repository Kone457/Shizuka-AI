import fs from 'fs'
import moment from 'moment-timezone'
import { sticker } from '../lib/sticker.js'
import { getBotConfig } from '../lib/botconfig.js'

const APIS = [
  t => `https://brat.caliphdev.com/api/brat/animate?text=${t}`,
  t => `https://api.siputzx.my.id/api/m/bratvideo?text=${t}`,
  t => `https://brat.caliphdev.com/api/brat?text=${t}`,
  t => `https://api.siputzx.my.id/api/m/brat?text=${t}`
]

async function getBratBuffer(text) {
  const t = encodeURIComponent(text)
  for (const api of APIS) {
    try {
      const res = await fetch(api(t), { signal: AbortSignal.timeout(30000) })
      if (!res.ok) continue
      const type = res.headers.get('content-type') || ''
      if (type.includes('json') || type.includes('html')) continue
      const buf = Buffer.from(await res.arrayBuffer())
      if (buf.length > 1000) return buf
    } catch {}
  }
  return null
}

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

  try {
    const text = args.join(' ').trim().toLowerCase()
    const buffer = await getBratBuffer(text)

    if (!buffer) {
      return conn.reply(m.chat, '《✧》 No se pudo generar el brat, intenta de nuevo más tarde.', m, { quoted: fkontak })
    }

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
  }
}

handler.help = ['brat']
handler.tags = ['tools']
handler.command = ['brat']

export default handler
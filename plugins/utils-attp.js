import moment from 'moment-timezone'
import { sticker } from '../lib/sticker.js'
import { getBotConfig } from '../lib/botconfig.js'

const APIS = {
  attp: [
    t => `https://api.siputzx.my.id/api/m/attp?text=${t}`,
    t => `https://btch.us.kg/attp?text=${t}`
  ],
  ttp: [
    t => `https://api.siputzx.my.id/api/m/ttp?text=${t}`,
    t => `https://btch.us.kg/ttp?text=${t}`
  ]
}

async function getBuffer(type, text) {
  const t = encodeURIComponent(text)
  for (const api of APIS[type]) {
    try {
      const res = await fetch(api(t), { signal: AbortSignal.timeout(30000) })
      if (!res.ok) continue
      const ct = res.headers.get('content-type') || ''
      if (ct.includes('json') || ct.includes('html')) continue
      const buf = Buffer.from(await res.arrayBuffer())
      if (buf.length > 1000) return buf
    } catch {}
  }
  return null
}

let handler = async (m, { conn, args, command }) => {
  const type = command === 'ttp' ? 'ttp' : 'attp'
  const hora = moment.tz('America/Havana').locale('es').format('hh:mm A')
  const fecha = moment.tz('America/Havana').locale('es').format('dddd, DD [de] MMMM [de] YYYY')
  const wm = `Bot: ${getBotConfig(conn, 'packname')}\nUsuario: ${m.pushName || 'Usuario'}\nHora: ${hora}\nFecha: ${fecha}\nDueño: ${global.author}\n${global.dev}`

  if (!args[0]) {
    return conn.reply(m.chat, `《✧》 Ingresa el texto para el sticker.\nEjemplo: .${type} hola`, m)
  }

  try {
    const text = args.join(' ').trim()
    const buffer = await getBuffer(type, text)

    if (!buffer) {
      return conn.reply(m.chat, '《✧》 No se pudo generar el sticker, intenta más tarde.', m)
    }

    const stiker = await sticker(buffer, false, '', wm)

    if (!stiker) {
      return conn.reply(m.chat, '《✧》 No se pudo convertir en sticker.', m)
    }

    await conn.sendMessage(m.chat, { sticker: stiker }, { quoted: m })
  } catch (e) {
    console.error(e)
    return conn.reply(m.chat, '《✧》 Error al generar el sticker.', m)
  }
}

handler.help = ['attp', 'ttp']
handler.tags = ['tools']
handler.command = ['attp', 'ttp']

export default handler
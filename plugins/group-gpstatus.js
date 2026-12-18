import { generateWAMessageContent, generateWAMessageFromContent } from '@whiskeysockets/baileys'

const COLORS = {
  rojo: '#e53935',
  azul: '#1e88e5',
  verde: '#43a047',
  amarillo: '#fdd835',
  naranja: '#fb8c00',
  morado: '#8e24aa',
  rosa: '#ec407a',
  negro: '#000000',
  blanco: '#ffffff',
  gris: '#757575',
  celeste: '#29b6f6',
  cafe: '#6d4c41',
  turquesa: '#00acc1'
}

const toArgb = hex => parseInt('FF' + hex.replace('#', ''), 16)

var handler = async (m, { conn, text, usedPrefix, command }) => {
  const q = m.quoted ? m.quoted : m
  const mime = (q.msg || q).mimetype || q.mediaType || ''

  let color = null
  let caption = text || ''

  const match = caption.match(/(?:^|\s)-(#?[a-z0-9]+)(?=\s|$)/i)

  if (match) {
    const key = match[1].toLowerCase()

    if (COLORS[key]) {
      color = COLORS[key]
      caption = caption.replace(match[0], ' ').trim()
    } else if (/^#[0-9a-f]{6}$/i.test(key)) {
      color = key
      caption = caption.replace(match[0], ' ').trim()
    }
  }

  if (!caption && !/image|video|audio/.test(mime)) {
    return conn.reply(
      m.chat,
      `《✧》 Escribe un texto o responde a una imagen, video o audio.\nEjemplo: ${usedPrefix}${command} Reunión mañana a las 8 -rojo\n\n✰ Colores: ${Object.keys(COLORS).join(', ')}`,
      m
    )
  }

  try {
    await m.react?.('🕒')

    let payload
    let options = { upload: conn.waUploadToServer }

    if (/image/.test(mime)) {
      payload = { image: await q.download(), caption }
    } else if (/video/.test(mime)) {
      payload = { video: await q.download(), caption }
    } else if (/audio/.test(mime)) {
      payload = { audio: await q.download(), mimetype: 'audio/mp4', ptt: true }
    } else {
      const randomColor = Object.values(COLORS)[Math.floor(Math.random() * Object.values(COLORS).length)]
      const bg = color || randomColor
      const textColor = ['#fdd835', '#ffffff'].includes(bg) ? 0xFF000000 : 0xFFFFFFFF

      payload = { text: caption }
      options.backgroundColor = toArgb(bg)
      options.font = Math.floor(Math.random() * 5)
      options.textColor = textColor
    }

    const content = await generateWAMessageContent(payload, options)

    if (content.extendedTextMessage && options.textColor) {
      content.extendedTextMessage.textArgb = options.textColor
    }

    const msg = generateWAMessageFromContent(
      m.chat,
      { groupStatusMessageV2: { message: content } },
      { userJid: conn.user.id }
    )

    await conn.relayMessage(m.chat, msg.message, { messageId: msg.key.id })

    await m.react?.('✅')
  } catch (error) {
    await m.react?.('✖️')
    await conn.reply(m.chat, `《✧》 No se pudo subir el estado.\n\n✰ Detalles: ${error.message}`, m)
  }
}

handler.help = ['gpstatus']
handler.tags = ['grupo']
handler.command = ['gpstatus', 'estadogrupo', 'statusgrupo']
handler.group = true
handler.admin = true
handler.botAdmin = true

export default handler
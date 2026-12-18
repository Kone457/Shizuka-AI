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

const toArgb = hex => (parseInt('FF' + hex.replace('#', ''), 16) >>> 0)

var handler = async (m, { conn, text, usedPrefix, command }) => {
  const q = m.quoted ? m.quoted : m
  const mime = (q.msg || q).mimetype || q.mediaType || ''
  const isImage = /image/.test(mime)
  const isVideo = /video/.test(mime)
  const isAudio = /audio/.test(mime)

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

  if (!caption && !isImage && !isVideo && !isAudio) {
    return conn.reply(
      m.chat,
      `《✧》 Escribe un texto o responde a una imagen, video o audio.\nEjemplo: ${usedPrefix}${command} Reunión mañana a las 8 -rojo\n\n✰ Colores: ${Object.keys(COLORS).join(', ')}`,
      m
    )
  }

  try {
    await m.react?.('🕒')

    let payload
    const isText = !isImage && !isVideo && !isAudio

    if (isImage) {
      const buffer = await q.download()
      if (!buffer?.length) throw new Error('No se pudo descargar la imagen.')
      payload = { image: buffer, mimetype: 'image/jpeg', caption }
    } else if (isVideo) {
      const buffer = await q.download()
      if (!buffer?.length) throw new Error('No se pudo descargar el video.')
      payload = { video: buffer, mimetype: 'video/mp4', caption }
    } else if (isAudio) {
      const buffer = await q.download()
      if (!buffer?.length) throw new Error('No se pudo descargar el audio.')
      payload = { audio: buffer, mimetype: 'audio/mp4', ptt: true }
    } else {
      payload = { text: caption }
    }

    const content = await generateWAMessageContent(payload, {
      upload: conn.waUploadToServer
    })

    if (isText) {
      const values = Object.values(COLORS)
      const bg = color || values[Math.floor(Math.random() * values.length)]
      const textColor = ['#fdd835', '#ffffff'].includes(bg) ? 0xFF000000 : 0xFFFFFFFF

      const ext = content.extendedTextMessage || (content.extendedTextMessage = { text: caption })
      ext.text = caption
      ext.backgroundArgb = toArgb(bg)
      ext.textArgb = textColor >>> 0
      ext.font = Math.floor(Math.random() * 5)
    } else if (!content.imageMessage && !content.videoMessage && !content.audioMessage) {
      throw new Error('No se generó el contenido multimedia.')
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
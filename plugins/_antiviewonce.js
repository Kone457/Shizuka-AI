import { downloadContentFromMessage } from '@whiskeysockets/baileys'

const MEDIA = ['imageMessage', 'videoMessage', 'audioMessage']
const TEXT = ['conversation', 'extendedTextMessage']

function unwrap(message) {
  let msg = message
  for (let i = 0; i < 5 && msg; i++) {
    const next =
      msg.ephemeralMessage?.message ||
      msg.viewOnceMessageV2?.message ||
      msg.viewOnceMessageV2Extension?.message ||
      msg.viewOnceMessage?.message ||
      msg.documentWithCaptionMessage?.message
    if (!next) break
    msg = next
  }
  return msg
}

function findViewOnce(m) {
  const raw = m.message || {}
  const eph = raw.ephemeralMessage?.message || {}
  const wrapped = !!(
    raw.viewOnceMessage || raw.viewOnceMessageV2 || raw.viewOnceMessageV2Extension ||
    eph.viewOnceMessage || eph.viewOnceMessageV2 || eph.viewOnceMessageV2Extension
  )

  const base = unwrap(raw)

  for (const type of MEDIA) {
    const node = base?.[type]
    if (node && (wrapped || node.viewOnce)) return { type, node }
  }

  if (m.msg?.viewOnce && MEDIA.includes(m.mtype)) {
    return { type: m.mtype, node: m.msg }
  }

  for (const type of TEXT) {
    const node = base?.[type]
    if (!node) continue
    const text = typeof node === 'string' ? node : node.text
    if (text && (wrapped || node.viewOnce)) return { type, node, text }
  }

  return null
}

async function download(m, node, type) {
  try {
    if (typeof m.download === 'function') {
      const buf = await m.download()
      if (buf?.length) return buf
    }
  } catch (e) {
    console.error('[antiviewonce] m.download falló:', e?.message || e)
  }

  const stream = await downloadContentFromMessage(node, type.replace('Message', ''))
  const chunks = []
  for await (const chunk of stream) chunks.push(chunk)
  return Buffer.concat(chunks)
}

async function send(conn, chat, content, m) {
  try {
    return await conn.sendMessage(chat, content, { quoted: m })
  } catch (e) {
    console.error('[antiviewonce] envío con quoted falló:', e?.message || e)
    return await conn.sendMessage(chat, content)
  }
}

export async function before(m, { conn, isAdmin, isOwner, isROwner }) {
  if (!m.isGroup || !m.message) return

  const chat = global.db.data.chats[m.chat]
  if (!chat?.antiviewonce) return

  const found = findViewOnce(m)
  if (!found) return

  console.log('[antiviewonce] detectado:', found.type, 'de', m.sender, '| admin:', isAdmin, '| owner:', isOwner, '| fromMe:', m.fromMe)

  if (isAdmin || isOwner || isROwner || m.fromMe) return

  try {
    const { type, node, text } = found
    const user = `@${m.sender.split('@')[0]}`
    const mentions = [m.sender]

    if (TEXT.includes(type)) {
      await send(conn, m.chat, {
        text: `*「 ANTI VER UNA VEZ 」*\n\n《✧》 ${user} envió este texto:\n\n${text}`,
        mentions
      }, m)
      return true
    }

    const buffer = await download(m, node, type)

    if (!buffer?.length) {
      console.error('[antiviewonce] buffer vacío, no se pudo descargar el archivo')
      return
    }

    const caption = `*「 ANTI VER UNA VEZ 」*\n\n《✧》 ${user} envió esto:${node.caption ? `\n\n${node.caption}` : ''}`

    if (type === 'imageMessage') {
      await send(conn, m.chat, {
        image: buffer,
        mimetype: node.mimetype || 'image/jpeg',
        caption,
        mentions
      }, m)
    } else if (type === 'videoMessage') {
      await send(conn, m.chat, {
        video: buffer,
        mimetype: node.mimetype || 'video/mp4',
        caption,
        mentions
      }, m)
    } else {
      await send(conn, m.chat, { text: caption, mentions }, m)
      await send(conn, m.chat, {
        audio: buffer,
        mimetype: node.mimetype || 'audio/ogg; codecs=opus',
        ptt: !!node.ptt
      }, m)
    }

    return true
  } catch (e) {
    console.error('Anti viewonce error:', e)
  }
}
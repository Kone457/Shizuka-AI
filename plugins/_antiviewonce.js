import { downloadContentFromMessage } from '@whiskeysockets/baileys'

const MEDIA = ['imageMessage', 'videoMessage', 'audioMessage']
const TEXT = ['conversation', 'extendedTextMessage']

function findViewOnce(message) {
  const msg = message?.ephemeralMessage?.message || message
  const inner =
    msg?.viewOnceMessageV2?.message ||
    msg?.viewOnceMessageV2Extension?.message ||
    msg?.viewOnceMessage?.message
  const base = inner || msg

  for (const type of MEDIA) {
    const node = base?.[type]
    if (node && (inner || node.viewOnce)) return { type, node }
  }

  for (const type of TEXT) {
    const node = base?.[type]
    if (!node) continue
    const text = typeof node === 'string' ? node : node.text
    if (text && (inner || node.viewOnce)) return { type, node, text }
  }

  return null
}

async function download(node, type) {
  const stream = await downloadContentFromMessage(node, type.replace('Message', ''))
  const chunks = []
  for await (const chunk of stream) chunks.push(chunk)
  return Buffer.concat(chunks)
}

export async function before(m, { conn, isAdmin, isOwner, isROwner }) {
  if (!m.isGroup) return
  if (isAdmin || isOwner || isROwner || m.fromMe) return
  if (!m.message) return

  const chat = global.db.data.chats[m.chat]
  if (!chat?.antiviewonce) return

  const found = findViewOnce(m.message)
  if (!found) return

  try {
    const { type, node, text } = found
    const user = `@${m.sender.split('@')[0]}`
    const opts = { quoted: m }
    const mentions = [m.sender]

    if (TEXT.includes(type)) {
      await conn.sendMessage(
        m.chat,
        { text: `*「 ANTI VER UNA VEZ 」*\n\n《✧》 ${user} envió este texto:\n\n${text}`, mentions },
        opts
      )
      return true
    }

    const buffer = await download(node, type)
    if (!buffer?.length) return

    const caption = `*「 ANTI VIEWONCE 」*\n\n《✧》 ${user} envió esto:${node.caption ? `\n\n${node.caption}` : ''}`

    if (type === 'imageMessage') {
      await conn.sendMessage(m.chat, { image: buffer, caption, mentions }, opts)
    } else if (type === 'videoMessage') {
      await conn.sendMessage(m.chat, { video: buffer, caption, mentions }, opts)
    } else {
      await conn.sendMessage(m.chat, { text: caption, mentions }, opts)
      await conn.sendMessage(m.chat, {
        audio: buffer,
        mimetype: node.mimetype || 'audio/ogg; codecs=opus',
        ptt: !!node.ptt
      }, opts)
    }

    return true
  } catch (e) {
    console.error('Anti viewonce error:', e)
  }
}
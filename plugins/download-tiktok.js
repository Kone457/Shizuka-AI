import axios from 'axios'
import fs from 'fs'
import os from 'os'
import path from 'path'
import { writeFileSync, unlinkSync } from 'fs'
import { exec } from 'child_process'

const LIMITE_MB = 50

const isUrl = (text) => /^https?:\/\/[^\s]+$/i.test(text)

const isTikTokUrl = (text) => {
  try {
    const { hostname } = new URL(text)
    return [
      'tiktok.com',
      'www.tiktok.com',
      'm.tiktok.com',
      'vt.tiktok.com',
      'vm.tiktok.com'
    ].includes(hostname)
  } catch {
    return false
  }
}

async function resolveTikTokUrl(url) {
  try {
    const res = await axios.get(url, {
      maxRedirects: 5,
      headers: { 'User-Agent': 'Mozilla/5.0' }
    })
    return res.request?.res?.responseUrl || url
  } catch {
    return url
  }
}

const mp4ToWebp = (input, output) => {
  return new Promise((resolve, reject) => {
    exec(
      `ffmpeg -i "${input}" -vf "scale=512:512:force_original_aspect_ratio=decrease,fps=15,pad=512:512:-1:-1:color=white@0.0" -loop 0 -ss 0 -t 6 -preset default -an -vsync 0 "${output}" -y`,
      (err) => {
        if (err) reject(err)
        else resolve(output)
      }
    )
  })
}

async function sendMp4Sticker(conn, chat, url, quoted) {
  const tmpMp4 = path.join(os.tmpdir(), `${Date.now()}.mp4`)
  const tmpWebp = path.join(os.tmpdir(), `${Date.now()}.webp`)
  try {
    const { data } = await axios.get(url, { responseType: 'arraybuffer' })
    writeFileSync(tmpMp4, Buffer.from(data))
    await mp4ToWebp(tmpMp4, tmpWebp)
    await conn.sendMessage(chat, { sticker: fs.readFileSync(tmpWebp) }, { quoted })
  } finally {
    if (fs.existsSync(tmpMp4)) unlinkSync(tmpMp4)
    if (fs.existsSync(tmpWebp)) unlinkSync(tmpWebp)
  }
}

function randomSticker(list) {
  return list[Math.floor(Math.random() * list.length)]
}

async function tryRandomSticker(conn, chat, list, quoted) {
  const url = randomSticker(list)
  try {
    await sendMp4Sticker(conn, chat, url, quoted)
  } catch {}
}

const successStickers = [
  'https://files.evogb.win/LEqn4G.mp4',
  'https://cloud.wisp.uno/files/3b32ef022107.mp4',
  'https://cloud.wisp.uno/files/8b7203ab80fc.mp4'
]

const errorStickers = [
  'https://files.evogb.win/Y8tiC9.mp4',
  'https://cloud.wisp.uno/files/233b9311b40f.mp4',
  'https://cloud.wisp.uno/files/4db52c2a1f00.mp4'
]

async function downloadTikTok(url) {
  const apis = [
    async () => {
      const res = await axios.get(`${api.url4}/download/tiktok?url=${encodeURIComponent(url)}`)
      const json = res.data
      const data = json?.result?.data || json?.data || json?.result
      if (json?.status === false || json?.estado === false) throw new Error('API url4 no disponible.')
      const video = data?.hdplay || data?.play || data?.wmplay
      if (!video) throw new Error('Sin video en API url4.')
      return { video, title: data.title || 'Sin título' }
    },
    async () => {
      const res = await fetch(`${api.url}/download/tiktok?url=${encodeURIComponent(url)}&apikey=${api.key}`)
      const json = await res.json()
      if (!res.ok || !json.status || !json.result?.data) throw new Error('API principal no disponible.')
      const data = json.result.data
      const video = data.hdplay || data.play || data.wmplay
      if (!video) throw new Error('Sin video en API principal.')
      return { video, title: data.title || 'Sin título' }
    },
    async () => {
      const res = await fetch(`https://aquire-api.vercel.app/download/tiktok?url=${encodeURIComponent(url)}`)
      const json = await res.json()
      if (!res.ok || !json.status || !json.result?.data) throw new Error('API de reserva no disponible.')
      const data = json.result.data
      const video = data.hdplay || data.play || data.wmplay
      if (!video) throw new Error('La API de reserva no devolvió un video.')
      return { video, title: data.title || 'Sin título' }
    }
  ]

  let error
  for (const request of apis) {
    try {
      return await request()
    } catch (e) {
      error = e
    }
  }
  throw error || new Error('Fallaron las APIs de descarga.')
}

async function searchTikTok(query) {
  const apis = [
    async () => {
      const res = await axios.get(`${api.url4}/search/tiktok?q=${encodeURIComponent(query)}`)
      const json = res.data
      const results = Array.isArray(json?.result) ? json.result : json?.result?.videos || json?.data || []
      if (json?.status === false || json?.estado === false || !results.length) throw new Error('Sin resultados en url4.')
      return results
    },
    async () => {
      const res = await fetch(`${api.url}/search/tiktok?q=${encodeURIComponent(query)}&apikey=${api.key}`)
      const json = await res.json()
      if (!res.ok || !json.status || !json.result?.length) throw new Error('Sin resultados en API principal.')
      return json.result
    }
  ]

  let error
  for (const request of apis) {
    try {
      return await request()
    } catch (e) {
      error = e
    }
  }
  throw error || new Error('No se encontró ningún video.')
}

const handler = async (m, { conn, args }) => {
  if (!args.length) {
    return conn.reply(m.chat, '《✧》 Ingresa un enlace o una búsqueda.', m)
  }

  await conn.sendMessage(m.chat, { react: { text: '⏳', key: m.key } })

  let fkontak
  try {
    let thumb
    try {
      const pp = await conn.profilePictureUrl(m.sender, 'image')
      const buf = await axios.get(pp, { responseType: 'arraybuffer' })
      thumb = Buffer.from(buf.data)
    } catch {
      thumb = fs.readFileSync('./src/logo.jpg')
    }
    fkontak = {
      key: { fromMe: false, participant: '0@s.whatsapp.net' },
      message: {
        contactMessage: {
          displayName: m.pushName,
          vcard: `BEGIN:VCARD\nVERSION:3.0\nN:;${m.pushName};;;\nFN:${m.pushName}\nitem1.TEL;waid=${m.sender.replace(/[^0-9]/g, '')}:${m.sender}\nitem1.X-ABLabel:Cel\nEND:VCARD`,
          jpegThumbnail: thumb
        }
      }
    }
  } catch {
    fkontak = m
  }

  try {
    let video
    let text = '✿ Aquí tienes.'
    const query = args.join(' ')

    if (isUrl(query)) {
      if (!isTikTokUrl(query)) throw new Error('El enlace no pertenece a TikTok.')
      let url = query
      if (url.includes('vt.tiktok.com') || url.includes('vm.tiktok.com')) {
        url = await resolveTikTokUrl(url)
      }
      const result = await downloadTikTok(url)
      video = result.video
      text += `\n\n📝 ${result.title}`
    } else {
      const results = await searchTikTok(query)
      const first = results[0]
      if (!first) throw new Error('No se encontró ningún video.')
      video = first.play || first.hdplay || first.wmplay
      if (!video) throw new Error('La búsqueda no devolvió un enlace de descarga.')
      text += `\n\n📝 ${first.title || 'Sin título'}`
    }

    if (!video) throw new Error('No se pudo obtener el archivo de video.')

    let sizeMB = 0
    try {
      const head = await fetch(video, { method: 'HEAD' })
      sizeMB = Number(head.headers.get('content-length') || 0) / (1024 * 1024)
    } catch {}

    if (sizeMB > LIMITE_MB) {
      await conn.sendMessage(
        m.chat,
        {
          document: { url: video },
          mimetype: 'video/mp4',
          fileName: 'tiktok.mp4',
          caption: text
        },
        { quoted: m }
      )
    } else {
      await conn.sendFile(m.chat, video, 'tiktok.mp4', text, m)
    }

    await conn.sendMessage(m.chat, { react: { text: '✅', key: m.key } })
    await tryRandomSticker(conn, m.chat, successStickers, fkontak)
  } catch (e) {
    await conn.reply(m.chat, `❏ Error.\n❏ Detalles: ${e.message || 'Error desconocido.'}`, m)
    await conn.sendMessage(m.chat, { react: { text: '⚠️', key: m.key } })
    await tryRandomSticker(conn, m.chat, errorStickers, fkontak)
  }
}

handler.command = ['tiktok', 'tt']
handler.help = ['tiktok']
handler.tags = ['descargas']
handler.group = true

export default handler
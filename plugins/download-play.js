import fetch from 'node-fetch'
import axios from 'axios'
import fs from 'fs'
import { Client } from 'youtubei'

const LIMITE_MB = 50

const youtube = new Client()

const isUrl = (text) => /^https?:\/\/(www\.)?(youtube\.com|youtu\.be)\/[^\s]+$/i.test(text)

function formatDuration(seconds) {
  const s = Number(seconds) || 0
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const sec = s % 60
  if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`
  return `${m}:${String(sec).padStart(2, '0')}`
}

function normalizeVideo(video) {
  return {
    ...video,
    url: video.url || `https://www.youtube.com/watch?v=${video.id}`,
    thumbnail: typeof video.thumbnail === 'string' ? video.thumbnail : video.thumbnail?.url || video.thumbnails?.[0]?.url || video.image || null,
    timestamp: formatDuration(video.duration),
    seconds: typeof video.duration === 'number' ? video.duration : 0,
    author: video.author || { name: video.channel?.name || 'Desconocido' }
  }
}

async function searchVideos(query) {
  const result = await youtube.search(query, { type: 'video' })
  return (result.items || [])
    .filter(video => video.id && video.title)
    .map(normalizeVideo)
}

async function buildContact(m, conn) {
  let thumb = null
  try {
    const ppUrl = await conn.profilePictureUrl(m.sender, 'image')
    if (ppUrl) {
      const res = await axios.get(ppUrl, { responseType: 'arraybuffer' })
      thumb = Buffer.from(res.data, 'binary')
    }
  } catch {
    try {
      thumb = fs.readFileSync('./src/logo.jpg')
    } catch {
      thumb = null
    }
  }
  return {
    key: {
      fromMe: false,
      participant: '0@s.whatsapp.net'
    },
    message: {
      contactMessage: {
        displayName: m.pushName || 'Usuario',
        vcard: `BEGIN:VCARD
VERSION:3.0
N:;${m.pushName || 'Usuario'};;;
FN:${m.pushName || 'Usuario'}
item1.TEL;waid=${(m.sender || '').replace(/[^0-9]/g, '')}:${m.sender || ''}
item1.X-ABLabel:Cel
END:VCARD`,
        jpegThumbnail: thumb || null
      }
    }
  }
}

function getDurationSeconds(value) {
  if (typeof value === 'number') return value
  if (!value) return 0
  if (typeof value === 'string') {
    if (/^\d+$/.test(value)) return Number(value)
    const parts = value.split(':').map(Number)
    if (parts.some(isNaN)) return 0
    if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2]
    if (parts.length === 2) return parts[0] * 60 + parts[1]
    if (parts.length === 1) return parts[0]
  }
  return 0
}

async function downloadWithApi(link, isAudio) {
  if (!isAudio) {
    try {
      const videoRes = await fetch(`${api.url}/download/youtube?url=${encodeURIComponent(link)}&apikey=${api.key}`)
      if (videoRes.ok) {
        const videoJson = await videoRes.json()
        if (videoJson.status && videoJson.result?.video) {
          return {
            data: {
              title: videoJson.result.title,
              thumbnail: videoJson.result.thumbnail,
              duration: videoJson.result.duration,
              author: videoJson.result.channel,
              download: videoJson.result.video
            },
            downloadUrl: videoJson.result.video
          }
        }
      }
    } catch {}
  }

  try {
    const endpoint = isAudio ? 'mp3' : 'mp4'
    const res = await fetch(`${api.url4}/download/${endpoint}?url=${encodeURIComponent(link)}`)
    if (res.ok) {
      const json = await res.json()
      if (json.status && json.result?.status !== false) {
        const result = json.result
        const downloadUrl = isAudio ? result.url : result.dl_url
        if (downloadUrl) {
          return {
            data: {
              title: result.info?.title || result.title,
              thumbnail: result.info?.thumbnail || result.thumb,
              duration: result.info?.duration || result.duration,
              author: result.info?.channel || result.author,
              download: downloadUrl
            },
            downloadUrl
          }
        }
      }
    }
  } catch {}

  const fallbackUrl = isAudio
    ? `${api.url3}/faa/ytmp3?url=${encodeURIComponent(link)}`
    : `${api.url3}/faa/ytmp4?url=${encodeURIComponent(link)}`
  try {
    const fallbackRes = await fetch(fallbackUrl)
    if (fallbackRes.ok) {
      const fallbackJson = await fallbackRes.json()
      if (fallbackJson.status && fallbackJson.result) {
        const result = fallbackJson.result
        const downloadUrl = isAudio ? result.mp3 : result.download_url
        if (downloadUrl) {
          return {
            data: {
              title: result.title,
              thumbnail: result.thumbnail,
              duration: result.duration,
              download: downloadUrl
            },
            downloadUrl
          }
        }
      }
    }
  } catch {}

  try {
    const res = await fetch(`${api.url}/download/audio?url=${encodeURIComponent(link)}&apikey=${api.key}`)
    if (res.ok) {
      const json = await res.json()
      if (json.status && json.result?.url) {
        return {
          data: {
            title: json.result.info?.title,
            thumbnail: json.result.info?.thumbnail,
            duration: json.result.info?.duration,
            download: json.result.url
          },
          downloadUrl: json.result.url
        }
      }
    }
  } catch {}

  const endpoint = isAudio
    ? `${api.url2}/download/ytmp3`
    : `${api.url2}/download/ytmp4`
  const downloadApiUrl = isAudio
    ? `${endpoint}?url=${encodeURIComponent(link)}`
    : `${endpoint}?url=${encodeURIComponent(link)}&format=360p`
  const res = await fetch(downloadApiUrl)
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  const json = await res.json()
  if (!json.status || !json.data?.download) throw new Error('API failed')
  return {
    data: json.data,
    downloadUrl: json.data.download
  }
}

const handler = async (m, { conn, command, text }) => {
  const fkontak = await buildContact(m, conn)
  if (!text) {
    await conn.sendMessage(m.chat, {
      react: {
        text: '⚠️',
        key: m.key
      }
    })
    return conn.sendMessage(
      m.chat,
      {
        text: 'Ingresa el nombre o link de YouTube.'
      },
      {
        quoted: fkontak
      }
    )
  }
  try {
    await conn.sendMessage(m.chat, {
      react: {
        text: '⏳',
        key: m.key
      }
    })
    let link = text
    let selectedItem = null
    if (!isUrl(text)) {
      const videos = await searchVideos(text)
      if (!videos.length) {
        await conn.sendMessage(m.chat, {
          react: {
            text: '❌',
            key: m.key
          }
        })
        return conn.sendMessage(
          m.chat,
          {
            text: 'No se encontró coincidencia, intenta otro nombre.'
          },
          {
            quoted: fkontak
          }
        )
      }
      selectedItem = videos[0]
      link = selectedItem.url
      const caption = `
╭─ׅ─ׅ┈ ─๋︩︪─❖─๋︩︪─┈─ׅ─ׅ╮
╭╼☁️ 𝐘𝐎𝐔𝐓𝐔𝐁𝐄 ☁️╮
├ׁ̟̇❍✎ ❖ ${selectedItem.title || 'YouTube Content'}
├ׁ̟̇❍✎ ✿ Canal: ${selectedItem.author?.name || 'Desconocido'}
├ׁ̟̇❍✎ ⏱️ Duración: ${selectedItem.timestamp || 'Desconocido'}
├ׁ̟̇❍✎ 🔗 Link:
├ׁ̟̇❍✎ ${link}
╰─ׅ─ׅ┈ ─๋︩︪─❖─๋︩︪─┈─ׅ─ׅ╯
`.trim()
      if (selectedItem.thumbnail) {
        try {
          const thumbRes = await fetch(selectedItem.thumbnail)
          const thumb = await thumbRes.buffer()
          await conn.sendMessage(
            m.chat,
            {
              image: thumb,
              caption
            },
            {
              quoted: fkontak
            }
          )
        } catch {
          await conn.sendMessage(
            m.chat,
            {
              text: caption
            },
            {
              quoted: fkontak
            }
          )
        }
      } else {
        await conn.sendMessage(
          m.chat,
          {
            text: caption
          },
          {
            quoted: fkontak
          }
        )
      }
    } else {
      try {
        const videos = await searchVideos(text)
        const video = videos.find(item => item.url === text) || videos[0]
        if (video) selectedItem = video
      } catch {}
    }
    const isAudio = ['play', 'mp3', 'ytmp3'].includes(command)
    const { data, downloadUrl } = await downloadWithApi(link, isAudio)
    const cleanTitle = (data.title || selectedItem?.title || 'descarga')
      .replace(/[^\w\s-]/gi, '')
      .trim()
    await conn.sendMessage(m.chat, {
      react: {
        text: '✅',
        key: m.key
      }
    })
    if (isAudio) {
      return conn.sendMessage(
        m.chat,
        {
          audio: {
            url: downloadUrl
          },
          mimetype: 'audio/mpeg',
          fileName: `${cleanTitle || 'audio'}.mp3`
        },
        {
          quoted: fkontak
        }
      )
    }

    let sizeMB = 0
    try {
      const head = await fetch(downloadUrl, { method: 'HEAD' })
      let len = Number(head.headers.get('content-length') || 0)
      if (!len) {
        const probe = await fetch(downloadUrl, { headers: { Range: 'bytes=0-0' } })
        const cr = probe.headers.get('content-range')
        if (cr) len = Number(cr.split('/')[1] || 0)
      }
      sizeMB = len / (1024 * 1024)
    } catch {}

    if (sizeMB > LIMITE_MB) {
      return conn.sendMessage(
        m.chat,
        {
          document: {
            url: downloadUrl
          },
          mimetype: 'video/mp4',
          fileName: `${cleanTitle || 'video'}.mp4`
        },
        {
          quoted: fkontak
        }
      )
    }

    return conn.sendMessage(
      m.chat,
      {
        video: {
          url: downloadUrl
        },
        mimetype: 'video/mp4',
        fileName: `${cleanTitle || 'video'}.mp4`
      },
      {
        quoted: fkontak
      }
    )
  } catch (e) {
    await conn.sendMessage(m.chat, {
      react: {
        text: '❌',
        key: m.key
      }
    })
    return conn.sendMessage(
      m.chat,
      {
        text: 'Error inesperado, intenta nuevamente.'
      },
      {
        quoted: fkontak
      }
    )
  }
}

handler.command = ['play', 'play2', 'mp3', 'mp4', 'ytmp3', 'ytmp4']
handler.tags = ['descargas']
handler.help = ['play']
handler.group = true

export default handler
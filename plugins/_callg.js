import fetch from 'node-fetch'
import axios from 'axios'
import fs from 'fs'
import { pipeline } from 'stream/promises'
import { execFile } from 'child_process'
import { promisify } from 'util'
import { Client } from 'youtubei'
import { createAudioPlayer, createAudioResource, createVideoPlayer, createVideoResource, createCallManager, entersState, CallStatus } from 'baileys-voip'

const execFileAsync = promisify(execFile)
const youtube = new Client()

const VIDEO_FPS = 15
const MAX_CALL_MS = 5 * 60_000
const MAX_QUEUE = 10
const MAX_MEDIA_MB = 100
const NO_ANSWER_MS = 60_000
const EMPTY_GRACE_MS = 5_000

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const jidUser = (jid) => String(jid || '').split('@')[0].split(':')[0]

let calls = null
function getCalls(conn) {
  if (!calls) {
    calls = createCallManager(conn)
    calls.on('incoming', async (offer) => {
      try { await offer.reject() } catch {}
    })
  }
  return calls
}

function friendlyError(message) {
  const msg = String(message || '')
  if (/requires 1\.\.=31 remote users/i.test(msg)) {
    return 'El grupo supera el límite de usuarios para una llamada (máximo 32 contando al bot).'
  }
  return msg
}

function formatEndReason(reason) {
  if (reason == null) return 'sin motivo'
  if (typeof reason === 'string') return reason
  if (typeof reason === 'object') {
    const v = reason.reason ?? reason.message ?? reason.type ?? reason.kind ?? reason.code ?? reason.text
    if (typeof v === 'string' || typeof v === 'number') return String(v)
    try { return JSON.stringify(reason) } catch { return 'desconocido' }
  }
  return String(reason)
}

const isUrl = (text) => /^https?:\/\/(www\.)?(youtube\.com|youtu\.be)\/[^\s]+$/i.test(text)

let x264Ok = null
async function ensureX264() {
  if (x264Ok === null) {
    try {
      const { stdout } = await execFileAsync(
        process.env.FFMPEG_PATH || 'ffmpeg',
        ['-hide_banner', '-encoders'],
        { maxBuffer: 10 * 1024 * 1024 }
      )
      x264Ok = stdout.includes('libx264')
    } catch {
      x264Ok = false
    }
  }
  if (!x264Ok) {
    throw new Error('FFmpeg no está instalado o no tiene libx264. Instala un ffmpeg completo o define FFMPEG_PATH.')
  }
}

async function downloadToFile(url, path) {
  const res = await fetch(url)
  if (!res.ok) throw new Error(`No pude descargar el vídeo (HTTP ${res.status})`)
  await pipeline(res.body, fs.createWriteStream(path))
}

function normalizeVideo(video) {
  return {
    ...video,
    url: video.url || `https://www.youtube.com/watch?v=${video.id}`,
    thumbnail: typeof video.thumbnail === 'string' ? video.thumbnail : video.thumbnail?.url || video.thumbnails?.[0]?.url || video.image || null,
    timestamp: video.duration || '',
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
    try { thumb = fs.readFileSync('./src/logo.jpg') } catch { thumb = null }
  }
  return {
    key: { fromMe: false, participant: '0@s.whatsapp.net' },
    message: {
      contactMessage: {
        displayName: m.pushName || 'Usuario',
        vcard: `BEGIN:VCARD\nVERSION:3.0\nN:;${m.pushName || 'Usuario'};;;\nFN:${m.pushName || 'Usuario'}\nitem1.TEL;waid=${(m.sender || '').replace(/[^0-9]/g, '')}:${m.sender || ''}\nitem1.X-ABLabel:Cel\nEND:VCARD`,
        jpegThumbnail: thumb || null
      }
    }
  }
}

async function downloadWithApi(link, isAudio) {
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
            data: { title: result.title, thumbnail: result.thumbnail, duration: result.duration, download: downloadUrl },
            downloadUrl
          }
        }
      }
    }
  } catch {}

  const endpoint = isAudio ? `${api.url2}/download/ytmp3` : `${api.url2}/download/ytmp4`
  const downloadApiUrl = isAudio ? `${endpoint}?url=${encodeURIComponent(link)}` : `${endpoint}?url=${encodeURIComponent(link)}&format=360p`
  const res = await fetch(downloadApiUrl)
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  const json = await res.json()
  if (!json.status || !json.data?.download) throw new Error('API failed')
  return { data: json.data, downloadUrl: json.data.download }
}

const queue = []
let current = null
let running = false

const titled = (prefix, job) => `${prefix}${job.title ? `:\n*${job.title}*` : ''}`

const queuedText = (job, pos) =>
  `🕒 En cola (posición ${pos})${job.title ? `\n*${job.title}*` : ''}` +
  (current?.title ? `\n\nAhora suena: *${current.title}*` : '')

function editStatus(job, text, guard) {
  job.chain = (job.chain || Promise.resolve()).then(async () => {
    if (guard && !guard()) return
    if (job.lastText === text) return
    try {
      await job.conn.sendMessage(job.chat, { text, edit: job.statusKey })
      job.lastText = text
    } catch (e) {
      console.error('No pude editar el mensaje de estado:', e.message)
    }
  })
  return job.chain
}

async function react(job, emoji) {
  try { await job.conn.sendMessage(job.chat, { react: { text: emoji, key: job.key } }) } catch {}
}

async function refreshPositions() {
  for (let i = 0; i < queue.length; i++) {
    const job = queue[i]
    await editStatus(job, queuedText(job, i + 1), () => !job.started)
    await sleep(500)
  }
}

async function processQueue() {
  if (running) return
  running = true
  try {
    while (queue.length) {
      current = queue.shift()
      current.started = true
      refreshPositions().catch(() => {})
      try { await runJob(current) } catch (e) { console.error('Trabajo de cola:', e) }
      current = null
    }
  } finally {
    running = false
    current = null
  }
}

async function runJob(job) {
  const { conn, chat, isAudio, isVideo, link } = job
  const callManager = getCalls(conn)

  let call = null
  let videoFile = null
  let audioFile = null
  let timer = null
  let selfHangup = false
  let endCause = null
  let everJoined = false
  let emptyTimer = null
  let noAnswerTimer = null
  const members = new Set()
  const botUsers = new Set([jidUser(conn.user?.id), jidUser(conn.user?.lid)].filter(Boolean))
  let endedState = null
  let resolveEnded = null
  const ended = new Promise((resolve) => { resolveEnded = resolve })

  const endCall = () => {
    selfHangup = true
    try { call?.hangup() } catch {}
    setTimeout(() => resolveEnded(null), 10_000)
  }

  const endWith = (cause) => {
    endCause = endCause || cause
    endCall()
  }

  try {
    await editStatus(job, `⏳ Preparando...${job.title ? `\n*${job.title}*` : ''}`)

    if (isVideo) await ensureX264()

    let downloadUrl = null
    if (!job.localFile) {
      const result = await downloadWithApi(link, isAudio)
      downloadUrl = result.downloadUrl
      job.title = result.data.title || job.title
    }

    if (isVideo) {
      if (job.localFile) {
        videoFile = job.localFile
      } else {
        videoFile = `./tmp-callv-${Date.now()}.mp4`
        await downloadToFile(downloadUrl, videoFile)
      }
    }

    await editStatus(job, titled('📞 Llamando a todo el grupo para reproducir', job))

    call = await callManager.placeGroupCall(
      chat,
      isVideo ? { video: true, fps: VIDEO_FPS } : { video: false }
    )

    call.on('participantJoin', (participant) => {
      const jid = String(participant?.jid ?? participant ?? '')
      console.log('+', jid)
      if (!jid || botUsers.has(jidUser(jid))) return
      members.add(jid)
      everJoined = true
      clearTimeout(emptyTimer)
      clearTimeout(noAnswerTimer)
    })

    call.on('participantLeave', (participant) => {
      const jid = String(participant?.jid ?? participant ?? '')
      console.log('-', jid)
      if (!jid || botUsers.has(jidUser(jid))) return
      members.delete(jid)
      if (everJoined && members.size === 0) {
        clearTimeout(emptyTimer)
        emptyTimer = setTimeout(() => {
          if (members.size === 0) endWith('empty')
        }, EMPTY_GRACE_MS)
      }
    })

    call.on('stateChange', (from, to) => {
      console.log('Llamada:', from.status, '->', to.status)
      if (to.status === CallStatus.Ended) {
        console.log('endReason:', to.endReason)
        endedState = to
        resolveEnded(to)
      }
    })

    await entersState(call, CallStatus.Active, 60_000)
    await react(job, '✅')
    await editStatus(job, titled(`${isVideo ? '🎬' : '🎶'} Reproduciendo en la llamada`, job))

    timer = setTimeout(() => endWith('timeout'), MAX_CALL_MS)

    if (NO_ANSWER_MS > 0 && !everJoined) {
      noAnswerTimer = setTimeout(() => {
        if (!everJoined) endWith('noanswer')
      }, NO_ANSWER_MS)
    }

    if (isAudio) {
      if (job.localFile) {
        audioFile = job.localFile
      } else {
        audioFile = `./tmp-call-${Date.now()}.mp3`
        const res = await fetch(downloadUrl)
        const buf = await res.buffer()
        fs.writeFileSync(audioFile, buf)
      }

      const player = createAudioPlayer()
      call.subscribe(player)
      player.play(createAudioResource(audioFile))

      player.on('stateChange', (from, to) => {
        if (to.status === 'idle') endCall()
      })
    } else {
      const file = videoFile

      const video = createVideoPlayer()
      const audio = createAudioPlayer()
      call.subscribe(video)
      call.subscribe(audio)

      if (!call.videoEnabled) {
        try { await call.startVideo({ fps: VIDEO_FPS }) } catch (e) { console.error('startVideo:', e.message) }
      }

      let videoDone = false
      let audioDone = false
      const maybeHangup = () => { if (videoDone && audioDone) endCall() }

      video.on('stateChange', (from, to) => {
        if (to.status === 'idle') { videoDone = true; maybeHangup() }
      })
      audio.on('stateChange', (from, to) => {
        if (to.status === 'idle') { audioDone = true; maybeHangup() }
      })
      video.on('error', (e) => console.error('video player:', e.message))
      audio.on('error', (e) => console.error('audio player:', e.message))

      const videoRes = createVideoResource(file, { width: 640, height: 360, fps: VIDEO_FPS })
      const audioRes = createAudioResource(file)
      video.play(videoRes)
      audio.play(audioRes)
    }

    await Promise.race([ended, sleep(MAX_CALL_MS + 120_000)])
    if (!endedState && !selfHangup) endCall()

    if (endCause === 'timeout') {
      await editStatus(job, titled(`⏱️ Se alcanzó el límite de ${MAX_CALL_MS / 60_000} min`, job))
    } else if (endCause === 'empty') {
      await editStatus(job, titled('👋 Todos salieron de la llamada', job))
    } else if (endCause === 'noanswer') {
      await editStatus(job, titled('📵 Nadie se unió a la llamada', job))
    } else if (selfHangup) {
      await editStatus(job, titled('✅ Terminó', job))
    } else {
      await editStatus(job, titled(`⚠️ Llamada terminada (${formatEndReason(endedState?.endReason)})`, job))
    }
  } catch (e) {
    console.error(e)
    try { call?.hangup() } catch {}
    await react(job, '❌')
    const why = endedState ? formatEndReason(endedState.endReason) : friendlyError(e.message)
    await editStatus(job, `❌ No pude hacer la llamada: ${why}${job.title ? `\n*${job.title}*` : ''}`)
  } finally {
    clearTimeout(timer)
    clearTimeout(emptyTimer)
    clearTimeout(noAnswerTimer)
    for (const f of [videoFile, audioFile, job.localFile]) {
      if (f) { try { fs.unlinkSync(f) } catch {} }
    }
  }
}

const handler = async (m, { conn, command, text }) => {
  const fkontak = await buildContact(m, conn)

  if (!m.isGroup) {
    return conn.sendMessage(m.chat, { text: 'Este comando solo funciona en grupos.' }, { quoted: fkontak })
  }

  const isAudio = command === 'callg'
  const isVideo = command === 'callg2'

  const q = m.quoted
  const qMsg = q?.msg || q
  const qMime = qMsg?.mimetype || q?.mimetype || ''
  const quotedAudio = !!q && (/^audio\//i.test(qMime) || q.mtype === 'audioMessage')
  const quotedVideo = !!q && (/^video\//i.test(qMime) || q.mtype === 'videoMessage')
  const useQuoted = isAudio ? (quotedAudio || quotedVideo) : quotedVideo

  if (!text && !useQuoted) {
    return conn.sendMessage(m.chat, {
      text: isAudio
        ? 'Ingresa el nombre o link de YouTube, o responde a un audio.'
        : 'Ingresa el nombre o link de YouTube, o responde a un vídeo.'
    }, { quoted: fkontak })
  }

  if (queue.length >= MAX_QUEUE) {
    return conn.sendMessage(m.chat, { text: `La cola está llena (${MAX_QUEUE} pendientes).\n> Intenta de nuevo en unos minutos.` }, { quoted: fkontak })
  }

  let localFile = null
  let queued = false

  try {
    await conn.sendMessage(m.chat, { react: { text: '⏳', key: m.key } })

    let link = text
    let title = 'Enlace de YouTube'

    if (useQuoted) {
      if (typeof q.download !== 'function') throw new Error('No puedo descargar el archivo respondido')
      const buf = await q.download()
      if (!buf?.length) throw new Error('No pude descargar el archivo respondido')
      if (buf.length > MAX_MEDIA_MB * 1024 * 1024) throw new Error(`El archivo pesa más de ${MAX_MEDIA_MB} MB`)

      const ext = (qMime.split('/')[1] || 'bin').split(';')[0].replace(/[^a-z0-9]/gi, '') || 'bin'
      localFile = `./tmp-wa-${Date.now()}-${Math.random().toString(36).slice(2, 6)}.${ext}`
      fs.writeFileSync(localFile, buf)

      title = qMsg?.fileName || q.fileName || ''
      link = null
    } else if (!isUrl(text)) {
      const videos = await searchVideos(text)
      if (!videos.length) return conn.sendMessage(m.chat, { text: 'No se encontró coincidencia, intenta otro nombre.' }, { quoted: fkontak })
      link = videos[0].url
      title = videos[0].title
    }

    const job = {
      conn,
      chat: m.chat,
      key: m.key,
      link,
      title,
      localFile,
      isAudio,
      isVideo,
      started: false,
      statusKey: null,
      lastText: null,
      chain: null
    }

    const busy = running || queue.length > 0
    const firstText = busy
      ? queuedText(job, queue.length + 1)
      : `⏳ Preparando...${job.title ? `\n*${job.title}*` : ''}`
    const sent = await conn.sendMessage(m.chat, { text: firstText }, { quoted: fkontak })
    job.statusKey = sent?.key || null
    job.lastText = firstText

    queue.push(job)
    queued = true
    processQueue().catch((e) => console.error('processQueue:', e))
  } catch (e) {
    console.error(e)
    if (localFile && !queued) { try { fs.unlinkSync(localFile) } catch {} }
    await conn.sendMessage(m.chat, { react: { text: '❌', key: m.key } })
    return conn.sendMessage(m.chat, { text: 'No pude procesar la solicitud: ' + e.message }, { quoted: fkontak })
  }
}

handler.command = ['callg', 'callg2']
handler.tags = ['descargas']
handler.help = ['callg', 'callg2']
handler.group = true

export default handler

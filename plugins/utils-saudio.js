
import { prepareWAMessageMedia, proto, downloadContentFromMessage } from '@whiskeysockets/baileys'
import { randomBytes } from 'node:crypto'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import fs from 'node:fs/promises'
import path from 'node:path'
import os from 'node:os'
import moment from 'moment-timezone'
import { getBotConfig } from '../lib/botconfig.js'

const execFileAsync = promisify(execFile)
const MAX_DURATION = 25
const SESSION_SECONDS = 60

if (!globalThis.__audioStickerSessions) {
  globalThis.__audioStickerSessions = new Map()
}
const sessions = globalThis.__audioStickerSessions

function buildWatermark(conn, m) {
  const hora = moment.tz('America/Havana').locale('es').format('hh:mm A')
  const fecha = moment.tz('America/Havana').locale('es').format('dddd, DD [de] MMMM [de] YYYY')
  let botName = ''
  try {
    botName = getBotConfig ? getBotConfig(conn, 'packname') : ''
  } catch {}
  if (!botName) botName = global.botName || ''
  const author = global.author || ''
  const dev = global.dev || ''
  return `Bot: ${botName}\nUsuario: ${m.pushName || 'Usuario'}\nHora: ${hora}\nFecha: ${fecha}\nDueño: ${author}\n${dev}`.trim()
}

function patchProtoInstance(p) {
  const M = p?.Message
  if (!M || M.__audioStickerPatchedV3) return
  if (M.StickerMessage) {
    const prevStickerEncode = M.StickerMessage.encode
    M.StickerMessage.encode = function (message, writer) {
      const audio = message?.audioMessage
      if (audio && Object.prototype.hasOwnProperty.call(message, 'audioMessage')) {
        delete message.audioMessage
      }
      const w = prevStickerEncode.call(this, message, writer)
      if (audio && M.AudioMessage) {
        message.audioMessage = audio
        M.AudioMessage.encode(audio, w.uint32(210).fork()).ldelim()
      }
      return w
    }
    if (typeof M.StickerMessage.fromObject === 'function') {
      const prevStickerFromObj = M.StickerMessage.fromObject
      M.StickerMessage.fromObject = function (object) {
        const msg = prevStickerFromObj.call(this, object)
        if (object?.audioMessage) {
          msg.audioMessage = M.AudioMessage?.fromObject
            ? M.AudioMessage.fromObject(object.audioMessage)
            : object.audioMessage
        }
        return msg
      }
    }
  }
  const prevMsgEncode = M.encode
  M.encode = function (message, writer) {
    const asm = message?.audioStickerMessage
    if (asm) {
      if (Object.prototype.hasOwnProperty.call(message, 'stickerMessage')) {
        delete message.stickerMessage
      }
      if (Object.prototype.hasOwnProperty.call(message, 'audioStickerMessage')) {
        delete message.audioStickerMessage
      }
    }
    const w = prevMsgEncode.call(this, message, writer)
    if (asm && M.FutureProofMessage) {
      message.audioStickerMessage = asm
      M.FutureProofMessage.encode(asm, w.uint32(1074).fork()).ldelim()
    }
    return w
  }
  if (typeof M.fromObject === 'function') {
    const prevMsgFromObj = M.fromObject
    M.fromObject = function (object) {
      const msg = prevMsgFromObj.call(this, object)
      if (object?.audioStickerMessage) {
        const inner = object.audioStickerMessage.message || object.audioStickerMessage
        if (inner?.stickerMessage && object.audioStickerMessage.message?.stickerMessage?.audioMessage) {
          inner.stickerMessage.audioMessage = object.audioStickerMessage.message.stickerMessage.audioMessage
        }
        msg.audioStickerMessage = { message: inner }
        delete msg.stickerMessage
        if (inner) {
          Object.setPrototypeOf(msg, inner)
        }
      }
      return msg
    }
  }
  M.__audioStickerPatchedV3 = true
}

async function ensurePatched() {
  patchProtoInstance(proto)
  try {
    const mod = await import('@whiskeysockets/baileys')
    if (mod?.proto) patchProtoInstance(mod.proto)
    if (mod?.default?.proto) patchProtoInstance(mod.default.proto)
  } catch {}
}

function getSessionKey(chat, sender) {
  return `${chat}:${sender}`
}

function clearSessionTimer(session) {
  if (session?.timer) {
    clearTimeout(session.timer)
    session.timer = null
  }
}

function clearUserSession(key) {
  const existing = sessions.get(key)
  if (existing) clearSessionTimer(existing)
  sessions.delete(key)
}

async function react(conn, m, emoji) {
  try {
    await conn.sendMessage(m.chat, { react: { text: emoji, key: m.key } })
  } catch {}
}

function detectKind(q) {
  if (!q) return { kind: null, mime: '', seconds: 0, target: q }
  const msg = q.msg || q
  const rawMessage = q.message || q.msg?.message || {}
  const mime = String(
    msg.mimetype ||
    msg.mime ||
    rawMessage.audioMessage?.mimetype ||
    rawMessage.imageMessage?.mimetype ||
    rawMessage.videoMessage?.mimetype ||
    rawMessage.stickerMessage?.mimetype ||
    q.mediaType ||
    ''
  ).toLowerCase()
  const mtype = String(q.mtype || msg.type || msg.messageType || '').toLowerCase()
  const seconds = Number(
    msg.seconds ||
    q.seconds ||
    rawMessage.audioMessage?.seconds ||
    rawMessage.videoMessage?.seconds ||
    0
  )

  if (/video/.test(mime) || mtype === 'videomessage' || rawMessage.videoMessage) {
    return { kind: 'video', mime: mime || 'video/mp4', seconds, target: q }
  }
  if (/webp/.test(mime) || mtype === 'stickermessage' || rawMessage.stickerMessage) {
    return { kind: 'webp', mime: 'image/webp', seconds, target: q }
  }
  if (/image/.test(mime) || mtype === 'imagemessage' || rawMessage.imageMessage) {
    return { kind: 'image', mime: mime || 'image/jpeg', seconds: 0, target: q }
  }
  if (
    /audio|ogg|opus|mpeg|mp3|wav|m4a|aac/.test(mime) ||
    mtype === 'audiomessage' ||
    mtype === 'pttmessage' ||
    msg.ptt === true ||
    Boolean(rawMessage.audioMessage) ||
    Boolean(rawMessage.pttMessage)
  ) {
    return { kind: 'audio', mime: mime || 'audio/ogg; codecs=opus', seconds, target: q }
  }
  return { kind: null, mime, seconds, target: q }
}

function getMediaInfo(m) {
  const q = m.quoted ? m.quoted : m
  const info = detectKind(q)
  return { ...info, quoted: !!m.quoted }
}

function getQuotedMediaInfo(m) {
  if (!m.quoted) return { kind: null, mime: '', seconds: 0, target: null, quoted: true }
  const info = detectKind(m.quoted)
  return { ...info, quoted: true }
}

async function downloadTarget(target) {
  if (!target) return null
  try {
    if (typeof target.download === 'function') {
      const buf = await target.download()
      if (buf?.length) return Buffer.from(buf)
    }
  } catch (e) {
    console.error('[saudio] target.download() falló:', e?.message || e)
  }
  try {
    const candidates = [
      target.message,
      target.msg,
      target.msg?.message,
      target.quoted?.message,
      target
    ].filter(Boolean)
    let innerType = null
    let innerNode = null
    for (const raw of candidates) {
      if (!raw || typeof raw !== 'object') continue
      for (const key of ['audioMessage', 'imageMessage', 'videoMessage', 'stickerMessage', 'documentMessage']) {
        if (raw[key]) {
          innerType = key
          innerNode = raw[key]
          break
        }
      }
      if (innerType) break
    }
    if (!innerType || !innerNode) return null
    const mediaType = innerType.replace('Message', '')
    const stream = await downloadContentFromMessage(innerNode, mediaType)
    const chunks = []
    for await (const chunk of stream) chunks.push(chunk)
    const buf = Buffer.concat(chunks)
    if (buf.length) return buf
  } catch (e) {
    console.error('[saudio] downloadContentFromMessage falló:', e?.message || e)
  }
  return null
}

function buildExifPayload(packname, author) {
  const json = {
    'sticker-pack-id': 'audiosticker',
    'sticker-pack-name': String(packname ?? ''),
    'sticker-pack-publisher': String(author ?? ''),
    emojis: ['🔊']
  }
  const exifAttr = Buffer.from([
    0x49, 0x49, 0x2a, 0x00, 0x08, 0x00, 0x00, 0x00,
    0x01, 0x00, 0x41, 0x57, 0x07, 0x00, 0x00, 0x00,
    0x00, 0x00, 0x16, 0x00, 0x00, 0x00
  ])
  const jsonBuff = Buffer.from(JSON.stringify(json), 'utf-8')
  const exif = Buffer.concat([exifAttr, jsonBuff])
  exif.writeUIntLE(jsonBuff.length, 14, 4)
  return exif
}

function injectExifRiffFallback(webpBuffer, exifData) {
  if (
    !Buffer.isBuffer(webpBuffer) ||
    webpBuffer.length < 16 ||
    webpBuffer.toString('ascii', 0, 4) !== 'RIFF' ||
    webpBuffer.toString('ascii', 8, 12) !== 'WEBP'
  ) {
    return webpBuffer
  }
  const chunks = []
  let offset = 12
  let hasVp8x = false
  let isAnim = false
  while (offset + 8 <= webpBuffer.length) {
    const id = webpBuffer.toString('ascii', offset, offset + 4)
    const size = webpBuffer.readUInt32LE(offset + 4)
    const padded = size + (size % 2)
    const end = Math.min(webpBuffer.length, offset + 8 + padded)
    const rawChunk = Buffer.from(webpBuffer.subarray(offset, end))
    if (id === 'VP8X') hasVp8x = true
    if (id === 'ANIM' || id === 'ANMF') isAnim = true
    if (id !== 'EXIF') chunks.push({ id, rawChunk })
    offset = end
  }
  if (!hasVp8x) {
    const vp8x = Buffer.alloc(18)
    vp8x.write('VP8X', 0, 4, 'ascii')
    vp8x.writeUInt32LE(10, 4)
    vp8x[8] = 0x18
    vp8x.writeUInt32LE(511, 12, 3)
    vp8x.writeUInt32LE(511, 15, 3)
    chunks.unshift({ id: 'VP8X', rawChunk: vp8x })
  } else {
    const vp8xEntry = chunks.find(c => c.id === 'VP8X')
    if (vp8xEntry && vp8xEntry.rawChunk.length >= 18) {
      vp8xEntry.rawChunk[8] |= 0x08
      if (isAnim) vp8xEntry.rawChunk[8] |= 0x02
    }
  }
  const padByte = exifData.length % 2 === 1 ? Buffer.from([0x00]) : Buffer.alloc(0)
  const exifHeader = Buffer.alloc(8)
  exifHeader.write('EXIF', 0, 4, 'ascii')
  exifHeader.writeUInt32LE(exifData.length, 4)
  chunks.push({ id: 'EXIF', rawChunk: Buffer.concat([exifHeader, exifData, padByte]) })
  const body = Buffer.concat(chunks.map(c => c.rawChunk))
  const header = Buffer.alloc(12)
  header.write('RIFF', 0, 4, 'ascii')
  header.writeUInt32LE(body.length + 4, 4)
  header.write('WEBP', 8, 4, 'ascii')
  return Buffer.concat([header, body])
}

async function addStickerExif(webpBuffer, packname, author) {
  const exifData = buildExifPayload(packname, author)
  try {
    const webpMod = await import('node-webpmux')
    const WebpImage = webpMod.default?.Image || webpMod.Image || webpMod.default
    if (WebpImage) {
      const img = new WebpImage()
      await img.load(webpBuffer)
      img.exif = exifData
      return await img.save(null)
    }
  } catch {}
  return injectExifRiffFallback(webpBuffer, exifData)
}

function isWebpAnimated(buf) {
  if (!Buffer.isBuffer(buf) || buf.length < 22) return false
  if (buf.toString('ascii', 12, 16) === 'VP8X' && (buf[20] & 0x02) !== 0) return true
  return buf.includes(Buffer.from('ANIM'))
}

async function videoBufferToAnimatedWebp(buffer) {
  const tmpId = randomBytes(6).toString('hex')
  const inPath = path.join(os.tmpdir(), `as_vid_${tmpId}.mp4`)
  const outPath = path.join(os.tmpdir(), `as_out_${tmpId}.webp`)
  const encodeAttempt = async (fps, qv) => {
    await execFileAsync('ffmpeg', [
      '-y',
      '-i', inPath,
      '-t', String(MAX_DURATION),
      '-vf', `fps=${fps},scale=512:512:force_original_aspect_ratio=decrease,format=rgba,pad=512:512:(ow-iw)/2:(oh-ih)/2:color=#00000000,setsar=1`,
      '-c:v', 'libwebp',
      '-lossless', '0',
      '-compression_level', '6',
      '-q:v', String(qv),
      '-loop', '0',
      '-preset', 'picture',
      '-an',
      '-vsync', '0',
      outPath
    ])
    return await fs.readFile(outPath)
  }
  try {
    await fs.writeFile(inPath, buffer)
    let webp = null
    for (const [fps, qv] of [[10, 50], [8, 36], [6, 24], [5, 16]]) {
      webp = await encodeAttempt(fps, qv)
      if (webp.length <= 880 * 1024) break
    }
    return webp
  } finally {
    await fs.unlink(inPath).catch(() => {})
    await fs.unlink(outPath).catch(() => {})
  }
}

async function imageBufferToWebp(buffer) {
  try {
    const sharp = (await import('sharp')).default
    return await sharp(buffer, { animated: true })
      .rotate()
      .resize(512, 512, {
        fit: 'contain',
        background: { r: 0, g: 0, b: 0, alpha: 0 }
      })
      .webp({ quality: 82 })
      .toBuffer()
  } catch {
    const tmpId = randomBytes(6).toString('hex')
    const inPath = path.join(os.tmpdir(), `as_img_${tmpId}.jpg`)
    const outPath = path.join(os.tmpdir(), `as_img_out_${tmpId}.webp`)
    try {
      await fs.writeFile(inPath, buffer)
      await execFileAsync('ffmpeg', [
        '-y',
        '-i', inPath,
        '-vf', 'scale=512:512:force_original_aspect_ratio=decrease,format=rgba,pad=512:512:(ow-iw)/2:(oh-ih)/2:color=#00000000,setsar=1',
        '-c:v', 'libwebp',
        '-lossless', '0',
        '-q:v', '80',
        '-an',
        outPath
      ])
      return await fs.readFile(outPath)
    } finally {
      await fs.unlink(inPath).catch(() => {})
      await fs.unlink(outPath).catch(() => {})
    }
  }
}

async function buildStickerWithExif(buffer, kind, packname, author) {
  let rawWebp = buffer
  if (kind === 'video') rawWebp = await videoBufferToAnimatedWebp(buffer)
  else if (kind === 'image') rawWebp = await imageBufferToWebp(buffer)
  return await addStickerExif(rawWebp, packname, author)
}

function parseFfmpegDuration(stderrText) {
  const matches = [...String(stderrText || '').matchAll(/time=(\d+):(\d+):(\d+(?:.\d+)?)/g)]
  if (!matches.length) return 0
  const last = matches[matches.length - 1]
  const sec = Number(last[1]) * 3600 + Number(last[2]) * 60 + Number(last[3])
  return Number.isFinite(sec) ? sec : 0
}

function generateWaveform(seedBuf, length = 64) {
  const wf = Buffer.alloc(length)
  for (let i = 0; i < length; i++) {
    const b = seedBuf && seedBuf.length ? seedBuf[(i * 19 + 7) % seedBuf.length] : i * 11
    wf[i] = 18 + (b % 76)
  }
  return wf
}

async function convertToOggOpus(buffer, ext = 'mp3') {
  const tmpId = randomBytes(6).toString('hex')
  const inPath = path.join(os.tmpdir(), `ptt_in_${tmpId}.${ext}`)
  const outPath = path.join(os.tmpdir(), `ptt_out_${tmpId}.ogg`)
  try {
    await fs.writeFile(inPath, buffer)
    const { stderr } = await execFileAsync('ffmpeg', [
      '-y',
      '-i', inPath,
      '-vn',
      '-map', '0:a:0',
      '-t', String(MAX_DURATION),
      '-af', 'aresample=48000:async=1:first_pts=0',
      '-c:a', 'libopus',
      '-b:a', '48k',
      '-vbr', 'on',
      '-compression_level', '10',
      '-ac', '1',
      '-ar', '48000',
      '-application', 'audio',
      '-avoid_negative_ts', 'make_zero',
      '-f', 'ogg',
      outPath
    ])
    const oggBuffer = await fs.readFile(outPath)
    if (!oggBuffer || oggBuffer.length < 200) throw new Error('Audio vacío o muy corto.')
    return { oggBuffer, realSeconds: parseFfmpegDuration(stderr) }
  } finally {
    await fs.unlink(inPath).catch(() => {})
    await fs.unlink(outPath).catch(() => {})
  }
}

async function buildAudioMessageFromBuffer(conn, buffer, ext, fallbackSeconds = 0) {
  const { oggBuffer, realSeconds } = await convertToOggOpus(buffer, ext)
  const { audioMessage } = await prepareWAMessageMedia(
    { audio: oggBuffer, mimetype: 'audio/ogg; codecs=opus', ptt: true },
    { upload: conn.waUploadToServer }
  )
  const chosenSec = realSeconds > 0 ? realSeconds : fallbackSeconds > 0 ? fallbackSeconds : 5
  audioMessage.seconds = Math.max(1, Math.min(MAX_DURATION, Math.round(chosenSec)))
  audioMessage.ptt = true
  audioMessage.mimetype = 'audio/ogg; codecs=opus'
  if (!audioMessage.waveform || !audioMessage.waveform.length) audioMessage.waveform = generateWaveform(oggBuffer)
  return audioMessage
}

async function sendCombinedAudioSticker(conn, chat, stickerBuffer, isAnimated, audioMsg) {
  await ensurePatched()
  const prepared = await prepareWAMessageMedia(
    { sticker: stickerBuffer, isAnimated },
    { upload: conn.waUploadToServer }
  )
  prepared.stickerMessage.isAnimated = Boolean(isAnimated)
  prepared.stickerMessage.audioMessage = audioMsg
  const payload = {
    proto: prepared,
    audioStickerMessage: { message: prepared },
    messageContextInfo: { messageSecret: randomBytes(32) }
  }
  await conn.relayMessage(chat, payload, {})
}

function getExtFromInfo(info) {
  return info.kind === 'video'
    ? 'mp4'
    : /ogg|opus/i.test(info.mime)
    ? 'ogg'
    : /mp4|m4a|aac/i.test(info.mime)
    ? 'm4a'
    : 'mp3'
}

function scheduleSessionTimeout(conn, m, key, session, timeoutMsg) {
  clearSessionTimer(session)
  const remaining = Math.max(500, session.expiresAt - Date.now())
  session.timer = setTimeout(() => {
    if (sessions.get(key) !== session) return
    sessions.delete(key)
    conn.sendMessage(m.chat, { text: timeoutMsg }, { quoted: m }).catch(() => {})
  }, remaining)
}

function startVisualSession(conn, m, stickerBuffer, isAnimated) {
  const key = getSessionKey(m.chat, m.sender)
  clearUserSession(key)
  const session = {
    type: 'visual',
    stickerBuffer,
    isAnimated,
    expiresAt: Date.now() + SESSION_SECONDS * 1000,
    processing: false,
    timer: null
  }
  sessions.set(key, session)
  scheduleSessionTimeout(conn, m, key, session, 'Se acabó el tiempo, vuelve a mandar la foto.')
  return conn.sendMessage(m.chat, {
    text: 'Foto guardada. Ahora manda el audio.'
  }, { quoted: m })
}

function startAudioSession(conn, m, audioBuffer, audioInfo) {
  const key = getSessionKey(m.chat, m.sender)
  clearUserSession(key)
  const session = {
    type: 'audio',
    audioBuffer,
    audioInfo,
    expiresAt: Date.now() + SESSION_SECONDS * 1000,
    processing: false,
    timer: null
  }
  sessions.set(key, session)
  scheduleSessionTimeout(conn, m, key, session, 'Se acabó el tiempo, vuelve a mandar el audio.')
  return conn.sendMessage(m.chat, {
    text: 'Audio guardado. Ahora manda la foto.'
  }, { quoted: m })
}

async function consumeVisualSessionWithAudio(conn, m, session, audioInfo) {
  const key = getSessionKey(m.chat, m.sender)
  clearSessionTimer(session)
  session.processing = true
  try {
    await react(conn, m, '⏳')
    const audioBuf = await downloadTarget(audioInfo.target)
    if (!audioBuf || !audioBuf.length) throw new Error('No pude descargar el audio.')
    const audioMsg = await buildAudioMessageFromBuffer(conn, audioBuf, getExtFromInfo(audioInfo), audioInfo.seconds)
    await sendCombinedAudioSticker(conn, m.chat, session.stickerBuffer, session.isAnimated, audioMsg)
    if (sessions.get(key) === session) sessions.delete(key)
    await react(conn, m, '✔️')
    return true
  } catch (err) {
    session.processing = false
    if (Date.now() < session.expiresAt && sessions.get(key) === session) {
      scheduleSessionTimeout(conn, m, key, session, 'Se acabó el tiempo, vuelve a mandar la foto.')
    } else if (sessions.get(key) === session) {
      sessions.delete(key)
    }
    await react(conn, m, '❌')
    await m.reply(`Error: ${err?.message || String(err)}`)
    return true
  }
}

async function consumeAudioSessionWithVisual(conn, m, session, visualInfo) {
  const key = getSessionKey(m.chat, m.sender)
  clearSessionTimer(session)
  session.processing = true
  try {
    await react(conn, m, '⏳')
    const visualData = await downloadTarget(visualInfo.target)
    if (!visualData || !visualData.length) throw new Error('No pude descargar la foto.')
    const wm = buildWatermark(conn, m)
    const stickerBuffer = await buildStickerWithExif(visualData, visualInfo.kind, '', wm)
    const isAnimated = visualInfo.kind === 'video' || isWebpAnimated(stickerBuffer)
    const audioMsg = await buildAudioMessageFromBuffer(conn, session.audioBuffer, getExtFromInfo(session.audioInfo), session.audioInfo.seconds)
    await sendCombinedAudioSticker(conn, m.chat, stickerBuffer, isAnimated, audioMsg)
    if (sessions.get(key) === session) sessions.delete(key)
    await react(conn, m, '✔️')
    return true
  } catch (err) {
    session.processing = false
    if (Date.now() < session.expiresAt && sessions.get(key) === session) {
      scheduleSessionTimeout(conn, m, key, session, 'Se acabó el tiempo, vuelve a mandar el audio.')
    } else if (sessions.get(key) === session) {
      sessions.delete(key)
    }
    await react(conn, m, '❌')
    await m.reply(`Error: ${err?.message || String(err)}`)
    return true
  }
}

async function tryCompleteActiveSession(conn, m, activeSession) {
  if (!activeSession || activeSession.processing) return false
  const key = getSessionKey(m.chat, m.sender)
  if (Date.now() > activeSession.expiresAt) {
    clearUserSession(key)
    return false
  }

  const ownInfo = getMediaInfo(m)
  const quotedInfo = getQuotedMediaInfo(m)
  const hasOwnVisual = ownInfo.kind === 'video' || ownInfo.kind === 'image' || ownInfo.kind === 'webp'
  const hasQuotedVisual = quotedInfo.kind === 'video' || quotedInfo.kind === 'image' || quotedInfo.kind === 'webp'
  const hasOwnAudio = ownInfo.kind === 'audio' && !m.quoted
  const hasQuotedAudio = quotedInfo.kind === 'audio'

  if (activeSession.type === 'visual' && (hasOwnAudio || hasQuotedAudio) && !hasOwnVisual && !hasQuotedVisual) {
    const audioInfo = hasOwnAudio ? ownInfo : quotedInfo
    return await consumeVisualSessionWithAudio(conn, m, activeSession, audioInfo)
  }

  if (activeSession.type === 'audio' && (hasOwnVisual || hasQuotedVisual) && !hasOwnAudio && !hasQuotedAudio) {
    const visualInfo = hasOwnVisual ? ownInfo : quotedInfo
    if (visualInfo.kind === 'video' && visualInfo.seconds > MAX_DURATION) {
      await m.reply(`El video debe durar máximo *${MAX_DURATION}s*.`)
      return true
    }
    return await consumeAudioSessionWithVisual(conn, m, activeSession, visualInfo)
  }

  return false
}

let handler = async (m, { conn, text }) => {
  const chat = m.chat
  const key = getSessionKey(chat, m.sender)
  const activeSession = sessions.get(key)
  const rawText = String(text || '').trim()

  if (/^(cancelar|cancel|stop)$/i.test(rawText)) {
    if (!activeSession) return m.reply('No hay sesión activa.')
    clearUserSession(key)
    return m.reply('Sesión cancelada.')
  }

  if (activeSession && !activeSession.processing) {
    const completed = await tryCompleteActiveSession(conn, m, activeSession)
    if (completed) return
  }

  const ownInfo = getMediaInfo(m)
  const quotedInfo = getQuotedMediaInfo(m)
  const hasOwnVisual = ownInfo.kind === 'video' || ownInfo.kind === 'image' || ownInfo.kind === 'webp'
  const hasQuotedVisual = quotedInfo.kind === 'video' || quotedInfo.kind === 'image' || quotedInfo.kind === 'webp'
  const hasOwnAudio = ownInfo.kind === 'audio' && !m.quoted
  const hasQuotedAudio = quotedInfo.kind === 'audio'
  const hasVisual = hasOwnVisual || hasQuotedVisual
  const hasAudio = hasOwnAudio || hasQuotedAudio

  if (!hasVisual && !hasAudio) {
    if (activeSession) {
      const falta = activeSession.type === 'audio' ? 'la foto' : 'el audio'
      return m.reply(`Sesión activa. Falta ${falta}.`)
    }
    return m.reply(`Manda foto + audio, o video solo. Máximo *${MAX_DURATION}s*.`)
  }

  if (hasOwnVisual && hasQuotedAudio) {
    try {
      await ensurePatched()
      await react(conn, m, '⏳')
      const visualData = await downloadTarget(ownInfo.target)
      if (!visualData || !visualData.length) throw new Error('No pude descargar la foto.')
      const wm = buildWatermark(conn, m)
      const stickerBuffer = await buildStickerWithExif(visualData, ownInfo.kind, '', wm)
      const isAnimated = ownInfo.kind === 'video' || isWebpAnimated(stickerBuffer)
      const audioBuf = await downloadTarget(quotedInfo.target)
      if (!audioBuf || !audioBuf.length) throw new Error('No pude descargar el audio.')
      const audioMsg = await buildAudioMessageFromBuffer(conn, audioBuf, getExtFromInfo(quotedInfo), quotedInfo.seconds)
      await sendCombinedAudioSticker(conn, chat, stickerBuffer, isAnimated, audioMsg)
      clearUserSession(key)
      await react(conn, m, '✔️')
      return
    } catch (e) {
      await react(conn, m, '❌')
      return m.reply(`Error: ${e?.message || String(e)}`)
    }
  }

  if (hasAudio && !hasVisual) {
    try {
      const audioInfo = hasOwnAudio ? ownInfo : quotedInfo
      const audioBuf = await downloadTarget(audioInfo.target)
      if (!audioBuf || !audioBuf.length) throw new Error('No pude descargar el audio.')
      if (audioInfo.seconds > MAX_DURATION) {
        return m.reply(`El audio debe durar máximo *${MAX_DURATION}s*.`)
      }
      await react(conn, m, '🎵')
      return await startAudioSession(conn, m, audioBuf, audioInfo)
    } catch (e) {
      await react(conn, m, '❌')
      return m.reply(`Error: ${e?.message || String(e)}`)
    }
  }

  try {
    await ensurePatched()
    const visualInfo = hasOwnVisual ? ownInfo : quotedInfo
    const isVideo = visualInfo.kind === 'video'
    const videoSeconds = visualInfo.seconds || 0
    if (isVideo && videoSeconds > MAX_DURATION) {
      return m.reply(`El video debe durar máximo *${MAX_DURATION}s*.`)
    }
    await react(conn, m, '🖼️')
    const visualData = await downloadTarget(visualInfo.target)
    if (!visualData || !visualData.length) throw new Error('No pude descargar la foto/video.')
    const wm = buildWatermark(conn, m)
    const stickerBuffer = await buildStickerWithExif(visualData, visualInfo.kind, '', wm)
    const isAnimated = isVideo || isWebpAnimated(stickerBuffer)
    if (isVideo) {
      try {
        await react(conn, m, '⏳')
        const audioMsg = await buildAudioMessageFromBuffer(conn, visualData, 'mp4', videoSeconds)
        await sendCombinedAudioSticker(conn, chat, stickerBuffer, true, audioMsg)
        clearUserSession(key)
        await react(conn, m, '✔️')
        return
      } catch {
        return await startVisualSession(conn, m, stickerBuffer, true)
      }
    }
    return await startVisualSession(conn, m, stickerBuffer, isAnimated)
  } catch (e) {
    await react(conn, m, '❌')
    return m.reply(`Error: ${e?.message || String(e)}`)
  }
}

handler.before = async (m, { conn }) => {
  try {
    if (!m || m.key?.fromMe) return false
    const key = getSessionKey(m.chat, m.sender)
    const session = sessions.get(key)
    if (!session || session.processing) return false

    if (Date.now() > session.expiresAt) {
      clearUserSession(key)
      return false
    }

    const bodyText = String(m.text || m.msg?.caption || '').trim()
    if (/^[./!#]?(sa|saudio|audiosticker|stikeraudio|stickeraudio)\b/i.test(bodyText)) {
      return false
    }

    return await tryCompleteActiveSession(conn, m, session)
  } catch (e) {
    console.error('[saudio] before error:', e?.message || e)
    return false
  }
}

handler.help = ['saudio']
handler.tags = ['tools']
handler.command = ['sa', 'saudio']

export default handler

import fs from 'fs'
import { createCanvas, loadImage, GlobalFonts } from '@napi-rs/canvas'
import { normalizeUserJid } from '../lib/userdb.js'

const DEFAULT_AVATAR = 'https://cloud.wisp.uno/files/0600797fd9d6.jpg'

const fontCandidates = [
  './node_modules/dejavu-fonts-ttf/ttf/DejaVuSans-Bold.ttf',
  './src/fonts/font.ttf',
  '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',
  '/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf'
]

let FONT = 'sans-serif'
for (const p of fontCandidates) {
  try {
    if (fs.existsSync(p) && GlobalFonts.registerFromPath(p, 'TopFont')) {
      FONT = 'TopFont'
      break
    }
  } catch {}
}

const GOLD = '#FFD54A'
const SILVER = '#D7DEE9'
const BRONZE = '#E0955A'

const avatarCache = new Map()
let fallbackAvatar = null

const withTimeout = (promise, ms) =>
  Promise.race([promise, new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), ms))])

async function fetchBuffer(url, ms = 5000) {
  const res = await fetch(url, { signal: AbortSignal.timeout(ms) })
  if (!res.ok) throw new Error(res.status)
  return Buffer.from(await res.arrayBuffer())
}

async function getFallback() {
  if (fallbackAvatar) return fallbackAvatar
  try {
    fallbackAvatar = await fetchBuffer(DEFAULT_AVATAR)
  } catch {}
  return fallbackAvatar
}

async function getAvatar(conn, jid) {
  const cached = avatarCache.get(jid)
  if (cached && Date.now() - cached.time < 60 * 60 * 1000) return cached.buf
  try {
    const url = await withTimeout(conn.profilePictureUrl(jid, 'image'), 4000)
    const buf = await fetchBuffer(url)
    avatarCache.set(jid, { buf, time: Date.now() })
    return buf
  } catch {
    return await getFallback()
  }
}

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.arcTo(x + w, y, x + w, y + h, r)
  ctx.arcTo(x + w, y + h, x, y + h, r)
  ctx.arcTo(x, y + h, x, y, r)
  ctx.arcTo(x, y, x + w, y, r)
  ctx.closePath()
}

function fit(ctx, text, maxWidth, size) {
  let s = size
  ctx.font = `bold ${s}px ${FONT}`
  while (ctx.measureText(text).width > maxWidth && s > 11) {
    s -= 2
    ctx.font = `bold ${s}px ${FONT}`
  }
  return s
}

function compact(n) {
  if (n >= 1e12) return (n / 1e12).toFixed(2).replace(/\.?0+$/, '') + 'T'
  if (n >= 1e9) return (n / 1e9).toFixed(2).replace(/\.?0+$/, '') + 'B'
  if (n >= 1e6) return (n / 1e6).toFixed(2).replace(/\.?0+$/, '') + 'M'
  if (n >= 1e4) return (n / 1e3).toFixed(1).replace(/\.?0+$/, '') + 'K'
  return Math.round(n).toLocaleString()
}

function drawCoin(ctx, x, y, r) {
  const g = ctx.createRadialGradient(x - r / 3, y - r / 3, r / 6, x, y, r)
  g.addColorStop(0, '#FFF3B0')
  g.addColorStop(0.6, '#FFD54A')
  g.addColorStop(1, '#E08A00')
  ctx.beginPath()
  ctx.arc(x, y, r, 0, Math.PI * 2)
  ctx.fillStyle = g
  ctx.fill()
  ctx.lineWidth = Math.max(2, r / 9)
  ctx.strokeStyle = '#B86E00'
  ctx.stroke()
  ctx.beginPath()
  ctx.arc(x, y, r * 0.68, 0, Math.PI * 2)
  ctx.lineWidth = 1.5
  ctx.strokeStyle = 'rgba(184,110,0,0.6)'
  ctx.stroke()
  ctx.fillStyle = '#9A5B00'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.font = `bold ${Math.round(r * 1.1)}px ${FONT}`
  ctx.fillText('$', x, y + 1)
}

function crown(ctx, x, y, w, color) {
  const h = w * 0.7
  ctx.beginPath()
  ctx.moveTo(x - w / 2, y + h)
  ctx.lineTo(x - w / 2, y + h * 0.3)
  ctx.lineTo(x - w / 4, y + h * 0.62)
  ctx.lineTo(x, y)
  ctx.lineTo(x + w / 4, y + h * 0.62)
  ctx.lineTo(x + w / 2, y + h * 0.3)
  ctx.lineTo(x + w / 2, y + h)
  ctx.closePath()
  const g = ctx.createLinearGradient(x, y, x, y + h)
  g.addColorStop(0, '#FFF3B0')
  g.addColorStop(1, color)
  ctx.fillStyle = g
  ctx.shadowColor = color
  ctx.shadowBlur = 18
  ctx.fill()
  ctx.shadowBlur = 0
  ctx.lineWidth = 2
  ctx.strokeStyle = 'rgba(120,70,0,0.8)'
  ctx.stroke()
}

async function drawAvatar(ctx, buf, x, y, r, ring, glowColor) {
  const glow = ctx.createRadialGradient(x, y, r - 4, x, y, r + 30)
  glow.addColorStop(0, glowColor)
  glow.addColorStop(1, 'rgba(0,0,0,0)')
  ctx.beginPath()
  ctx.arc(x, y, r + 30, 0, Math.PI * 2)
  ctx.fillStyle = glow
  ctx.fill()

  ctx.save()
  ctx.beginPath()
  ctx.arc(x, y, r, 0, Math.PI * 2)
  ctx.clip()
  try {
    ctx.drawImage(await loadImage(buf), x - r, y - r, r * 2, r * 2)
  } catch {
    ctx.fillStyle = '#25D366'
    ctx.fillRect(x - r, y - r, r * 2, r * 2)
  }
  ctx.restore()

  ctx.beginPath()
  ctx.arc(x, y, r, 0, Math.PI * 2)
  ctx.lineWidth = 5
  ctx.strokeStyle = ring
  ctx.stroke()
}

function medal(ctx, x, y, n, color) {
  ctx.beginPath()
  ctx.arc(x, y, 18, 0, Math.PI * 2)
  const g = ctx.createLinearGradient(x - 18, y - 18, x + 18, y + 18)
  g.addColorStop(0, '#FFFFFF')
  g.addColorStop(1, color)
  ctx.fillStyle = g
  ctx.fill()
  ctx.lineWidth = 3
  ctx.strokeStyle = '#0b0f1a'
  ctx.stroke()
  ctx.fillStyle = '#1a1200'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.font = `bold 20px ${FONT}`
  ctx.fillText(String(n), x, y + 1)
}

async function buildBoard(rows, startIndex, page, totalPages, currency) {
  const W = 1000
  const podium = startIndex === 0 && rows.length >= 3
  const rest = podium ? rows.slice(3) : rows
  const topH = podium ? 400 : 150
  const rowH = 76
  const H = topH + rest.length * rowH + 90
  const canvas = createCanvas(W, H)
  const ctx = canvas.getContext('2d')

  const bg = ctx.createLinearGradient(0, 0, W, H)
  bg.addColorStop(0, '#0a0e1a')
  bg.addColorStop(0.5, '#0d1a17')
  bg.addColorStop(1, '#14100a')
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, W, H)

  const blob = (x, y, r, c) => {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r)
    g.addColorStop(0, c)
    g.addColorStop(1, 'rgba(0,0,0,0)')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, W, H)
  }
  blob(W / 2, 40, 520, 'rgba(255,200,60,0.22)')
  blob(60, H - 60, 380, 'rgba(37,211,102,0.16)')
  blob(W - 60, H / 2, 380, 'rgba(255,159,28,0.12)')

  ctx.save()
  ctx.globalAlpha = 0.06
  for (let i = 0; i < 22; i++) {
    drawCoin(ctx, 40 + Math.random() * (W - 80), 30 + Math.random() * (H - 60), 16 + Math.random() * 30)
  }
  ctx.restore()

  for (let i = 0; i < 50; i++) {
    ctx.beginPath()
    ctx.arc(Math.random() * W, Math.random() * H, Math.random() * 1.8 + 0.3, 0, Math.PI * 2)
    ctx.fillStyle = `rgba(255,220,120,${Math.random() * 0.45 + 0.1})`
    ctx.fill()
  }

  rr(ctx, 16, 16, W - 32, H - 32, 28)
  ctx.lineWidth = 2
  const border = ctx.createLinearGradient(0, 0, W, 0)
  border.addColorStop(0, '#25D366')
  border.addColorStop(0.5, GOLD)
  border.addColorStop(1, '#25D366')
  ctx.strokeStyle = border
  ctx.stroke()

  ctx.textAlign = 'center'
  ctx.textBaseline = 'alphabetic'
  ctx.font = `bold 16px ${FONT}`
  ctx.fillStyle = '#25D366'
  ctx.fillText('R A N K I N G   D E   L A   E C O N O M I A', W / 2, 62)

  ctx.save()
  ctx.shadowColor = 'rgba(255,190,40,0.8)'
  ctx.shadowBlur = 22
  const tg = ctx.createLinearGradient(W / 2 - 260, 0, W / 2 + 260, 0)
  tg.addColorStop(0, '#FFF3B0')
  tg.addColorStop(0.5, '#FFD54A')
  tg.addColorStop(1, '#FF9F1C')
  ctx.fillStyle = tg
  ctx.font = `bold 52px ${FONT}`
  ctx.fillText('TOP RICOS', W / 2, 120)
  ctx.restore()

  if (podium) {
    const slots = [
      { i: 1, x: 220, y: 270, r: 58, ring: SILVER, glow: 'rgba(215,222,233,0.55)', h: 90, n: 2 },
      { i: 0, x: 500, y: 235, r: 76, ring: GOLD, glow: 'rgba(255,213,74,0.75)', h: 140, n: 1 },
      { i: 2, x: 780, y: 285, r: 54, ring: BRONZE, glow: 'rgba(224,149,90,0.55)', h: 70, n: 3 }
    ]

    const baseY = 330
    for (const s of slots) {
      const bx = s.x - 100
      const by = baseY + 54 - s.h + 40
      ctx.save()
      rr(ctx, bx, by, 200, s.h, 14)
      ctx.globalAlpha = 0.25
      ctx.fillStyle = s.ring
      ctx.fill()
      ctx.globalAlpha = 1
      ctx.lineWidth = 2
      ctx.strokeStyle = s.ring
      ctx.stroke()
      ctx.restore()
    }

    for (const s of slots) {
      const u = rows[s.i]
      await drawAvatar(ctx, u.avatar, s.x, s.y - 20, s.r, s.ring, s.glow)
      medal(ctx, s.x + s.r * 0.72, s.y - 20 + s.r * 0.72, s.n, s.ring)
      if (s.n === 1) crown(ctx, s.x, s.y - 20 - s.r - 46, 54, GOLD)

      ctx.textAlign = 'center'
      ctx.textBaseline = 'alphabetic'
      ctx.fillStyle = '#FFFFFF'
      fit(ctx, u.name, 230, s.n === 1 ? 26 : 22)
      ctx.fillText(u.name, s.x, s.y - 20 + s.r + 34)

      const amount = `${compact(u.total)} ${currency}`
      ctx.fillStyle = s.ring
      fit(ctx, amount, 200, s.n === 1 ? 24 : 20)
      ctx.fillText(amount, s.x, s.y - 20 + s.r + 62)
    }
  }

  let y = topH
  for (let k = 0; k < rest.length; k++) {
    const u = rest[k]
    const pos = startIndex + (podium ? 3 : 0) + k + 1
    const x = 52
    const w = W - 104

    rr(ctx, x, y, w, 64, 18)
    ctx.fillStyle = 'rgba(255,255,255,0.05)'
    ctx.fill()
    ctx.lineWidth = 1.5
    const rb = ctx.createLinearGradient(x, 0, x + w, 0)
    rb.addColorStop(0, 'rgba(37,211,102,0.6)')
    rb.addColorStop(1, 'rgba(255,213,74,0.45)')
    ctx.strokeStyle = rb
    ctx.stroke()

    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.font = `bold 26px ${FONT}`
    ctx.fillStyle = GOLD
    ctx.fillText(`#${pos}`, x + 46, y + 33)

    ctx.save()
    ctx.beginPath()
    ctx.arc(x + 118, y + 32, 24, 0, Math.PI * 2)
    ctx.clip()
    try {
      ctx.drawImage(await loadImage(u.avatar), x + 94, y + 8, 48, 48)
    } catch {
      ctx.fillStyle = '#25D366'
      ctx.fillRect(x + 94, y + 8, 48, 48)
    }
    ctx.restore()
    ctx.beginPath()
    ctx.arc(x + 118, y + 32, 24, 0, Math.PI * 2)
    ctx.lineWidth = 2
    ctx.strokeStyle = 'rgba(255,213,74,0.7)'
    ctx.stroke()

    ctx.textAlign = 'left'
    ctx.textBaseline = 'middle'
    ctx.fillStyle = '#FFFFFF'
    fit(ctx, u.name, 400, 24)
    ctx.fillText(u.name, x + 160, y + 33)

    drawCoin(ctx, x + w - 250, y + 32, 16)
    const amount = `${compact(u.total)} ${currency}`
    ctx.textAlign = 'right'
    ctx.textBaseline = 'middle'
    ctx.fillStyle = GOLD
    fit(ctx, amount, 200, 24)
    ctx.fillText(amount, x + w - 24, y + 33)

    y += rowH
  }

  ctx.textAlign = 'center'
  ctx.textBaseline = 'alphabetic'
  ctx.font = `bold 16px ${FONT}`
  ctx.fillStyle = 'rgba(255,255,255,0.6)'
  ctx.fillText(`PAGINA ${page} / ${totalPages}`, W / 2, H - 38)

  return canvas.encode('png')
}

let handler = async (m, { conn, args }) => {
  if (!db.data.chats[m.chat].economy && m.isGroup) {
    return m.reply(`《✦》Los comandos de *Economía* están desactivados en este grupo.\n\nUn *administrador* puede activarlos con:\n» *.on economy*`)
  }

  const unique = new Map()
  for (const [jid, data] of Object.entries(global.db.data.users || {})) {
    if (!data || typeof data !== 'object') continue
    const key = normalizeUserJid(jid)
    const current = unique.get(key)
    if (!current) unique.set(key, { ...data, jid: key })
    else {
      current.coin = Math.max(Number(current.coin) || 0, Number(data.coin) || 0)
      current.bank = Math.max(Number(current.bank) || 0, Number(data.bank) || 0)
      for (const [field, value] of Object.entries(data)) if (current[field] == null) current[field] = value
    }
  }
  const users = [...unique.values()]
  const sorted = users.sort((a, b) => ((b.coin || 0) + (b.bank || 0)) - ((a.coin || 0) + (a.bank || 0)))
  const totalPages = Math.max(1, Math.ceil(sorted.length / 10))
  const page = Math.max(1, Math.min(parseInt(args[0]) || 1, totalPages))
  const startIndex = (page - 1) * 10
  const endIndex = startIndex + 10

  let text = `「✿」Los usuarios con más *Coins* son:\n\n`
  const slice = sorted.slice(startIndex, endIndex)
  const rows = []

  for (let i = 0; i < slice.length; i++) {
    const { jid, coin, bank } = slice[i]
    const total = (coin || 0) + (bank || 0)
    let name
    try {
      name = global.db.data.users[jid]?.name?.trim() || await conn.getName(jid).catch(() => jid.split('@')[0])
    } catch {
      name = jid.split('@')[0]
    }
    if (typeof name !== 'string' || !name.trim() || name === '[object Promise]') name = jid.split('@')[0]
    text += `✰ ${startIndex + i + 1} » *${name}:*\n`
    text += `\t\t Total→ *${total.toLocaleString()} Coins*\n`
    rows.push({ jid, name, total })
  }

  text += `\n> • Página *${page}* de *${totalPages}*`
  const mentions = conn.parseMention(text)

  let image = null
  try {
    image = await withTimeout((async () => {
      await Promise.all(rows.map(async r => { r.avatar = await getAvatar(conn, r.jid) }))
      return await buildBoard(rows, startIndex, page, totalPages, 'Coins')
    })(), 25000)
  } catch (e) {
    console.error('Baltop card error:', e)
  }

  if (image) {
    try {
      return await conn.sendMessage(m.chat, { image, caption: text.trim(), mentions }, { quoted: m })
    } catch (e) {
      console.error('Baltop send error:', e)
    }
  }

  return conn.reply(m.chat, text.trim(), m, { mentions })
}

handler.help = ['baltop']
handler.tags = ['rpg']
handler.command = ['baltop', 'eboard', 'economyboard']
handler.group = true
handler.register = true

export default handler
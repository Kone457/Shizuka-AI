import fs from 'fs'
import { createCanvas, loadImage, GlobalFonts } from '@napi-rs/canvas'
import { getUser } from '../lib/userdb.js'
import { getBotConfig } from '../lib/botconfig.js'

const BG_URL = 'https://cloud.wisp.uno/files/ca3230173764.jpg'
const DEFAULT_AVATAR = 'https://project-sxl.vercel.app/files/0b1ac71e42ed.jpg'

const fontCandidates = [
  './node_modules/dejavu-fonts-ttf/ttf/DejaVuSans-Bold.ttf',
  './src/fonts/font.ttf',
  '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',
  '/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf'
]

let FONT = 'sans-serif'
for (const p of fontCandidates) {
  try {
    if (fs.existsSync(p) && GlobalFonts.registerFromPath(p, 'BalFont')) {
      FONT = 'BalFont'
      break
    }
  } catch {}
}

async function fetchBuffer(url) {
  const res = await fetch(url, { signal: AbortSignal.timeout(15000) })
  if (!res.ok) throw new Error(res.status)
  return Buffer.from(await res.arrayBuffer())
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
  while (ctx.measureText(text).width > maxWidth && s > 12) {
    s -= 2
    ctx.font = `bold ${s}px ${FONT}`
  }
  return s
}

function cover(ctx, img, w, h) {
  const ratio = Math.max(w / img.width, h / img.height)
  const nw = img.width * ratio
  const nh = img.height * ratio
  ctx.drawImage(img, (w - nw) / 2, (h - nh) / 2, nw, nh)
}

function compact(n) {
  if (n >= 1e12) return (n / 1e12).toFixed(2).replace(/\.?0+$/, '') + 'T'
  if (n >= 1e9) return (n / 1e9).toFixed(2).replace(/\.?0+$/, '') + 'B'
  if (n >= 1e6) return (n / 1e6).toFixed(2).replace(/\.?0+$/, '') + 'M'
  if (n >= 1e4) return (n / 1e3).toFixed(1).replace(/\.?0+$/, '') + 'K'
  return n.toLocaleString()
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
  ctx.lineWidth = 3
  ctx.strokeStyle = '#B86E00'
  ctx.stroke()
  ctx.beginPath()
  ctx.arc(x, y, r * 0.68, 0, Math.PI * 2)
  ctx.lineWidth = 2
  ctx.strokeStyle = 'rgba(184,110,0,0.6)'
  ctx.stroke()
  ctx.fillStyle = '#9A5B00'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.font = `bold ${Math.round(r * 1.1)}px ${FONT}`
  ctx.fillText('$', x, y + 2)
}

function statCard(ctx, x, y, w, h, label, value, c1, c2) {
  ctx.save()
  rr(ctx, x, y, w, h, 22)
  ctx.fillStyle = 'rgba(255,255,255,0.08)'
  ctx.fill()
  ctx.lineWidth = 2
  const b = ctx.createLinearGradient(x, y, x + w, y + h)
  b.addColorStop(0, c1)
  b.addColorStop(1, c2)
  ctx.strokeStyle = b
  ctx.stroke()
  ctx.restore()

  ctx.textAlign = 'left'
  ctx.textBaseline = 'alphabetic'
  ctx.font = `bold 18px ${FONT}`
  ctx.fillStyle = c1
  ctx.fillText(label, x + 24, y + 38)

  ctx.fillStyle = '#FFFFFF'
  fit(ctx, value, w - 48, 40)
  ctx.fillText(value, x + 24, y + 90)
}

async function buildCard({ name, avatar, coin, bank, total, currency }) {
  const W = 1000
  const H = 520
  const canvas = createCanvas(W, H)
  const ctx = canvas.getContext('2d')

  ctx.fillStyle = '#0b0f1a'
  ctx.fillRect(0, 0, W, H)

  try {
    const bg = await loadImage(await fetchBuffer(BG_URL))
    ctx.save()
    ctx.filter = 'blur(6px)'
    cover(ctx, bg, W, H)
    ctx.restore()
  } catch {}

  const overlay = ctx.createLinearGradient(0, 0, W, H)
  overlay.addColorStop(0, 'rgba(8,12,28,0.90)')
  overlay.addColorStop(1, 'rgba(10,40,30,0.82)')
  ctx.fillStyle = overlay
  ctx.fillRect(0, 0, W, H)

  for (let i = 0; i < 40; i++) {
    const x = Math.random() * W
    const y = Math.random() * H
    ctx.beginPath()
    ctx.arc(x, y, Math.random() * 2 + 0.5, 0, Math.PI * 2)
    ctx.fillStyle = `rgba(255,220,120,${Math.random() * 0.45 + 0.1})`
    ctx.fill()
  }

  for (let i = 0; i < 9; i++) {
    ctx.save()
    ctx.globalAlpha = 0.07
    drawCoin(ctx, 60 + Math.random() * (W - 120), 40 + Math.random() * (H - 80), 18 + Math.random() * 26)
    ctx.restore()
  }

  ctx.save()
  rr(ctx, 24, 24, W - 48, H - 48, 30)
  ctx.fillStyle = 'rgba(255,255,255,0.05)'
  ctx.fill()
  ctx.lineWidth = 2
  const border = ctx.createLinearGradient(0, 0, W, 0)
  border.addColorStop(0, '#25D366')
  border.addColorStop(0.5, '#FFD54A')
  border.addColorStop(1, '#25D366')
  ctx.strokeStyle = border
  ctx.stroke()
  ctx.restore()

  const ax = 120
  const ay = 118
  const ar = 62

  const glow = ctx.createRadialGradient(ax, ay, ar - 8, ax, ay, ar + 30)
  glow.addColorStop(0, 'rgba(255,213,74,0.8)')
  glow.addColorStop(1, 'rgba(255,213,74,0)')
  ctx.beginPath()
  ctx.arc(ax, ay, ar + 30, 0, Math.PI * 2)
  ctx.fillStyle = glow
  ctx.fill()

  ctx.save()
  ctx.beginPath()
  ctx.arc(ax, ay, ar, 0, Math.PI * 2)
  ctx.clip()
  try {
    ctx.drawImage(await loadImage(avatar), ax - ar, ay - ar, ar * 2, ar * 2)
  } catch {
    ctx.fillStyle = '#25D366'
    ctx.fillRect(ax - ar, ay - ar, ar * 2, ar * 2)
  }
  ctx.restore()

  ctx.beginPath()
  ctx.arc(ax, ay, ar, 0, Math.PI * 2)
  ctx.lineWidth = 5
  ctx.strokeStyle = '#FFD54A'
  ctx.stroke()

  const tx = 215
  ctx.textAlign = 'left'
  ctx.textBaseline = 'alphabetic'
  ctx.font = `bold 18px ${FONT}`
  ctx.fillStyle = '#25D366'
  ctx.fillText('B A L A N C E   E C O N O M I C O', tx, 92)

  ctx.shadowColor = 'rgba(0,0,0,0.6)'
  ctx.shadowBlur = 8
  ctx.fillStyle = '#FFFFFF'
  fit(ctx, name, W - tx - 90, 42)
  ctx.fillText(name, tx, 142)
  ctx.shadowBlur = 0

  const cw = 428
  const ch = 120
  statCard(ctx, 52, 215, cw, ch, 'CARTERA', `${compact(coin)} ${currency}`, '#25D366', '#7CFFB2')
  statCard(ctx, 52 + cw + 40, 215, cw, ch, 'BANCO', `${compact(bank)} ${currency}`, '#4FC3F7', '#A5E4FF')

  const ty = 365
  const th = 100
  ctx.save()
  rr(ctx, 52, ty, W - 104, th, 24)
  const tg = ctx.createLinearGradient(52, ty, W - 52, ty + th)
  tg.addColorStop(0, 'rgba(255,213,74,0.25)')
  tg.addColorStop(1, 'rgba(255,159,28,0.18)')
  ctx.fillStyle = tg
  ctx.fill()
  ctx.lineWidth = 2.5
  ctx.strokeStyle = '#FFD54A'
  ctx.stroke()
  ctx.restore()

  drawCoin(ctx, 112, ty + th / 2, 30)

  ctx.textAlign = 'left'
  ctx.textBaseline = 'alphabetic'
  ctx.font = `bold 18px ${FONT}`
  ctx.fillStyle = '#FFD54A'
  ctx.fillText('PATRIMONIO TOTAL', 165, ty + 38)

  ctx.fillStyle = '#FFFFFF'
  const totalText = `${total.toLocaleString()} ${currency}`
  fit(ctx, totalText, W - 165 - 90, 40)
  ctx.fillText(totalText, 165, ty + 80)

  const pct = total > 0 ? bank / total : 0
  const px = W - 52 - 210
  ctx.textAlign = 'right'
  ctx.font = `bold 15px ${FONT}`
  ctx.fillStyle = 'rgba(255,255,255,0.75)'
  ctx.fillText(`${Math.round(pct * 100)}% protegido en banco`, W - 76, ty + 36)

  rr(ctx, px, ty + 52, 186, 14, 7)
  ctx.fillStyle = 'rgba(255,255,255,0.15)'
  ctx.fill()
  if (pct > 0) {
    ctx.save()
    rr(ctx, px, ty + 52, 186, 14, 7)
    ctx.clip()
    const pg = ctx.createLinearGradient(px, 0, px + 186, 0)
    pg.addColorStop(0, '#4FC3F7')
    pg.addColorStop(1, '#25D366')
    ctx.fillStyle = pg
    ctx.fillRect(px, ty + 52, Math.max(14, 186 * pct), 14)
    ctx.restore()
  }

  return canvas.encode('png')
}

let handler = async (m, { conn, usedPrefix }) => {
  const currency = getBotConfig(conn, 'currency')
  if (!db.data.chats[m.chat].economy && m.isGroup) {
    return m.reply(`《✦》Los comandos de *Economía* están desactivados en este grupo.\n\nUn *administrador* puede activarlos con el comando:\n» *${usedPrefix}on economy*`)
  }
  let mentionedJid = await m.mentionedJid
  let who = mentionedJid[0] ? mentionedJid[0] : m.quoted ? await m.quoted.sender : m.sender
  let user = getUser(global.db.data.users, who)
  if (!user) return m.reply(`✿ El usuario no se encuentra en mi base de datos.`)
  let name = typeof user.name === 'string' && user.name.trim() && user.name.trim() !== '[object Promise]' ? user.name.trim() : ''
  if (!name) { try { const n = await conn.getName(who); name = typeof n === 'string' && n.trim() ? n.trim() : who.split('@')[0] } catch { name = who.split('@')[0] } }
  let coin = user.coin || 0
  let bank = user.bank || 0
  let total = coin + bank

  const texto = `ᥫ᭡ Informacion -  Balance ✿
 
ᰔᩚ Usuario » *${name}*   
⛀ Cartera » *${coin.toLocaleString()} ${currency}*
⚿ Banco » *${bank.toLocaleString()} ${currency}*
⛁ Total » *${total.toLocaleString()} ${currency}*

> *Para proteger tu dinero, ¡depósitalo en el banco usando #deposit!*`

  let image = null
  try {
    let avatar
    try {
      avatar = await fetchBuffer(await conn.profilePictureUrl(who, 'image'))
    } catch {
      avatar = await fetchBuffer(DEFAULT_AVATAR).catch(() => null)
    }
    image = await buildCard({ name, avatar, coin, bank, total, currency })
  } catch (e) {
    console.error('Balance card error:', e)
  }

  if (!image) return conn.reply(m.chat, texto, m)

  await conn.sendMessage(m.chat, { image, caption: texto }, { quoted: m })
}

handler.help = ['bal']
handler.tags = ['rpg']
handler.command = ['bal', 'balance', 'bank']
handler.group = true

export default handler
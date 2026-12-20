import fs from 'fs'
import { createCanvas, loadImage, GlobalFonts } from '@napi-rs/canvas'
import { getUser } from '../lib/userdb.js'
import { getBotConfig } from '../lib/botconfig.js'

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

function compact(n) {
  if (n >= 1e12) return (n / 1e12).toFixed(2).replace(/\.?0+$/, '') + 'T'
  if (n >= 1e9) return (n / 1e9).toFixed(2).replace(/\.?0+$/, '') + 'B'
  if (n >= 1e6) return (n / 1e6).toFixed(2).replace(/\.?0+$/, '') + 'M'
  if (n >= 1e4) return (n / 1e3).toFixed(1).replace(/\.?0+$/, '') + 'K'
  return n.toLocaleString()
}

function pill(ctx, x, y, color, label, value) {
  ctx.font = `bold 16px ${FONT}`
  const lw = ctx.measureText(label).width
  const vw = ctx.measureText(value).width
  const w = 44 + lw + 12 + vw + 20
  rr(ctx, x, y, w, 40, 20)
  ctx.fillStyle = 'rgba(255,255,255,0.07)'
  ctx.fill()
  ctx.lineWidth = 1.5
  ctx.strokeStyle = color
  ctx.stroke()
  ctx.beginPath()
  ctx.arc(x + 22, y + 20, 6, 0, Math.PI * 2)
  ctx.fillStyle = color
  ctx.fill()
  ctx.textAlign = 'left'
  ctx.textBaseline = 'alphabetic'
  ctx.fillStyle = color
  ctx.fillText(label, x + 38, y + 26)
  ctx.fillStyle = '#FFFFFF'
  ctx.fillText(value, x + 38 + lw + 12, y + 26)
  return w
}

async function buildCard({ name, avatar, coin, bank, total, currency, number }) {
  const W = 1000
  const H = 520
  const canvas = createCanvas(W, H)
  const ctx = canvas.getContext('2d')

  ctx.fillStyle = '#07090f'
  ctx.fillRect(0, 0, W, H)

  const blob = (x, y, r, c) => {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r)
    g.addColorStop(0, c)
    g.addColorStop(1, 'rgba(0,0,0,0)')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, W, H)
  }
  blob(120, 90, 380, 'rgba(124,58,237,0.38)')
  blob(900, 470, 380, 'rgba(16,185,129,0.30)')
  blob(880, 40, 300, 'rgba(255,190,40,0.20)')

  const cx = 40
  const cy = 40
  const cw = 920
  const ch = 440

  ctx.save()
  ctx.shadowColor = 'rgba(0,0,0,0.75)'
  ctx.shadowBlur = 45
  ctx.shadowOffsetY = 22
  rr(ctx, cx, cy, cw, ch, 36)
  ctx.fillStyle = '#12151f'
  ctx.fill()
  ctx.restore()

  ctx.save()
  rr(ctx, cx, cy, cw, ch, 36)
  ctx.clip()

  const base = ctx.createLinearGradient(cx, cy, cx + cw, cy + ch)
  base.addColorStop(0, '#222738')
  base.addColorStop(0.55, '#10131c')
  base.addColorStop(1, '#171b29')
  ctx.fillStyle = base
  ctx.fillRect(cx, cy, cw, ch)

  for (let k = 0; k < 26; k++) {
    ctx.beginPath()
    for (let x = cx; x <= cx + cw; x += 6) {
      const y = cy + 40 + k * 17 + Math.sin(x * 0.012 + k * 0.45) * 22
      if (x === cx) ctx.moveTo(x, y)
      else ctx.lineTo(x, y)
    }
    ctx.lineWidth = 1
    ctx.strokeStyle = 'rgba(255,255,255,0.035)'
    ctx.stroke()
  }

  const holo = ctx.createLinearGradient(cx, cy + ch, cx + cw, cy)
  holo.addColorStop(0, 'rgba(255,0,150,0)')
  holo.addColorStop(0.3, 'rgba(255,0,150,0.10)')
  holo.addColorStop(0.5, 'rgba(0,210,255,0.12)')
  holo.addColorStop(0.7, 'rgba(255,225,0,0.10)')
  holo.addColorStop(1, 'rgba(255,225,0,0)')
  ctx.fillStyle = holo
  ctx.fillRect(cx, cy, cw, ch)

  const sheen = ctx.createLinearGradient(cx, cy, cx, cy + ch * 0.5)
  sheen.addColorStop(0, 'rgba(255,255,255,0.10)')
  sheen.addColorStop(1, 'rgba(255,255,255,0)')
  ctx.fillStyle = sheen
  ctx.fillRect(cx, cy, cw, ch * 0.5)

  for (let i = 0; i < 40; i++) {
    ctx.beginPath()
    ctx.arc(cx + Math.random() * cw, cy + Math.random() * ch, Math.random() * 1.6 + 0.3, 0, Math.PI * 2)
    ctx.fillStyle = `rgba(255,255,255,${Math.random() * 0.25 + 0.05})`
    ctx.fill()
  }
  ctx.restore()

  rr(ctx, cx, cy, cw, ch, 36)
  ctx.lineWidth = 2
  const bd = ctx.createLinearGradient(cx, cy, cx + cw, cy + ch)
  bd.addColorStop(0, 'rgba(255,255,255,0.55)')
  bd.addColorStop(0.5, 'rgba(255,213,74,0.35)')
  bd.addColorStop(1, 'rgba(255,255,255,0.15)')
  ctx.strokeStyle = bd
  ctx.stroke()

  const chipX = 84
  const chipY = 90
  rr(ctx, chipX, chipY, 82, 60, 12)
  const chipG = ctx.createLinearGradient(chipX, chipY, chipX + 82, chipY + 60)
  chipG.addColorStop(0, '#FFE9A0')
  chipG.addColorStop(0.5, '#D9A441')
  chipG.addColorStop(1, '#F6D57A')
  ctx.fillStyle = chipG
  ctx.fill()
  ctx.lineWidth = 1.5
  ctx.strokeStyle = 'rgba(90,55,0,0.7)'
  ctx.stroke()
  ctx.beginPath()
  ctx.moveTo(chipX, chipY + 20)
  ctx.lineTo(chipX + 82, chipY + 20)
  ctx.moveTo(chipX, chipY + 40)
  ctx.lineTo(chipX + 82, chipY + 40)
  ctx.moveTo(chipX + 30, chipY)
  ctx.lineTo(chipX + 30, chipY + 60)
  ctx.moveTo(chipX + 52, chipY)
  ctx.lineTo(chipX + 52, chipY + 60)
  ctx.strokeStyle = 'rgba(90,55,0,0.45)'
  ctx.stroke()

  for (let i = 1; i <= 4; i++) {
    ctx.beginPath()
    ctx.arc(196, 120, 10 + i * 9, -0.85, 0.85)
    ctx.lineWidth = 3
    ctx.lineCap = 'round'
    ctx.strokeStyle = `rgba(255,255,255,${0.85 - i * 0.15})`
    ctx.stroke()
  }

  ctx.textAlign = 'right'
  ctx.textBaseline = 'alphabetic'
  ctx.font = `bold 15px ${FONT}`
  ctx.fillStyle = 'rgba(255,255,255,0.55)'
  ctx.fillText('P R E M I U M   W A L L E T', 770, 112)
  ctx.font = `bold 26px ${FONT}`
  const tg = ctx.createLinearGradient(560, 0, 770, 0)
  tg.addColorStop(0, '#FFE27A')
  tg.addColorStop(1, '#FF9F1C')
  ctx.fillStyle = tg
  ctx.fillText(String(currency).toUpperCase(), 770, 146)

  const ax = 860
  const ay = 120
  const ar = 48
  const glow = ctx.createRadialGradient(ax, ay, ar - 6, ax, ay, ar + 26)
  glow.addColorStop(0, 'rgba(255,213,74,0.7)')
  glow.addColorStop(1, 'rgba(255,213,74,0)')
  ctx.beginPath()
  ctx.arc(ax, ay, ar + 26, 0, Math.PI * 2)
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
  ctx.lineWidth = 4
  ctx.strokeStyle = '#FFD54A'
  ctx.stroke()

  ctx.textAlign = 'left'
  ctx.shadowColor = 'rgba(0,0,0,0.8)'
  ctx.shadowBlur = 4
  ctx.shadowOffsetY = 2
  ctx.font = `bold 38px ${FONT}`
  ctx.fillStyle = 'rgba(235,240,255,0.92)'
  ctx.fillText(`••••  ••••  ••••  ${number}`, 84, 228)
  ctx.shadowBlur = 0
  ctx.shadowOffsetY = 0

  ctx.font = `bold 15px ${FONT}`
  ctx.fillStyle = 'rgba(255,255,255,0.55)'
  ctx.fillText('S A L D O   T O T A L', 84, 285)

  const totalText = `${total.toLocaleString()} ${currency}`
  fit(ctx, totalText, 520, 54)
  const vg = ctx.createLinearGradient(84, 0, 600, 0)
  vg.addColorStop(0, '#FFFFFF')
  vg.addColorStop(1, '#FFE27A')
  ctx.fillStyle = vg
  ctx.fillText(totalText, 84, 345)

  const w1 = pill(ctx, 84, 372, '#34D399', 'CARTERA', compact(coin))
  pill(ctx, 84 + w1 + 14, 372, '#38BDF8', 'BANCO', compact(bank))

  ctx.textAlign = 'left'
  ctx.textBaseline = 'alphabetic'
  ctx.fillStyle = 'rgba(255,255,255,0.85)'
  fit(ctx, name.toUpperCase(), 480, 24)
  ctx.fillText(name.toUpperCase(), 84, 456)

  const dx = 810
  const dy = 335
  const dr = 78
  const dt = 20
  const pct = total > 0 ? bank / total : 0

  ctx.lineWidth = dt
  ctx.lineCap = 'butt'
  ctx.beginPath()
  ctx.arc(dx, dy, dr, 0, Math.PI * 2)
  ctx.strokeStyle = total > 0 ? '#34D399' : 'rgba(255,255,255,0.12)'
  ctx.stroke()

  if (pct > 0) {
    ctx.beginPath()
    ctx.arc(dx, dy, dr, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * pct)
    ctx.strokeStyle = '#38BDF8'
    ctx.stroke()
  }

  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillStyle = '#FFFFFF'
  ctx.font = `bold 34px ${FONT}`
  ctx.fillText(`${Math.round(pct * 100)}%`, dx, dy - 6)
  ctx.font = `bold 13px ${FONT}`
  ctx.fillStyle = 'rgba(255,255,255,0.6)'
  ctx.fillText('EN BANCO', dx, dy + 22)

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
    const digits = who.replace(/[^0-9]/g, '')
    const number = digits.slice(-4).padStart(4, '0')
    image = await buildCard({ name, avatar, coin, bank, total, currency, number })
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
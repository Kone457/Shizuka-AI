import fs from 'fs'
import { createCanvas, GlobalFonts } from '@napi-rs/canvas'

const fontCandidates = [
  './node_modules/dejavu-fonts-ttf/ttf/DejaVuSans-Bold.ttf',
  './src/fonts/font.ttf',
  '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',
  '/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf'
]

let FONT = 'sans-serif'
for (const p of fontCandidates) {
  try {
    if (fs.existsSync(p) && GlobalFonts.registerFromPath(p, 'CfgFont')) {
      FONT = 'CfgFont'
      break
    }
  } catch {}
}

const ON = '#00F5A0'
const OFF = '#FF3D71'
const CYAN = '#00E5FF'
const MAGENTA = '#B14BFF'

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
  while (ctx.measureText(text).width > maxWidth && s > 10) {
    s -= 2
    ctx.font = `bold ${s}px ${FONT}`
  }
  return s
}

function hex(ctx, x, y, r) {
  ctx.beginPath()
  for (let i = 0; i < 6; i++) {
    const a = Math.PI / 3 * i - Math.PI / 6
    const px = x + r * Math.cos(a)
    const py = y + r * Math.sin(a)
    if (i === 0) ctx.moveTo(px, py)
    else ctx.lineTo(px, py)
  }
  ctx.closePath()
}

function brackets(ctx, x, y, w, h, len, color) {
  ctx.save()
  ctx.strokeStyle = color
  ctx.lineWidth = 3
  ctx.lineCap = 'square'
  ctx.shadowColor = color
  ctx.shadowBlur = 12
  ctx.beginPath()
  ctx.moveTo(x, y + len); ctx.lineTo(x, y); ctx.lineTo(x + len, y)
  ctx.moveTo(x + w - len, y); ctx.lineTo(x + w, y); ctx.lineTo(x + w, y + len)
  ctx.moveTo(x + w, y + h - len); ctx.lineTo(x + w, y + h); ctx.lineTo(x + w - len, y + h)
  ctx.moveTo(x + len, y + h); ctx.lineTo(x, y + h); ctx.lineTo(x, y + h - len)
  ctx.stroke()
  ctx.restore()
}

function background(ctx, W, H) {
  const bg = ctx.createLinearGradient(0, 0, W, H)
  bg.addColorStop(0, '#050816')
  bg.addColorStop(0.5, '#0a0f2c')
  bg.addColorStop(1, '#07040f')
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, W, H)

  const blob = (x, y, r, c) => {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r)
    g.addColorStop(0, c)
    g.addColorStop(1, 'rgba(0,0,0,0)')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, W, H)
  }
  blob(80, 60, 420, 'rgba(0,229,255,0.22)')
  blob(W - 60, H - 40, 460, 'rgba(177,75,255,0.26)')

  ctx.lineWidth = 1
  ctx.strokeStyle = 'rgba(0,229,255,0.07)'
  for (let x = 0; x <= W; x += 40) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke()
  }
  for (let y = 0; y <= H; y += 40) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke()
  }

  ctx.fillStyle = 'rgba(0,0,0,0.18)'
  for (let y = 0; y < H; y += 4) ctx.fillRect(0, y, W, 1)

  for (let i = 0; i < 45; i++) {
    ctx.beginPath()
    ctx.arc(Math.random() * W, Math.random() * H, Math.random() * 1.6 + 0.3, 0, Math.PI * 2)
    ctx.fillStyle = `rgba(0,229,255,${Math.random() * 0.5 + 0.1})`
    ctx.fill()
  }

  rr(ctx, 14, 14, W - 28, H - 28, 18)
  ctx.lineWidth = 1.5
  const b = ctx.createLinearGradient(0, 0, W, 0)
  b.addColorStop(0, CYAN)
  b.addColorStop(1, MAGENTA)
  ctx.strokeStyle = b
  ctx.stroke()

  brackets(ctx, 14, 14, W - 28, H - 28, 34, CYAN)
}

function toggle(ctx, x, y, w, h, on) {
  const color = on ? ON : OFF
  ctx.save()
  rr(ctx, x, y, w, h, h / 2)
  ctx.fillStyle = on ? 'rgba(0,245,160,0.18)' : 'rgba(255,61,113,0.15)'
  ctx.fill()
  ctx.lineWidth = 2
  ctx.strokeStyle = color
  ctx.shadowColor = color
  ctx.shadowBlur = 14
  ctx.stroke()
  ctx.restore()

  const kr = h / 2 - 4
  const kx = on ? x + w - h / 2 : x + h / 2
  ctx.save()
  ctx.beginPath()
  ctx.arc(kx, y + h / 2, kr, 0, Math.PI * 2)
  const g = ctx.createRadialGradient(kx - 3, y + h / 2 - 3, 1, kx, y + h / 2, kr)
  g.addColorStop(0, '#FFFFFF')
  g.addColorStop(1, color)
  ctx.fillStyle = g
  ctx.shadowColor = color
  ctx.shadowBlur = 16
  ctx.fill()
  ctx.restore()
}

function header(ctx, W, title, sub) {
  ctx.textAlign = 'left'
  ctx.textBaseline = 'alphabetic'
  ctx.font = `bold 16px ${FONT}`
  ctx.fillStyle = CYAN
  ctx.fillText('//  S Y S T E M   C O N T R O L', 64, 72)

  ctx.save()
  ctx.shadowColor = CYAN
  ctx.shadowBlur = 18
  ctx.fillStyle = '#FFFFFF'
  fit(ctx, title, W - 128, 46)
  ctx.fillText(title, 64, 125)
  ctx.restore()

  ctx.font = `bold 15px ${FONT}`
  ctx.fillStyle = 'rgba(255,255,255,0.55)'
  ctx.fillText(sub, 64, 152)

  ctx.beginPath()
  ctx.moveTo(64, 168)
  ctx.lineTo(W - 64, 168)
  const l = ctx.createLinearGradient(64, 0, W - 64, 0)
  l.addColorStop(0, CYAN)
  l.addColorStop(1, 'rgba(177,75,255,0.2)')
  ctx.strokeStyle = l
  ctx.lineWidth = 2
  ctx.stroke()
}

async function panelImage(items, example) {
  const W = 1000
  const rows = Math.ceil(items.length / 2)
  const H = 210 + rows * 62 + 70
  const canvas = createCanvas(W, H)
  const ctx = canvas.getContext('2d')

  background(ctx, W, H)

  const active = items.filter(i => i.on).length
  header(ctx, W, 'CONFIGURACION', `${active} / ${items.length} MODULOS ACTIVOS`)

  const colW = 432
  const gap = 40
  const sx = 64

  items.forEach((it, i) => {
    const col = i % 2
    const row = Math.floor(i / 2)
    const x = sx + col * (colW + gap)
    const y = 192 + row * 62
    const color = it.on ? ON : OFF

    rr(ctx, x, y, colW, 50, 14)
    ctx.fillStyle = 'rgba(255,255,255,0.04)'
    ctx.fill()
    ctx.lineWidth = 1.5
    ctx.strokeStyle = it.on ? 'rgba(0,245,160,0.55)' : 'rgba(255,61,113,0.4)'
    ctx.stroke()

    ctx.beginPath()
    ctx.arc(x + 24, y + 25, 6, 0, Math.PI * 2)
    ctx.fillStyle = color
    ctx.shadowColor = color
    ctx.shadowBlur = 12
    ctx.fill()
    ctx.shadowBlur = 0

    ctx.textAlign = 'left'
    ctx.textBaseline = 'middle'
    ctx.font = `bold 20px ${FONT}`
    ctx.fillStyle = '#FFFFFF'
    ctx.fillText(it.label.toUpperCase(), x + 44, y + 26)

    ctx.textAlign = 'right'
    ctx.font = `bold 13px ${FONT}`
    ctx.fillStyle = color
    ctx.fillText(it.on ? 'ON' : 'OFF', x + colW - 88, y + 26)

    toggle(ctx, x + colW - 70, y + 10, 54, 30, it.on)
  })

  ctx.textAlign = 'left'
  ctx.textBaseline = 'alphabetic'
  ctx.font = `bold 16px ${FONT}`
  ctx.fillStyle = 'rgba(255,255,255,0.6)'
  ctx.fillText(`>_  ${example}`, 64, H - 44)

  return canvas.encode('png')
}

async function resultImage(name, on, who) {
  const W = 1000
  const H = 420
  const canvas = createCanvas(W, H)
  const ctx = canvas.getContext('2d')
  const color = on ? ON : OFF

  background(ctx, W, H)

  ctx.textAlign = 'left'
  ctx.textBaseline = 'alphabetic'
  ctx.font = `bold 16px ${FONT}`
  ctx.fillStyle = CYAN
  ctx.fillText('//  M O D U L E   S T A T U S', 64, 74)

  const hx = 190
  const hy = 220
  const glow = ctx.createRadialGradient(hx, hy, 40, hx, hy, 170)
  glow.addColorStop(0, on ? 'rgba(0,245,160,0.45)' : 'rgba(255,61,113,0.45)')
  glow.addColorStop(1, 'rgba(0,0,0,0)')
  ctx.fillStyle = glow
  ctx.fillRect(hx - 180, hy - 180, 360, 360)

  hex(ctx, hx, hy, 112)
  ctx.lineWidth = 2
  ctx.strokeStyle = 'rgba(255,255,255,0.25)'
  ctx.stroke()

  ctx.save()
  hex(ctx, hx, hy, 92)
  ctx.fillStyle = on ? 'rgba(0,245,160,0.12)' : 'rgba(255,61,113,0.12)'
  ctx.fill()
  ctx.lineWidth = 5
  ctx.strokeStyle = color
  ctx.shadowColor = color
  ctx.shadowBlur = 24
  ctx.stroke()
  ctx.restore()

  ctx.save()
  ctx.lineWidth = 12
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.strokeStyle = color
  ctx.shadowColor = color
  ctx.shadowBlur = 22
  ctx.beginPath()
  if (on) {
    ctx.moveTo(hx - 34, hy + 2)
    ctx.lineTo(hx - 8, hy + 30)
    ctx.lineTo(hx + 38, hy - 28)
  } else {
    ctx.moveTo(hx - 30, hy - 30)
    ctx.lineTo(hx + 30, hy + 30)
    ctx.moveTo(hx + 30, hy - 30)
    ctx.lineTo(hx - 30, hy + 30)
  }
  ctx.stroke()
  ctx.restore()

  const tx = 340
  ctx.textAlign = 'left'
  ctx.font = `bold 16px ${FONT}`
  ctx.fillStyle = 'rgba(255,255,255,0.55)'
  ctx.fillText('F U N C I O N', tx, 165)

  ctx.save()
  ctx.shadowColor = CYAN
  ctx.shadowBlur = 16
  ctx.fillStyle = '#FFFFFF'
  fit(ctx, name.toUpperCase(), W - tx - 64, 50)
  ctx.fillText(name.toUpperCase(), tx, 222)
  ctx.restore()

  ctx.save()
  ctx.shadowColor = color
  ctx.shadowBlur = 20
  ctx.fillStyle = color
  ctx.font = `bold 40px ${FONT}`
  ctx.fillText(on ? 'ACTIVADA' : 'DESACTIVADA', tx, 285)
  ctx.restore()

  toggle(ctx, tx, 312, 96, 44, on)

  ctx.font = `bold 15px ${FONT}`
  ctx.fillStyle = 'rgba(255,255,255,0.5)'
  ctx.fillText(`MODIFICADO POR  ${who.toUpperCase()}`, tx + 120, 340)

  return canvas.encode('png')
}

let handler = async (m, { conn, args, command, usedPrefix, isOwner }) => {
  const setting = args[0]?.toLowerCase()

  const chatData = global.db.data.chats[m.chat]
  const botSettings = global.db.data.settings[conn.user.jid]

  const statusIcon = conf => (conf ? '🟢' : '🔴')

  const configList = `
╭─ׅ─ׅ┈ ─๋︩︪─❖─๋︩︪─┈─ׅ─ׅ╮
╭╼⚙️ 𝐂𝐎𝐍𝐅𝐈𝐆𝐔𝐑𝐀𝐂𝐈𝐎́𝐍 ⚙️╮
┃֪࣪
├ׁ̟̇❍✎ welcome ${statusIcon(chatData.welcome)}
├ׁ̟̇❍✎ antilink ${statusIcon(chatData.antiLink)}
├ׁ̟̇❍✎ antichannel ${statusIcon(chatData.antichannel)}
├ׁ̟̇❍✎ antiprivado ${statusIcon(chatData.antiprivado ?? true)}
├ׁ̟̇❍✎ economia ${statusIcon(chatData.economy)}
├ׁ̟̇❍✎ gacha ${statusIcon(chatData.gacha)}
├ׁ̟̇❍✎ level ${statusIcon(chatData.level ?? true)}
├ׁ̟̇❍✎ modoadmin ${statusIcon(chatData.adminonly)}
├ׁ̟̇❍✎ reaccion ${statusIcon(chatData.reaction)}
├ׁ̟̇❍✎ nsfw ${statusIcon(chatData.nsfw)}
├ׁ̟̇❍✎ alertas ${statusIcon(chatData.alerts)}
├ׁ̟̇❍✎ notprefix ${statusIcon(chatData.notprefix)}
├ׁ̟̇❍✎ ia ${statusIcon(chatData.aiChat ?? false)}
├ׁ̟̇❍✎ serbot ${statusIcon(botSettings?.jadibotmd)}
╰─ׅ─ׅ┈ ─๋︩︪─❖─๋︩︪─┈─ׅ─ׅ╯

✎ Ejemplo:
${command} welcome
`.trim()

  const items = [
    { label: 'welcome', on: !!chatData.welcome },
    { label: 'antilink', on: !!chatData.antiLink },
    { label: 'antichannel', on: !!chatData.antichannel },
    { label: 'antiprivado', on: !!(chatData.antiprivado ?? true) },
    { label: 'economia', on: !!chatData.economy },
    { label: 'gacha', on: !!chatData.gacha },
    { label: 'level', on: !!(chatData.level ?? true) },
    { label: 'modoadmin', on: !!chatData.adminonly },
    { label: 'reaccion', on: !!chatData.reaction },
    { label: 'nsfw', on: !!chatData.nsfw },
    { label: 'alertas', on: !!chatData.alerts },
    { label: 'notprefix', on: !!chatData.notprefix },
    { label: 'ia', on: !!(chatData.aiChat ?? false) },
    { label: 'serbot', on: !!botSettings?.jadibotmd }
  ]

  const sendPanel = async (caption) => {
    try {
      const image = await panelImage(items, `${usedPrefix || ''}${command} welcome`)
      return await conn.sendMessage(m.chat, { image, caption }, { quoted: m })
    } catch (e) {
      console.error('Config panel error:', e)
      return m.reply(caption)
    }
  }

  if (!setting) return sendPanel(configList)

  const status = command.toLowerCase() === 'on'

  const reply = async (name) => {
    const texto = `
╭─ׅ─ׅ┈ ─๋︩︪─❖─๋︩︪─┈─ׅ─ׅ╮
╭╼⚙️ 𝐅𝐔𝐍𝐂𝐈Ó𝐍 ⚙️╮
┃֪࣪
├ׁ̟̇❍✎ ${name}
├ׁ̟̇❍✎ ${status ? '🟢 ACTIVADA' : '🔴 DESACTIVADA'}
╰─ׅ─ׅ┈ ─๋︩︪─❖─๋︩︪─┈─ׅ─ׅ╯
`.trim()

    try {
      const image = await resultImage(name, status, m.pushName || 'Usuario')
      return await conn.sendMessage(m.chat, { image, caption: texto }, { quoted: m })
    } catch (e) {
      console.error('Config result error:', e)
      return m.reply(texto)
    }
  }

  switch (setting) {

    case 'antilink':
    case 'antilinks':
    case 'antienlaces':
      chatData.antiLink = status
      await reply('Anti Enlaces')
      break

    case 'antichannel':
    case 'anticanales':
    case 'anticanal':
      chatData.antichannel = status
      await reply('Anti Canales')
      break

    case 'antiprivado':
    case 'antiprivados':
    case 'private':
    case 'privado':
      chatData.antiprivado = status
      await reply('Anti Privado')
      break

    case 'rpg':
    case 'economia':
      chatData.rpg = status
      chatData.economy = status
      await reply('Economía')
      break

    case 'gacha':
      chatData.gacha = status
      await reply('Gacha')
      break

    case 'level':
    case 'niveles':
    case 'nivel':
      chatData.level = status
      await reply('Niveles')
      break

    case 'modoadmin':
    case 'adminonly':
    case 'onlyadmin':
      chatData.adminonly = status
      await reply('Modo Admin')
      break

    case 'nsfw':
      chatData.nsfw = status
      await reply('NSFW')
      break

    case 'bienvenida':
    case 'welcome':
      chatData.welcome = status
      await reply('Bienvenida')
      break

    case 'reaccion':
    case 'reaction':
      chatData.reaction = status
      await reply('Reacciones')
      break

    case 'alerts':
    case 'alertas':
      chatData.alerts = status
      await reply('Alertas')
      break

    case 'notprefix':
    case 'noprefix':
    case 'sinprefijo':
      chatData.notprefix = status
      await reply('Sin Prefijo')
      break

    case 'ia':
    case 'ai':
    case 'iachat':
    case 'gemini':
      chatData.aiChat = status
      await reply('IA al mencionar / responder')
      break

    case 'serbot':
    case 'jadibot':
    case 'subbots':
      if (!isOwner) {
        return m.reply(`
╭─ׅ─ׅ┈ ─๋︩︪─❖─๋︩︪─┈─ׅ─ׅ╮
╭╼⛔ 𝐀𝐂𝐂𝐄𝐒𝐎 𝐃𝐄𝐍𝐄𝐆𝐀𝐃𝐎 ⛔╮
┃֪࣪
├ׁ̟̇❍✎ Solo el creador puede modificar
├ׁ̟̇❍✎ esta función del sistema
╰─ׅ─ׅ┈ ─๋︩︪─❖─๋︩︪─┈─ׅ─ׅ╯
`.trim())
      }

      if (botSettings) {
        botSettings.jadibotmd = status
        await reply('Subbots (JadiBot)')
      }
      break

    default:
      await sendPanel(`
╭─ׅ─ׅ┈ ─๋︩︪─❖─๋︩︪─┈─ׅ─ׅ╮
╭╼⚙️ 𝐎𝐏𝐂𝐈Ó𝐍 𝐍𝐎 𝐕𝐀́𝐋𝐈𝐃𝐀 ⚙️╮
┃֪࣪
├ׁ̟̇❍✎ Usa una opción válida
╰─ׅ─ׅ┈ ─๋︩︪─❖─๋︩︪─┈─ׅ─ׅ╯

${configList}
`.trim())
      break
  }
}

handler.help = ['on', 'off']
handler.tags = ['grupo']
handler.command = ['on', 'off']
handler.admin = true
handler.botAdmin = false

export default handler

const themes = {
  blue: 'Default-Blue@Minimal',
  blue2: 'Default-Blue@Tonal@Minimal',
  emerald: 'Emerald@Minimal',
  emerald2: 'Emerald@Tonal@Minimal',
  pink: 'Pink@Minimal',
  red: 'Red@Minimal',
  royal: 'Royal-Blue@Minimal',
  purple: 'Tyrian-Purple@Minimal',
  green: 'WhatsApp-Green@Minimal'
}

const getImageMessage = message => {
  let current = message
  for (let i = 0; i < 8 && current; i++) {
    if (current.imageMessage) return current.imageMessage
    current = current.ephemeralMessage?.message ||
      current.viewOnceMessage?.message ||
      current.viewOnceMessageV2?.message ||
      current.documentWithCaptionMessage?.message
  }
  return null
}

let handler = async (m, { conn, args }) => {
  const theme = (args[0] || '').toLowerCase()
  const jid = m.chat

  if (!m.isGroup) return m.reply('❈ Este comando solo funciona en grupos.')
  if (!m.quoted && !theme) {
    return m.reply(
      `❈ *TEMAS DEL GRUPO*\n\n` +
      Object.keys(themes).map(x => `❆ ${x}`).join('\n') +
      `\n\n❆ *.settheme emerald*\n` +
      `❆ *.settheme #ff00aa*\n` +
      `❆ *.settheme reset*\n\n` +
      `❈ También puedes responder a una imagen con *.settheme*.`
    )
  }

  if (m.quoted) {
    const image = getImageMessage(m.quoted.message)
    if (image) {
      return m.reply(
        '❈ La aplicación de imágenes como fondo compartido no está disponible.'
      )
    }
  }

  let chatThemeSetting

  if (theme === 'reset') {
    chatThemeSetting = {
      settingTimestampMs: Date.now(),
      clearTheme: true
    }
  } else if (themes[theme]) {
    chatThemeSetting = {
      settingTimestampMs: Date.now(),
      colorSchemeId: themes[theme]
    }
  } else if (/^#[0-9a-f]{6}$/i.test(theme)) {
    const color = (0xFF000000 | parseInt(theme.slice(1), 16)) >>> 0
    chatThemeSetting = {
      settingTimestampMs: Date.now(),
      solidColor: {
        backgroundLightArgb: color,
        backgroundDarkArgb: color,
        isDoodleEnabled: false
      }
    }
  } else {
    return m.reply('❈ Tema no válido. Usa *.settheme* para ver los disponibles.')
  }

  try {
    await conn.relayMessage(jid, {
      protocolMessage: {
        type: 34,
        chatThemeSetting
      }
    }, {
      additionalAttributes: {
        type: 'media'
      }
    })

    await m.reply(
      theme === 'reset'
        ? '❈ Se solicitó restablecer el tema del grupo.'
        : `❈ Se solicitó aplicar el tema *${theme}* al grupo.`
    )
  } catch {
    await m.reply('❈ No se pudo cambiar el tema del grupo.')
  }
}

handler.help = ['settheme']
handler.tags = ['group']
handler.command = /^settheme$/i
handler.group = true
handler.admin = true
handler.botAdmin = true

export default handler

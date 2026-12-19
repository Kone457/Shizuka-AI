import { generateMessageID } from '@whiskeysockets/baileys'

const themes = {
  blue: '#075EAF',
  blue2: '#34B7F1',
  emerald: '#008F68',
  emerald2: '#00A884',
  pink: '#E91E63',
  red: '#D32F2F',
  royal: '#673AB7',
  purple: '#9C27B0',
  green: '#128C7E'
}

const toArgb = hex => parseInt(`FF${hex.replace('#', '')}`, 16) >>> 0

let handler = async (m, { conn, args }) => {
  if (!m.isGroup) return m.reply('❈ Solo disponible en grupos.')

  const option = (args[0] || '').toLowerCase()

  if (!option) {
    return m.reply(
      `❈ *TEMAS DISPONIBLES*\n\n${Object.keys(themes).map(t => `• ${t}`).join('\n')}\n\n• *.settheme #RRGGBB*\n• *.settheme reset*`
    )
  }

  const sendTheme = async (chatThemeSetting) => {
    await conn.relayMessage(m.chat, {
      protocolMessage: {
        type: 34, 
        chatThemeSetting
      }
    }, { messageId: generateMessageID() })
  }

  try {
    if (option === 'reset') {
      await sendTheme({ clearTheme: true })
      return m.reply('❈ Tema del grupo restablecido.')
    }

    const color = themes[option] || (/^#[0-9a-f]{6}$/i.test(option) ? option : null)
    if (!color) return m.reply('❈ Tema no válido.')

    const argb = toArgb(color)

    await sendTheme({
      colorSchemeId: 'CUSTOM',
      solidColor: {
        backgroundLightArgb: argb,
        backgroundDarkArgb: argb,
        isDoodleEnabled: true
      }
    })

    return m.reply('❈ Tema del grupo actualizado.')
  } catch (e) {
    console.log(e)
    return m.reply('❈ Error al actualizar el tema.')
  }
}

handler.help = ['settheme']
handler.tags = ['group']
handler.command = /^settheme$/i
handler.group = true

export default handler
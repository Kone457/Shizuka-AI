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

  const quotedMsg = m.quoted?.message || m.msg?.contextInfo?.quotedMessage
  const quotedMimetype = m.quoted?.mimetype || quotedMsg?.imageMessage?.mimetype || ''
  const isImage = !!quotedMsg?.imageMessage || quotedMimetype.startsWith('image/')

  if (option === 'image' || option === 'imagen' || (!option && isImage)) {
    if (!isImage) return m.reply('❈ Responde a una imagen.')
    try {
      const image = await m.quoted.download()
      if (!Buffer.isBuffer(image) || !image.length) return m.reply('❈ No se pudo descargar la imagen.')
      return m.reply(`❈ Imagen detectada. Tamaño: ${image.length} bytes.`)
    } catch {
      return m.reply('❈ Error al procesar la imagen.')
    }
  }

  if (!option) {
    return m.reply(`❈ *TEMAS DISPONIBLES*\n\n${Object.keys(themes).map(t => `• ${t}`).join('\n')}\n\n• *.settheme #RRGGBB*\n• *.settheme reset*`)
  }

  try {
    if (option === 'reset') {
      await conn.relayMessage(m.chat, {
        protocolMessage: {
          type: 34,
          chatThemeSetting: {
            clearTheme: true,
            isShared: true,
            shared: true,
            syncTheme: true
          }
        }
      }, { messageId: generateMessageID() })
      return m.reply('❈ Tema del grupo restablecido para todos.')
    }

    const color = themes[option] || (/^#[0-9a-f]{6}$/i.test(option) ? option : null)
    if (!color) return m.reply('❈ Tema no válido.')

    const argb = toArgb(color)

    await conn.relayMessage(m.chat, {
      protocolMessage: {
        type: 34,
        chatThemeSetting: {
          colorSchemeId: 'CUSTOM',
          solidColor: {
            backgroundLightArgb: argb,
            backgroundDarkArgb: argb,
            isDoodleEnabled: true
          },
          isShared: true,
          shared: true,
          syncTheme: true
        }
      }
    }, { messageId: generateMessageID() })

    return m.reply('❈ Tema del grupo actualizado para todos.')
  } catch {
    return m.reply('❈ Error al actualizar el tema.')
  }
}

handler.help = ['settheme']
handler.tags = ['group']
handler.command = /^settheme$/i
handler.group = true

export default handler
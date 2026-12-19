const themes = {
  blue: 'Default-Blue@Minimal',
  azul: 'Default-Blue@Minimal',
  bluetonal: 'Default-Blue@Tonal@Minimal',
  emerald: 'Emerald@Minimal',
  emeraldtonal: 'Emerald@Tonal@Minimal',
  pink: 'Pink@Minimal',
  rosa: 'Pink@Minimal',
  red: 'Red@Minimal',
  rojo: 'Red@Minimal',
  royalblue: 'Royal-Blue@Minimal',
  morado: 'Tyrian-Purple@Minimal',
  purple: 'Tyrian-Purple@Minimal',
  green: 'WhatsApp-Green@Minimal',
  verde: 'WhatsApp-Green@Minimal'
}

const themeNames = {
  blue: 'Azul',
  bluetonal: 'Azul tonal',
  emerald: 'Esmeralda',
  emeraldtonal: 'Esmeralda tonal',
  pink: 'Rosa',
  red: 'Rojo',
  royalblue: 'Azul real',
  morado: 'Púrpura',
  green: 'Verde WhatsApp'
}

let handler = async (m, { conn, args }) => {
  if (!m.isGroup) return m.reply('❈ Este comando solo funciona en grupos.')

  const option = (args[0] || '').toLowerCase().replace(/[-_\s]/g, '')

  if (!option) {
    return m.reply(
      `❈ *TEMAS DISPONIBLES*\n\n` +
      `❈ blue\n` +
      `❈ emerald\n` +
      `❈ emeraldtonal\n` +
      `❈ pink\n` +
      `❈ red\n` +
      `❈ royalblue\n` +
      `❈ morado\n` +
      `❈ green\n\n` +
      `❈ *Color personalizado*\n` +
      `*.settheme #RRGGBB*\n` +
      `*.settheme #RRGGBB #RRGGBB*\n\n` +
      `❈ *Restablecer tema*\n` +
      `*.settheme reset*`
    )
  }

  if (option === 'image' || option === 'imagen' || m.quoted?.mediaType === 'imageMessage' && !args.length) {
    if (m.quoted?.mediaType !== 'imageMessage') {
      return m.reply('❈ Responde a una imagen con *.settheme image*.')
    }

    return m.reply(
      '❈ He detectado la imagen citada correctamente, pero la versión oficial de Baileys 7.2.3 no ofrece aquí el proceso completo de cifrado y subida necesario para establecerla como fondo compartido.'
    )
  }

  let chatThemeSetting

  if (option === 'reset' || option === 'default' || option === 'restablecer') {
    chatThemeSetting = {
      settingTimestampMs: Date.now(),
      clearTheme: true
    }
  } else if (themes[option]) {
    chatThemeSetting = {
      settingTimestampMs: Date.now(),
      colorSchemeId: themes[option]
    }
  } else if (/^#[0-9a-f]{6}$/i.test(args[0])) {
    const light = parseInt(args[0].slice(1), 16)
    const darkColor = args[1] || args[0]

    if (!/^#[0-9a-f]{6}$/i.test(darkColor)) {
      return m.reply('❈ El segundo color no es válido. Usa el formato #RRGGBB.')
    }

    const dark = parseInt(darkColor.slice(1), 16)

    chatThemeSetting = {
      settingTimestampMs: Date.now(),
      solidColor: {
        backgroundLightArgb: (0xFF000000 + light) >>> 0,
        backgroundDarkArgb: (0xFF000000 + dark) >>> 0,
        isDoodleEnabled: true
      }
    }
  } else {
    return m.reply('❈ Tema no válido. Usa *.settheme* para ver los disponibles.')
  }

  try {
    await conn.relayMessage(m.chat, {
      protocolMessage: {
        type: 34,
        chatThemeSetting
      }
    }, {
      additionalAttributes: {
        type: 'media'
      }
    })

    const selected = themes[option]
      ? themeNames[option] || option
      : option.startsWith('#')
        ? 'Color personalizado'
        : 'Tema predeterminado'

    return m.reply(`❈ Solicitud de cambio de tema enviada.\n❈ Selección: *${selected}*\n\nLa aplicación efectiva depende de que WhatsApp acepte el protocolo en ese grupo y en los dispositivos participantes.`)
  } catch {
    return m.reply('❈ No se pudo enviar la solicitud de cambio de tema.')
  }
}

handler.help = ['settheme']
handler.tags = ['group']
handler.command = /^settheme$/i
handler.group = true
handler.admin = true

export default handler

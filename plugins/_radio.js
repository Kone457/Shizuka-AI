
import { createAudioPlayer, createAudioResource, createCallManager, entersState, CallStatus } from 'baileys-voip'
import { generateWAMessageFromContent, proto } from '@whiskeysockets/baileys'
import { spawn, execFileSync } from 'child_process'
import fs from 'fs'
import path from 'path'

let calls = null
const activeCalls = new Map()
const statusMsgs = new Map()
const fifoDir = '/home/container/tmp'
const MAX_REMOTE = 31

const soma = id => `https://ice.somafm.com/${id}`
const stw = id => `https://playerservices.streamtheworld.com/api/livestream-redirect/${id}`
const rp = id => `https://stream.radioparadise.com/${id}`

const stations = {
  los40: { name: 'Los 40', desc: 'Éxitos y pop', url: stw('LOS40.mp3') },
  los40classic: { name: 'Los 40 Classic', desc: 'Clásicos del pop', url: stw('LOS40_CLASSIC.mp3') },
  los40dance: { name: 'Los 40 Dance', desc: 'Dance y electrónica', url: stw('LOS40_DANCE_SC') },
  cadena100: { name: 'Cadena 100', desc: 'Pop y éxitos', url: 'http://cadena100-streamers-mp3.flumotion.com/cope/cadena100.mp3' },
  kissfm: { name: 'Kiss FM', desc: 'Pop y clásicos', url: 'https://kissfm.kissfmradio.cires21.com/kissfm.mp3' },
  europafm: { name: 'Europa FM', desc: 'Éxitos del momento', url: 'https://radio-atres-live.ondacero.es/api/livestream-redirect/EFMAAC.aac' },
  cadenadial: { name: 'Cadena Dial', desc: 'Pop en español', url: stw('CADENADIAL.mp3') },
  paradise: { name: 'Radio Paradise', desc: 'Main Mix, ecléctica', url: 'http://stream-tx1.radioparadise.com/mp3-128' },
  rpmellow: { name: 'RP Mellow Mix', desc: 'Canciones suaves y tranquilas', url: rp('mellow-128') },
  rprock: { name: 'RP Rock Mix', desc: 'Rock variado y con energía', url: rp('rock-128') },
  rpglobal: { name: 'RP Global Mix', desc: 'Música de todo el mundo', url: rp('global-128') },
  bagel: { name: 'BAGeL Radio', desc: 'Rock alternativo', url: soma('bagel') },
  seventies: { name: 'Left Coast 70s', desc: 'Rock suave de los 70', url: soma('seventies') },
  metal: { name: 'Metal Detector', desc: 'Metal', url: soma('metal') },
  indiepop: { name: 'Indie Pop Rocks', desc: 'Indie pop', url: soma('indiepop') },
  groovesalad: { name: 'Groove Salad', desc: 'Chill, ambient y downtempo', url: soma('groovesalad') },
  lush: { name: 'Lush', desc: 'Voces suaves con toque electrónico', url: soma('lush') },
  spacestation: { name: 'Space Station Soma', desc: 'Ambient y electrónica espacial', url: soma('spacestation') },
  deepspaceone: { name: 'Deep Space One', desc: 'Ambient profundo', url: soma('deepspaceone') },
  dronezone: { name: 'Drone Zone', desc: 'Ambient para relajarse', url: soma('dronezone') },
  thetrip: { name: 'The Trip', desc: 'Progressive house y trance', url: soma('thetrip') },
  defcon: { name: 'DEF CON Radio', desc: 'Música para hackear', url: soma('defcon') },
  secretagent: { name: 'Secret Agent', desc: 'Lounge de espías', url: soma('secretagent') },
  u80s: { name: 'Underground 80s', desc: 'New wave y synth de los 80', url: soma('u80s') },
  soul: { name: 'Seven Inch Soul', desc: 'Soul clásico en vinilo', url: soma('7soul') },
  jazz: { name: 'Radio Swiss Jazz', desc: 'Jazz', url: 'http://stream.srg-ssr.ch/m/rsj/mp3_128' },
  classic: { name: 'Radio Swiss Classic', desc: 'Música clásica', url: 'http://stream.srg-ssr.ch/m/rsc_de/mp3_128' }
}

for (const [id, s] of Object.entries(stations)) s.id = id

const categories = [
  { id: 'pop', title: '🎤 Éxitos y Pop', list: ['los40', 'los40classic', 'los40dance', 'cadena100', 'kissfm', 'europafm', 'cadenadial'] },
  { id: 'paradise', title: '🌴 Radio Paradise', list: ['paradise', 'rpmellow', 'rprock', 'rpglobal'] },
  { id: 'rock', title: '🎸 Rock y Alternativa', list: ['bagel', 'seventies', 'metal', 'indiepop'] },
  { id: 'chill', title: '🌙 Chill y Electrónica', list: ['groovesalad', 'lush', 'spacestation', 'deepspaceone', 'dronezone', 'thetrip', 'defcon', 'secretagent'] },
  { id: 'retro', title: '🎷 Retro y Jazz', list: ['u80s', 'soul', 'jazz', 'classic'] }
]

const ui = {
  pick: s => `╭─❍ *RADIO*\n│ 📻 Elige una emisora\n│ 🎼 Todas las categorías disponibles${s ? `\n│ 🎶 Sonando ahora: ${s.name}` : ''}\n╰───────────────`,
  connecting: s => `╭─❍ *RADIO*\n│ 📻 ${s.name}\n│ ⏳ Conectando a la llamada grupal...\n╰───────────────`,
  live: (s, n, p = '.') => `╭─❍ *RADIO EN VIVO*\n│ 📻 ${s.name}\n│ 🎶 Transmisión en directo\n│ 👥 Invitados a la llamada: ${n}\n│ ⚠️ Solo se pueden unir ${MAX_REMOTE + 1} miembros\n│\n│ *${p}radio* para cambiar de emisora\n│ *${p}radiostop* para detenerla\n╰───────────────`,
  same: s => `╭─❍ *RADIO*\n│ ⚠️ ${s.name} ya está sonando\n╰───────────────`,
  notFound: q => `╭─❍ *RADIO*\n│ ⚠️ No encontré la emisora "${q}"\n╰───────────────`,
  busy: '╭─❍ *RADIO*\n│ ⚠️ Ya hay una radio sonando en otro grupo\n│ Intenta de nuevo cuando termine\n╰───────────────',
  stopped: '╭─❍ *RADIO*\n│ ⏹️ La radio fue detenida\n╰───────────────',
  none: '╭─❍ *RADIO*\n│ ⚠️ No hay ninguna radio activa\n╰───────────────',
  onlyGroups: '╭─❍ *RADIO*\n│ ⚠️ Este comando solo funciona en grupos\n╰───────────────',
  ended: '╭─❍ *RADIO*\n│ 📴 La llamada terminó\n╰───────────────',
  streamLost: '╭─❍ *RADIO*\n│ ⚠️ Se perdió la conexión con la emisora\n╰───────────────',
  full: `╭─❍ *LLAMADA LLENA*\n│ ⚠️ Solo se pueden unir ${MAX_REMOTE + 1} miembros a la llamada\n╰───────────────`,
  empty: '╭─❍ *ERROR*\n│ ⚠️ No hay miembros a quienes invitar a la llamada\n╰───────────────',
  timeout: '╭─❍ *ERROR*\n│ ⌛ La llamada no se conectó a tiempo\n│ Intenta de nuevo en unos segundos\n╰───────────────',
  fail: msg => `╭─❍ *ERROR*\n│ ❌ No pude iniciar la radio\n│ ${msg}\n╰───────────────`
}

const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]/g, '')

function findStation(query) {
  const q = norm(query)
  if (!q) return null
  const list = Object.values(stations)
  return list.find(s => s.id === q) ||
    list.find(s => norm(s.name) === q) ||
    list.find(s => norm(s.name).includes(q) || s.id.includes(q)) ||
    null
}

async function show(conn, chat, text, quoted) {
  const key = statusMsgs.get(chat)
  if (key) {
    try {
      await conn.sendMessage(chat, { text, edit: key })
      return
    } catch {}
  }

  const sent = await conn.sendMessage(chat, { text }, quoted ? { quoted } : undefined)
  if (sent?.key) statusMsgs.set(chat, sent.key)
}

async function sendPicker(conn, m, p, active) {
  const sections = categories.map(category => ({
    title: category.title,
    rows: category.list.map(id => ({
      title: stations[id].name,
      description: stations[id].desc,
      id: `${p}radio ${id}`
    }))
  }))

  const buttons = [{
    name: 'single_select',
    buttonParamsJson: JSON.stringify({
      title: '📻 Elegir emisora',
      sections
    })
  }]

  if (active) {
    buttons.push({
      name: 'quick_reply',
      buttonParamsJson: JSON.stringify({
        display_text: '⏹️ Detener radio',
        id: `${p}radiostop`
      })
    })
  }

  const interactiveMessage = proto.Message.InteractiveMessage.create({
    body: proto.Message.InteractiveMessage.Body.create({
      text: ui.pick(active?.station)
    }),
    footer: proto.Message.InteractiveMessage.Footer.create({
      text: '📻 Radio'
    }),
    nativeFlowMessage: proto.Message.InteractiveMessage.NativeFlowMessage.create({
      buttons,
      messageParamsJson: '{}',
      messageVersion: 1
    })
  })

  const generated = generateWAMessageFromContent(
    m.chat,
    { interactiveMessage },
    {
      userJid: conn.user?.id || conn.user?.jid,
      quoted: m
    }
  )

  await conn.relayMessage(m.chat, generated.message, {
    messageId: generated.key.id,
    additionalNodes: [{
      tag: 'biz',
      attrs: {},
      content: [{
        tag: 'interactive',
        attrs: { type: 'native_flow', v: '1' },
        content: [{
          tag: 'native_flow',
          attrs: { v: '9', name: 'mixed' }
        }]
      }]
    }]
  })
}

function getInteractiveId(m) {
  let message = m?.message || m?.msg || m

  for (let i = 0; i < 6 && message; i++) {
    const next = message.ephemeralMessage?.message ||
      message.viewOnceMessage?.message ||
      message.viewOnceMessageV2?.message ||
      message.documentWithCaptionMessage?.message

    if (!next) break
    message = next
  }

  const params = message?.interactiveResponseMessage?.nativeFlowResponseMessage?.paramsJson

  if (params) {
    try {
      const parsed = JSON.parse(params)
      return parsed.id || parsed.selected_id || parsed.row_id || null
    } catch {}
  }

  return message?.listResponseMessage?.singleSelectReply?.selectedRowId ||
    message?.buttonsResponseMessage?.selectedButtonId ||
    null
}

function parseError(e) {
  const text = String(e?.message || e || '').toLowerCase()
  if (/1\.\.=31|31|32|limit|full|too many|capacity/.test(text)) return ui.full
  if (/timeout|timed out/.test(text)) return ui.timeout
  return ui.fail(e?.message || 'Error desconocido')
}

function getCalls(conn) {
  if (!calls) {
    calls = createCallManager(conn)
    calls.on('incoming', async offer => {
      try {
        await offer.reject()
      } catch {}
    })
  }
  return calls
}

function makeFifo() {
  fs.mkdirSync(fifoDir, { recursive: true })
  const fifo = path.join(fifoDir, `radio_${Date.now()}_${Math.random().toString(16).slice(2)}.fifo`)
  try {
    fs.unlinkSync(fifo)
  } catch {}
  execFileSync('mkfifo', [fifo])
  return fifo
}

function spawnCurl(session, station, fifo) {
  const curl = spawn('sh', ['-c', `exec curl -L -sS "${station.url}" > "${fifo}"`])
  curl.on('error', () => {
    if (!session.stopped && !session.switching) session.say(ui.streamLost)
  })
  return curl
}

function stopStream(session) {
  if (session.stopped) return
  session.stopped = true
  try {
    session.curl?.kill('SIGTERM')
  } catch {}
  try {
    session.player?.stop()
  } catch {}
  try {
    fs.unlinkSync(session.fifo)
  } catch {}
}

function changeStation(session, station) {
  session.switching = true
  const oldCurl = session.curl
  const oldFifo = session.fifo
  const fifo = makeFifo()

  session.fifo = fifo
  session.station = station
  session.curl = spawnCurl(session, station, fifo)
  session.player.play(createAudioResource(fifo))

  try {
    oldCurl?.kill('SIGTERM')
  } catch {}

  try {
    fs.unlinkSync(oldFifo)
  } catch {}

  setTimeout(() => {
    session.switching = false
  }, 4000)
}

const clean = j => String(j || '').split('@')[0].split(':')[0]

function pickInvited(meta, sender, botIds) {
  const ids = p => [p.id, p.phoneNumber, p.lid, p.jid].filter(Boolean).map(clean)
  const people = (meta.participants || []).filter(p => !ids(p).some(i => botIds.includes(i)))
  const isSender = p => ids(p).includes(clean(sender))

  return [
    ...people.filter(isSender),
    ...people.filter(p => p.admin && !isSender(p)),
    ...people.filter(p => !p.admin && !isSender(p))
  ].slice(0, MAX_REMOTE).map(p => p.id)
}

const handler = async (m, { conn, command, text, usedPrefix }) => {
  const p = usedPrefix || '.'
  const selectedId = getInteractiveId(m)
  let input = String(selectedId || text || '').trim()

  if (input.startsWith(p)) input = input.slice(p.length)

  const parts = input.split(/\s+/).filter(Boolean)
  let action = command
  let queryText = String(text || '').trim()

  if (parts[0] === 'radio' || parts[0] === 'radiostop') {
    action = parts.shift()
    queryText = parts.join(' ')
  } else if (selectedId) {
    queryText = input
  }

  const say = t => show(conn, m.chat, t, m)

  if (!m.isGroup) return say(ui.onlyGroups)

  if (action === 'radiostop') {
    const current = activeCalls.get(m.chat)
    if (!current) return say(ui.none)

    stopStream(current)
    try {
      current.call.hangup()
    } catch {}

    activeCalls.delete(m.chat)
    return say(ui.stopped)
  }

  if (action !== 'radio') return

  const active = activeCalls.get(m.chat)
  const query = norm(queryText)

  if (!query) return sendPicker(conn, m, p, active)

  const station = findStation(queryText)
  if (!station) {
    await say(ui.notFound(queryText))
    return sendPicker(conn, m, p, active)
  }

  if (active) {
    if (active.station.id === station.id) return say(ui.same(station))

    changeStation(active, station)

    await conn.sendMessage(m.chat, {
      react: { text: '✅', key: m.key }
    })

    return say(ui.live(station, active.invited, p))
  }

  if ([...activeCalls.keys()].some(k => k !== m.chat)) return say(ui.busy)

  let call = null
  let session = null
  let fifo = null
  let ended = false

  try {
    await conn.sendMessage(m.chat, {
      react: { text: '⏳', key: m.key }
    })

    await say(ui.connecting(station))

    fifo = makeFifo()

    const meta = await conn.groupMetadata(m.chat)
    const botIds = [conn.user?.jid, conn.user?.lid, conn.user?.id].filter(Boolean).map(clean)
    const invited = pickInvited(meta, m.sender, botIds)

    if (!invited.length) throw new Error('__empty__')

    call = await getCalls(conn).placeGroupCall(m.chat, {
      video: false,
      participants: invited,
      users: invited,
      jids: invited
    })

    session = {
      call,
      player: null,
      curl: null,
      fifo,
      stopped: false,
      switching: false,
      station,
      invited: invited.length,
      say
    }

    activeCalls.set(m.chat, session)

    call.on('stateChange', (from, to) => {
      if (to.status === CallStatus.Ended) {
        ended = true
        stopStream(session)

        if (activeCalls.get(m.chat) === session) {
          activeCalls.delete(m.chat)
        }

        say(ui.ended)
      }
    })

    await entersState(call, CallStatus.Active, 60000)

    if (ended) throw new Error('La llamada terminó antes de iniciar')

    const player = createAudioPlayer()
    session.player = player
    call.subscribe(player)

    player.on('stateChange', (from, to) => {
      if (to.status === 'idle' && !ended && !session.stopped && !session.switching) {
        ended = true
        stopStream(session)

        if (activeCalls.get(m.chat) === session) {
          activeCalls.delete(m.chat)
        }

        try {
          call.hangup()
        } catch {}

        say(ui.streamLost)
      }
    })

    session.curl = spawnCurl(session, station, fifo)
    player.play(createAudioResource(fifo))

    await conn.sendMessage(m.chat, {
      react: { text: '✅', key: m.key }
    })

    await say(ui.live(station, invited.length, p))
  } catch (e) {
    console.error(e)

    if (session) {
      stopStream(session)
    } else if (fifo) {
      try {
        fs.unlinkSync(fifo)
      } catch {}
    }

    if (call) {
      try {
        call.hangup()
      } catch {}
    }

    activeCalls.delete(m.chat)

    await conn.sendMessage(m.chat, {
      react: { text: '❌', key: m.key }
    })

    return say(e?.message === '__empty__' ? ui.empty : parseError(e))
  }
}

handler.command = ['radio', 'radiostop']
handler.tags = ['tools']
handler.help = ['radio', 'radiostop']
handler.group = true

export default handler

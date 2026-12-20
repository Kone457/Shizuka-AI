
const cleanJid = jid => {
  if (!jid) return ''
  if (typeof jid === 'object') jid = jid.id || jid.jid || jid.phoneNumber || jid.lid || ''
  return String(jid).trim().replace(/:\d+(?=@|$)/g, '')
}

const getConnections = () => [
  globalThis.conn,
  ...(Array.isArray(globalThis.conns) ? globalThis.conns : [])
].filter(Boolean)

const getMappedPN = (conn, lid) => {
  const repository = conn.signalRepository?.lidMapping || conn.authState?.keys?.lidMapping
  if (repository) {
    for (const method of ['getPNForLID', 'getPNForLid']) {
      try {
        const result = repository[method]?.(lid)
        if (result && typeof result.then !== 'function') {
          const pn = cleanJid(result)
          if (pn.endsWith('@s.whatsapp.net')) return pn
        }
      } catch {}
    }
  }

  for (const cache of [
    conn.isLid,
    conn.lidToPnCache,
    globalThis.lidToPnCache
  ]) {
    if (!(cache instanceof Map)) continue
    const pn = cleanJid(cache.get(lid))
    if (pn.endsWith('@s.whatsapp.net')) return pn
  }

  return ''
}

const resolveKnownJid = jid => {
  jid = cleanJid(jid)
  if (!jid) return ''

  for (const conn of getConnections()) {
    if (jid.endsWith('@lid')) {
      const pn = getMappedPN(conn, jid)
      if (pn) return pn
    }

    for (const chat of Object.values(conn.chats || {})) {
      for (const participant of chat?.metadata?.participants || []) {
        const ids = [
          participant?.id,
          participant?.jid,
          participant?.phoneNumber,
          participant?.lid
        ].map(cleanJid).filter(Boolean)

        if (ids.includes(jid)) {
          const pn = ids.find(id => id.endsWith('@s.whatsapp.net'))
          if (pn) return pn
        }
      }
    }
  }

  return jid
}

export const normalizeUserJid = jid => resolveKnownJid(jid)

const mergeUsers = (primary, secondary) => {
  for (const [name, value] of Object.entries(secondary)) {
    if (primary[name] === undefined || primary[name] === null) {
      primary[name] = value
    } else if (
      typeof value === 'number' &&
      Number.isFinite(value) &&
      typeof primary[name] === 'number' &&
      Number.isFinite(primary[name])
    ) {
      primary[name] = Math.max(primary[name], value)
    }
  }
  return primary
}

export const getUserKey = (users, jid) => {
  if (!users || !jid) return null

  const raw = cleanJid(jid)
  const canonical = resolveKnownJid(raw)

  if (users[canonical]) {
    if (raw !== canonical && users[raw] && users[raw] !== users[canonical]) {
      mergeUsers(users[canonical], users[raw])
      delete users[raw]
      globalThis.db?.write?.().catch?.(() => {})
    }
    return canonical
  }

  if (users[raw]) return raw

  for (const key of Object.keys(users)) {
    if (resolveKnownJid(key) === canonical) return key
  }

  return null
}

export const getUser = (users, jid) => {
  const key = getUserKey(users, jid)
  return key ? users[key] : null
}

export const ensureUser = (users, jid, defaults = {}) => {
  if (!users || typeof users !== 'object') {
    throw new TypeError('La base de usuarios no está disponible')
  }

  const raw = cleanJid(jid)
  if (!raw) throw new TypeError('El identificador del usuario no es válido')

  const key = getUserKey(users, raw) || resolveKnownJid(raw)

  if (!users[key]) users[key] = { ...defaults }
  else {
    for (const [name, value] of Object.entries(defaults)) {
      if (users[key][name] === undefined) users[key][name] = value
    }
  }

  return users[key]
}

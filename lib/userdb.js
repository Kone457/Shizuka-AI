const cleanJid = jid => {
  if (!jid) return ''
  if (typeof jid === 'object') jid = jid.id || jid.jid || jid.phoneNumber || jid.lid || ''
  return String(jid).trim().replace(/:\\d+(?=@|$)/g, '')
}

const getConnections = () => [
  globalThis.conn,
  ...(Array.isArray(globalThis.conns) ? globalThis.conns : [])
].filter(Boolean)

const resolveKnownJid = jid => {
  jid = cleanJid(jid)
  if (!jid) return ''
  if (!jid.endsWith('@lid')) {
    for (const conn of getConnections()) {
      const cache = conn.isLid || conn.lidToPnCache || globalThis.lidToPnCache
      if (cache instanceof Map) {
        for (const [lid, pn] of cache) {
          if (cleanJid(pn) === jid && cleanJid(lid).endsWith('@lid')) return cleanJid(pn)
        }
      }
      for (const chat of Object.values(conn.chats || {})) {
        const participants = chat?.metadata?.participants || []
        for (const participant of participants) {
          const ids = [participant?.id, participant?.jid, participant?.phoneNumber, participant?.lid].map(cleanJid)
          if (ids.includes(jid)) {
            const pn = ids.find(id => id.endsWith('@s.whatsapp.net'))
            if (pn) return pn
          }
        }
      }
    }
    return jid
  }

  for (const conn of getConnections()) {
    for (const cache of [conn.isLid, conn.lidToPnCache, globalThis.lidToPnCache]) {
      const pn = cache instanceof Map ? cache.get(jid) : null
      if (cleanJid(pn).endsWith('@s.whatsapp.net')) return cleanJid(pn)
    }
    for (const chat of Object.values(conn.chats || {})) {
      const participants = chat?.metadata?.participants || []
      for (const participant of participants) {
        const ids = [participant?.id, participant?.jid, participant?.phoneNumber, participant?.lid].map(cleanJid)
        if (ids.includes(jid)) {
          const pn = ids.find(id => id.endsWith('@s.whatsapp.net'))
          if (pn) return pn
        }
      }
    }
  }
  return jid
}

export const normalizeUserJid = jid => cleanJid(jid)

export const getUserKey = (users, jid) => {
  if (!users || !jid) return null
  const raw = cleanJid(jid)
  const canonical = resolveKnownJid(raw)

  if (users[canonical]) {
    if (raw !== canonical && users[raw] && users[raw] !== users[canonical]) {
      const primary = users[canonical]
      const alias = users[raw]
      for (const [name, value] of Object.entries(alias)) {
        if (primary[name] === undefined || primary[name] === null) primary[name] = value
        else if (typeof value === 'number' && Number.isFinite(value)) {
          primary[name] = typeof primary[name] === 'number' ? Math.max(primary[name], value) : value
        }
      }
      delete users[raw]
      globalThis.db?.write?.().catch?.(() => {})
    }
    return canonical
  }

  if (users[raw]) return raw

  for (const key of Object.keys(users)) {
    if (cleanJid(key) === canonical || resolveKnownJid(key) === canonical) return key
  }
  return null
}

export const getUser = (users, jid) => {
  const key = getUserKey(users, jid)
  return key ? users[key] : null
}

export const ensureUser = (users, jid, defaults = {}) => {
  if (!users || typeof users !== 'object') throw new TypeError('La base de usuarios no está disponible')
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

export const normalizeUserJid = jid => {
  if (!jid) return ''
  const value = String(jid).replace(/:\d+(?=@|$)/g, '')
  if (value.includes('@')) return value
  return `${value}@s.whatsapp.net`
}

const sameIdentity = (a, b) => {
  const left = normalizeUserJid(a)
  const right = normalizeUserJid(b)
  if (!left || !right) return false
  if (left === right) return true
  if (left.endsWith('@s.whatsapp.net') && right.endsWith('@s.whatsapp.net')) return left.split('@')[0] === right.split('@')[0]
  return false
}

export const getUserKey = (users, jid) => {
  if (!users || !jid) return null
  const normalized = normalizeUserJid(jid)
  if (users[jid] && typeof users[jid] === 'object') return jid
  if (users[normalized] && typeof users[normalized] === 'object') return normalized
  return Object.keys(users).find(key => users[key] && typeof users[key] === 'object' && sameIdentity(key, normalized)) || null
}

export const getUser = (users, jid) => {
  const key = getUserKey(users, jid)
  return key ? users[key] : null
}

export const ensureUser = (users, jid, defaults = {}) => {
  if (!users || !jid) return null
  const key = getUserKey(users, jid) || normalizeUserJid(jid)
  if (!users[key] || typeof users[key] !== 'object') users[key] = { ...defaults }
  else for (const [field, value] of Object.entries(defaults)) if (users[key][field] == null) users[key][field] = value
  return users[key]
}

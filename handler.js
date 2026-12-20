import { smsg } from './lib/simple.js'
import { format } from 'util'
import { fileURLToPath } from 'url'
import path, { join } from 'path'
import fs from 'fs'
import chalk from 'chalk'
import fetch from 'node-fetch'
import ws from 'ws'

const isNumber = x => typeof x === 'number' && !isNaN(x)
const testRegex = (regex, value) => {
    if (!(regex instanceof RegExp)) return false
    regex.lastIndex = 0
    const result = regex.test(value)
    regex.lastIndex = 0
    return result
}
const escapeRegex = str => String(str).replace(/[|\\{}()[\]^$+*?.]/g, '\\$&')
const cleanDeviceSuffix = jid => typeof jid === 'string' ? jid.replace(/:\d+(?=@|$)/g, '') : jid
const normalizeNum = jid => {
    if (!jid) return ''
    if (typeof jid === 'object') jid = jid.jid || jid.id || jid.phoneNumber || jid.lid || ''
    return String(cleanDeviceSuffix(String(jid))).split('@')[0]
}
const normalizeJid = jid => {
    if (!jid) return ''
    if (typeof jid === 'object') jid = jid.jid || jid.id || jid.phoneNumber || jid.lid || ''
    const value = cleanDeviceSuffix(String(jid))
    if (value.includes('@')) return value
    return `${value}@s.whatsapp.net`
}
const isPnJid = jid => typeof jid === 'string' && jid.endsWith('@s.whatsapp.net')
const isLidJid = jid => typeof jid === 'string' && jid.endsWith('@lid')
const sameNum = (a, b) => {
    if (!a || !b) return false
    return normalizeNum(a) === normalizeNum(b)
}
const findParticipant = (participants = [], jid) => {
    if (!jid || !participants?.length) return null
    return participants.find(p => sameNum(p.id, jid) || sameNum(p.lid, jid) || sameNum(p.phoneNumber, jid) || sameNum(p.jid, jid))
}
const resolvePhoneJid = (senderJid, participants = []) => {
    if (!senderJid) return null
    if (typeof senderJid === 'object') senderJid = senderJid.jid || senderJid.id || senderJid.phoneNumber || senderJid.lid || ''
    if (!senderJid) return null
    if (isPnJid(senderJid)) return cleanDeviceSuffix(senderJid)
    if (isLidJid(senderJid)) {
        const p = findParticipant(participants, senderJid)
        if (p?.phoneNumber && isPnJid(p.phoneNumber)) return cleanDeviceSuffix(p.phoneNumber)
        if (p?.id && isPnJid(p.id)) return cleanDeviceSuffix(p.id)
        if (p?.jid && isPnJid(p.jid)) return cleanDeviceSuffix(p.jid)
    }
    return cleanDeviceSuffix(String(senderJid))
}
const getOwnerJids = () => {
    const owners = globalThis.owner || []
    return owners.map(owner => {
        const number = Array.isArray(owner) ? owner[0] : owner
        if (!number) return null
        const clean = String(number).replace(/[^0-9]/g, '')
        return clean ? `${clean}@s.whatsapp.net` : null
    }).filter(Boolean)
}
const isOwnerNumber = (sender, conn) => {
    if (!sender) return false
    const senderNum = normalizeNum(sender)
    if (sameNum(sender, conn?.user?.jid)) return true
    if (sameNum(sender, conn?.user?.id)) return true
    return getOwnerJids().some(ownerJid => normalizeNum(ownerJid) === senderNum)
}
const getCommandMatch = (pluginPrefix, text) => {
    if (pluginPrefix instanceof RegExp) {
        pluginPrefix.lastIndex = 0
        const match = pluginPrefix.exec(text)
        pluginPrefix.lastIndex = 0
        return match ? [match, pluginPrefix] : null
    }
    if (Array.isArray(pluginPrefix)) {
        for (const prefix of pluginPrefix) {
            const regex = prefix instanceof RegExp ? prefix : new RegExp(escapeRegex(prefix), 'i')
            regex.lastIndex = 0
            const match = regex.exec(text)
            regex.lastIndex = 0
            if (match) return [match, regex]
        }
        return null
    }
    if (typeof pluginPrefix === 'string') {
        const regex = new RegExp(escapeRegex(pluginPrefix), 'i')
        const match = regex.exec(text)
        return match ? [match, regex] : null
    }
    return null
}
const WILDCARD_PROBES = ['zqxjkwvy', 'qwxzjkvbn', 'xkcdqzjw']
const commandExists = (plugins, text, cmd) => {
    for (const plugin of Object.values(plugins || {})) {
        if (!plugin || plugin.disabled || !plugin.command) continue
        let current = cmd
        const hasCustom = !!plugin.customPrefix
        if (hasCustom) {
            const pm = getCommandMatch(plugin.customPrefix, text)
            if (!pm || pm[0].index !== 0) continue
            current = text.slice((pm[0][0] || '').length).trim().split(/\s+/)[0].toLowerCase()
        }
        for (const entry of [].concat(plugin.command)) {
            if (entry instanceof RegExp) {
                const wildcard = WILDCARD_PROBES.some(probe => testRegex(entry, probe))
                if ((hasCustom || !wildcard) && testRegex(entry, current)) return true
            } else if (typeof entry === 'string' && entry.toLowerCase() === current) {
                return true
            }
        }
    }
    return false
}
const resolveMentionValue = (value, participants = []) => {
    if (!value) return null
    if (typeof value === 'object') value = value.jid || value.id || value.phoneNumber || value.lid || value.participant || ''
    if (!value) return null
    value = cleanDeviceSuffix(String(value))
    if (isPnJid(value)) return value
    if (isLidJid(value)) {
        const resolved = resolvePhoneJid(value, participants)
        return resolved || value
    }
    return value.includes('@') ? value : `${value}@s.whatsapp.net`
}
const resolveMentions = (mentions = [], participants = []) => {
    if (!Array.isArray(mentions)) return []
    return mentions.map(jid => resolveMentionValue(jid, participants)).filter(Boolean)
}
const getNativeFlowSelection = message => {
    let current = message?.message || message?.msg || message
    for (let i = 0; i < 10 && current; i++) {
        const response = current.interactiveResponseMessage?.nativeFlowResponseMessage
        if (response?.paramsJson) {
            try {
                const data = typeof response.paramsJson === 'string'
                    ? JSON.parse(response.paramsJson)
                    : response.paramsJson
                const id = data?.id || data?.selected_id || data?.selectedId || data?.row_id || data?.selected_row_id
                if (typeof id === 'string' && id.trim()) return id.trim()
            } catch {}
        }
        const next = current.ephemeralMessage?.message ||
            current.viewOnceMessage?.message ||
            current.viewOnceMessageV2?.message ||
            current.viewOnceMessageV2Extension?.message ||
            current.documentWithCaptionMessage?.message
        if (!next) break
        current = next
    }
    return null
}
const ensureUserData = (users, jid, pushName = '') => {
    if (!jid) return null
    let user = users[jid]
    if (!user || typeof user !== 'object') {
        user = users[jid] = {
            name: pushName || '',
            chocolates: 0,
            coin: 0,
            bank: 0,
            exp: 0,
            usedcommands: 0,
            level: 0,
            streak: 0,
            lastDaily: 0,
            lastDailyGlobal: 0,
            banned: false
        }
    }
    if (!('name' in user)) user.name = pushName || ''
    if (!('chocolates' in user)) user.chocolates = 0
    if (!('coin' in user)) user.coin = 0
    if (!('bank' in user)) user.bank = 0
    if (!('exp' in user)) user.exp = 0
    if (!('usedcommands' in user)) user.usedcommands = 0
    if (!('level' in user)) user.level = 0
    if (!('streak' in user)) user.streak = 0
    if (!('lastDaily' in user)) user.lastDaily = 0
    if (!('lastDailyGlobal' in user)) user.lastDailyGlobal = 0
    if (!('banned' in user)) user.banned = false
    if (!Number.isFinite(Number(user.coin))) user.coin = 0
    if (!Number.isFinite(Number(user.bank))) user.bank = 0
    if (!Number.isFinite(Number(user.exp))) user.exp = 0
    if (!Number.isFinite(Number(user.level))) user.level = 0
    if (!Number.isFinite(Number(user.chocolates))) user.chocolates = 0
    return user
}
const resolveDatabaseUser = (users, jid, aliases = [], pushName = '') => {
    if (!users || !jid) return ensureUserData(users, jid, pushName)
    const canonical = normalizeJid(jid)
    const keys = [...new Set([canonical, jid, ...aliases].filter(Boolean).map(key => cleanDeviceSuffix(String(key))))]
    let user = null
    for (const key of keys) {
        if (users[key] && typeof users[key] === 'object') {
            user = users[key]
            break
        }
    }
    if (!user) {
        const pnKeys = keys.filter(key => isPnJid(key)).map(normalizeNum)
        const matchingKeys = Object.keys(users).filter(key => isPnJid(key) && pnKeys.includes(normalizeNum(key)))
        keys.push(...matchingKeys)
        if (matchingKeys.length) user = users[matchingKeys[0]]
    } else {
        const pnKeys = keys.filter(key => isPnJid(key)).map(normalizeNum)
        keys.push(...Object.keys(users).filter(key => isPnJid(key) && pnKeys.includes(normalizeNum(key))))
    }
    if (!user) user = {}
    const duplicates = keys.filter(key => users[key] && typeof users[key] === 'object' && users[key] !== user)
    for (const key of duplicates) {
        const duplicate = users[key]
        for (const [field, value] of Object.entries(duplicate)) {
            if (user[field] == null || user[field] === '') user[field] = value
            else if (['coin', 'bank', 'exp', 'chocolates'].includes(field)) user[field] = Math.max(Number(user[field]) || 0, Number(value) || 0)
        }
        delete users[key]
    }
    for (const key of Object.keys(users)) {
        if (key !== canonical && users[key] === user && keys.includes(key)) delete users[key]
    }
    users[canonical] = user
    return ensureUserData(users, canonical, pushName)
}

export async function handler(chatUpdate) {
    if (!chatUpdate?.messages?.length) return
    this.uptime ??= Date.now()
    this._activeHandlers ??= new Set()
    try {
        this.pushMessage(chatUpdate.messages).catch(() => {})
    } catch {}
    const task = processMessage.call(this, chatUpdate)
    this._activeHandlers.add(task)
    task.catch(() => {}).finally(() => {
        this._activeHandlers.delete(task)
    })
}
async function processMessage(chatUpdate) {
    let m = chatUpdate.messages[chatUpdate.messages.length - 1]
    if (!m) return
    try {
        if (globalThis.db?.data == null) await globalThis.loadDatabase()
    } catch {
        return
    }
    const originalMessage = m
    try {
        m = smsg(this, m) || m
    } catch {
        return
    }
    if (!m) return
    const selectedButton = getNativeFlowSelection(originalMessage) || getNativeFlowSelection(m)
    if (selectedButton) {
        const prefixValue = this.prefix || globalThis.prefix || '.'
        const prefix = Array.isArray(prefixValue) ? prefixValue.find(value => typeof value === 'string') || '.' : typeof prefixValue === 'string' ? prefixValue : '.'
        const selected = selectedButton.trim()
        m.text = /^(radio|radiostop)(\s|$)/i.test(selected)
            ? `${prefix}${selected}`
            : selected.startsWith(prefix)
                ? selected
                : `${prefix}radio ${selected}`
    }
    m.exp = 0
    if (typeof m.text !== 'string') m.text = ''
    let groupMetadata = {}
    if (m.isGroup) {
        try {
            let md = await this.getGroup(m.chat)
            const knows = data => (data?.participants || []).some(p =>
                [m.sender, m.senderLid, m.senderPn].some(j =>
                    j && (sameNum(p.id, j) || sameNum(p.lid, j) || sameNum(p.phoneNumber, j) || sameNum(p.jid, j))
                )
            )
            if (md && !m.fromMe && !knows(md)) md = (await this.getGroup(m.chat, true)) || md
            groupMetadata = { ...(md || this.chats?.[m.chat]?.metadata || {}) }
        } catch {
            groupMetadata = {}
        }
    }
    let participants = m.isGroup ? (groupMetadata.participants || []) : []
    if (m.isGroup && participants.length) {
        try {
            if (Array.isArray(m.mentionedJid)) m.mentionedJid = resolveMentions(m.mentionedJid, participants)
            if (m.quoted?.sender) {
                const quotedSender = resolveMentionValue(m.quoted.sender, participants)
                if (quotedSender && quotedSender !== m.quoted.sender) {
                    if (isLidJid(m.quoted.sender)) m.quoted.senderLid = m.quoted.sender
                    m.quoted.senderPn = quotedSender
                    m.quoted.sender = quotedSender
                }
            }
        } catch {}
    }
    if (m.isGroup && isLidJid(m.sender) && participants.length) {
        try {
            const originalSender = m.sender
            const resolved = resolvePhoneJid(originalSender, participants)
            if (resolved && resolved !== originalSender) {
                m.senderLid = originalSender
                m.senderPn = resolved
                m.sender = resolved
            }
        } catch {}
    }
    if (m.isGroup && isLidJid(m.sender)) {
        try {
            const pn = await this.getJid(m.sender)
            if (isPnJid(pn)) {
                m.senderLid = m.senderLid || m.sender
                m.senderPn = pn
                m.sender = pn
            }
        } catch {}
    }
    try {
        globalThis.db.data.users ??= {}
        globalThis.db.data.chats ??= {}
        globalThis.db.data.settings ??= {}
    } catch {
        return
    }
    const users = globalThis.db.data.users
    let user
    try {
        user = resolveDatabaseUser(users, m.sender, [m.senderPn, m.senderLid], m.pushName || m.name || '')
        const targetJids = [...(Array.isArray(m.mentionedJid) ? m.mentionedJid : []), m.quoted?.sender].filter(Boolean)
        for (const targetJid of new Set(targetJids)) {
            const participant = findParticipant(participants, targetJid)
            const targetPn = resolvePhoneJid(targetJid, participants)
            const targetKey = isPnJid(targetPn) ? targetPn : targetJid
            const aliases = participant ? [participant.id, participant.jid, participant.phoneNumber, participant.lid, targetJid] : [targetJid]
            const targetName = participant?.notify || participant?.name || participant?.verifiedName || ''
            resolveDatabaseUser(users, targetKey, aliases, targetName)
        }
    } catch {
        return
    }
    let chat = globalThis.db.data.chats[m.chat]
    if (!chat || typeof chat !== 'object') {
        chat = globalThis.db.data.chats[m.chat] = {
            sWelcome: '',
            sBye: '',
            welcome: true,
            nsfw: false,
            gacha: true,
            alerts: true,
            adminonly: false,
            antilinks: true,
            antiLink: true,
            antichannel: true,
            notprefix: false,
            bannedGrupo: false,
            economy: true,
            rpg: true,
            level: false,
            reaction: false,
            antiprivado: true,
            expired: 0
        }
    } else {
        if (!('sWelcome' in chat)) chat.sWelcome = ''
        if (!('sBye' in chat)) chat.sBye = ''
        if (!('welcome' in chat)) chat.welcome = true
        if (!('nsfw' in chat)) chat.nsfw = false
        if (!('gacha' in chat)) chat.gacha = true
        if (!('alerts' in chat)) chat.alerts = true
        if (!('adminonly' in chat)) chat.adminonly = false
        if (!('antilinks' in chat)) chat.antilinks = true
        if (!('antiLink' in chat)) chat.antiLink = chat.antilinks
        if (!('antichannel' in chat)) chat.antichannel = true
        if (!('notprefix' in chat)) chat.notprefix = false
        if (!('bannedGrupo' in chat)) chat.bannedGrupo = false
        if (!('economy' in chat)) chat.economy = true
        if (!('rpg' in chat)) chat.rpg = chat.economy
        if (!('level' in chat)) chat.level = false
        if (!('reaction' in chat)) chat.reaction = false
        if (!('antiprivado' in chat)) chat.antiprivado = true
        if (!isNumber(chat.expired)) chat.expired = 0
    }
    const jid = this.user?.jid
    let setting = globalThis.db.data.settings[jid]
    if (!setting || typeof setting !== 'object') {
        setting = globalThis.db.data.settings[jid] = {
            self: false,
            botcommando: 0,
            config: {
                botname: '',
                namebot: '',
                banner: '',
                banner2: '',
                icon: '',
                currency: '',
                wm: '',
                packname: ''
            },
            jadibotmd: true
        }
    } else {
        if (!('self' in setting)) setting.self = false
        if (!('botcommando' in setting)) setting.botcommando = 0
        if (!('jadibotmd' in setting)) setting.jadibotmd = false
        if (!('config' in setting)) setting.config = {}
        const cfg = setting.config
        if (!('botname' in cfg)) cfg.botname = ''
        if (!('namebot' in cfg)) cfg.namebot = ''
        if (!('banner' in cfg)) cfg.banner = ''
        if (!('banner2' in cfg)) cfg.banner2 = ''
        if (!('icon' in cfg)) cfg.icon = ''
        if (!('currency' in cfg)) cfg.currency = ''
        if (!('wm' in cfg)) cfg.wm = ''
        if (!('packname' in cfg)) cfg.packname = ''
    }
    const opts = globalThis.opts || {}
    const isOwner = isOwnerNumber(m.sender, this)
    const isMods = isOwner
    if (m.isBaileys) return
    if (user?.banned && !isOwner) return
    if (!m.isGroup && chat?.antiprivado !== false && !isOwner) return
    if (m.isGroup && chat?.primaryBot) {
        const texto = (m.text || '').trim().toLowerCase()
        const esComandoDelPrimary = texto.startsWith('.delprimary') || texto.startsWith('#delprimary')
        if (!esComandoDelPrimary && this.user.jid !== chat.primaryBot) return
    }
    m.exp += Math.ceil(Math.random() * 10)
    if (m.pushName && m.sender) {
        if (!this.contacts) this.contacts = {}
        const cleanSender = String(m.sender).split(':')[0].trim()
        if (cleanSender) {
            if (!this.contacts[cleanSender]) this.contacts[cleanSender] = {}
            if (!this.contacts[cleanSender].notify) this.contacts[cleanSender].notify = m.pushName
            if (!this.contacts[cleanSender].name) this.contacts[cleanSender].name = m.pushName
        }
        const num = cleanSender.split('@')[0]
        if (num) {
            const numJid = `${num}@s.whatsapp.net`
            if (!this.contacts[numJid]) this.contacts[numJid] = {}
            if (!this.contacts[numJid].notify) this.contacts[numJid].notify = m.pushName
            if (!this.contacts[numJid].name) this.contacts[numJid].name = m.pushName
        }
        if (m.senderLid) {
            const cleanLid = String(m.senderLid).split(':')[0].trim()
            if (cleanLid) {
                if (!this.contacts[cleanLid]) this.contacts[cleanLid] = {}
                if (!this.contacts[cleanLid].notify) this.contacts[cleanLid].notify = m.pushName
                if (!this.contacts[cleanLid].name) this.contacts[cleanLid].name = m.pushName
            }
        }
    }
    const decodeJidSafe = jid => {
        try {
            return this.decodeJid(jid)
        } catch {
            return jid
        }
    }
    const senderNumber = normalizeNum(m.sender)
    const botJid = this.user?.jid
    const botNumber = normalizeNum(botJid)
    const botIdNumber = normalizeNum(this.user?.id)
    const botLidNumber = normalizeNum(this.user?.lid)
    let userGroup, botGroup, isRAdmin, isAdmin, isBotAdmin
    const computeRoles = () => {
        userGroup = (m.isGroup ? (findParticipant(participants, m.sender) || (m.senderLid && findParticipant(participants, m.senderLid)) || participants.find(u => decodeJidSafe(u.jid) === m.sender || normalizeNum(u.id) === senderNumber || normalizeNum(u.lid) === senderNumber || normalizeNum(u.phoneNumber) === senderNumber)) : {}) || {}
        botGroup = m.isGroup ? (findParticipant(participants, botJid) || findParticipant(participants, this.user?.id) || findParticipant(participants, this.user?.lid) || participants.find(u => [u.id, u.jid, u.lid, u.phoneNumber].filter(Boolean).some(id => [botNumber, botIdNumber, botLidNumber].includes(normalizeNum(id))))) : null
        isRAdmin = userGroup?.admin === 'superadmin'
        isAdmin = isRAdmin || userGroup?.admin === 'admin'
        isBotAdmin = !!botGroup?.admin
    }
    computeRoles()
    let rolesRefreshed = false
    const ___dirname = path.join(path.dirname(fileURLToPath(import.meta.url)), './plugins')
    const plugins = globalThis.plugins || {}
    for (const name of Object.keys(plugins)) {
        const plugin = plugins[name]
        if (!plugin || plugin.disabled) continue
        const __filename = join(___dirname, name)
        if (typeof plugin.all === 'function') {
            try {
                await plugin.all.call(this, m, { chatUpdate, ___dirname, __filename, user, chat, setting })
            } catch {}
        }
        if (!opts?.restrict && plugin.tags?.includes('admin')) continue
        let pluginPrefix = plugin.customPrefix || this.prefix || globalThis.prefix
        if (chat?.notprefix && !plugin.customPrefix) {
            if (Array.isArray(pluginPrefix)) {
                pluginPrefix = pluginPrefix.map(prefix => {
                    let src = prefix instanceof RegExp ? prefix.source : escapeRegex(prefix)
                    if (src.startsWith('^')) src = src.slice(1)
                    return new RegExp(`^(${src})?`, 'i')
                })
            } else {
                let src = pluginPrefix instanceof RegExp ? pluginPrefix.source : escapeRegex(pluginPrefix)
                if (src.startsWith('^')) src = src.slice(1)
                pluginPrefix = new RegExp(`^(${src})?`, 'i')
            }
        }
        const matchData = getCommandMatch(pluginPrefix, m.text)
        if (typeof plugin.before === 'function') {
            try {
                const beforeResult = await plugin.before.call(this, m, {
                    match: matchData,
                    conn: this,
                    participants,
                    groupMetadata,
                    isOwner,
                    isRAdmin,
                    isAdmin,
                    isBotAdmin,
                    chatUpdate,
                    ___dirname,
                    __filename,
                    user,
                    chat,
                    setting
                })
                if (beforeResult) continue
            } catch {}
        }
        if (typeof plugin !== 'function') continue
        if (!matchData) continue
        const match = matchData
        if (!match[0]) continue
        const usedPrefix = match[0][0] || ''
        const noPrefix = m.text.slice(usedPrefix.length)
        const parts = noPrefix.trim().split(/\s+/).filter(Boolean)
        let command = (parts.shift() || '').toLowerCase()
        const args = parts
        const _args = [...args]
        const text = args.join(' ')
        const isAccept = plugin.command instanceof RegExp ? testRegex(plugin.command, command) : Array.isArray(plugin.command) ? plugin.command.some(cmd => cmd instanceof RegExp ? testRegex(cmd, command) : cmd === command) : typeof plugin.command === 'string' ? plugin.command === command : false
        if (!isAccept) continue
        const isSubBot = this.isInit === true || this.botConfig?.isMainBot === false
        const isDownloadPlugin = Array.isArray(plugin.tags)
            ? plugin.tags.some(tag => String(tag).toLowerCase() === 'descargas')
            : String(plugin.tags || '').toLowerCase() === 'descargas'
        if (isSubBot && isDownloadPlugin) {
            await m.reply('✿ Estos comandos no están disponibles en subbots.')
            continue
        }
        if (setting.self && !isOwner) continue
        setting.botcommando = (Number(setting.botcommando) || 0) + 1
        user.usedcommands = (Number(user.usedcommands) || 0) + 1
        m.plugin = name
        m.command = command
        const allowedWhenOff = ['bot']
        if (chat?.bannedGrupo && !isOwner && !allowedWhenOff.includes(command)) continue
        if (!m.isGroup && chat?.antiprivado !== false && !isOwner) continue
        if (!m.chat?.endsWith('g.us') && !isOwner) continue
        if (m.isGroup && !rolesRefreshed && ((plugin.admin && !isAdmin) || (plugin.botAdmin && !isBotAdmin) || (chat?.adminonly && !isOwner && !isAdmin))) {
            rolesRefreshed = true
            const md = await this.getGroup(m.chat, true).catch(() => null)
            if (md?.participants?.length) {
                groupMetadata = { ...md }
                participants = groupMetadata.participants || []
                computeRoles()
            }
        }
        const adminMode = chat?.adminonly || false
        const wa = plugin.botAdmin || plugin.admin || plugin.group || command
        if (adminMode && !isOwner && m.isGroup && !isAdmin && wa) continue
        const fail = plugin.fail || globalThis.dfail
        if (plugin.nsfw && !chat.nsfw && m.isGroup) {
            try {
                await fail?.('nsfw', m, this)
            } catch {}
            continue
        }
        if (plugin.gacha && !chat.gacha && m.isGroup) {
            try {
                await fail?.('gacha', m, this)
            } catch {}
            continue
        }
        if (plugin.restrict && !opts?.restrict) {
            try {
                await fail?.('restrict', m, this)
            } catch {}
            continue
        }
        if (plugin.owner && !isOwner) {
            try {
                await fail?.('owner', m, this)
            } catch {}
            continue
        }
        if (plugin.botAdmin && !isBotAdmin) {
            try {
                await fail?.('botAdmin', m, this)
            } catch {}
            continue
        }
        if (plugin.admin && !isAdmin) {
            try {
                await fail?.('admin', m, this)
            } catch {}
            continue
        }
        m.isCommand = true
        m.exp += plugin.exp ? parseInt(plugin.exp) || 0 : 10
        const extra = {
            match,
            usedPrefix,
            noPrefix,
            _args,
            args,
            command,
            text,
            conn: this,
            participants,
            groupMetadata,
            user,
            chat,
            setting,
            isOwner,
            isRAdmin,
            isAdmin,
            isBotAdmin,
            chatUpdate,
            ___dirname,
            __filename
        }
        try {
            await plugin.call(this, m, extra)
        } catch (err) {
            m.error = err
        } finally {
            if (typeof plugin.after === 'function') {
                try {
                    await plugin.after.call(this, m, extra)
                } catch {}
            }
            try {
                if (globalThis.db?.data) {
                    globalThis.__databaseWriteQueue = (globalThis.__databaseWriteQueue || Promise.resolve()).then(() => globalThis.db.write()).catch(() => {})
                    await globalThis.__databaseWriteQueue
                }
            } catch {}
        }
    }
    if (m.isGroup && m.text && !m.fromMe && !m.isCommand && chat?.aiChat === true && !(setting?.self && !isOwner) && !chat?.bannedGrupo && typeof globalThis.askAI === 'function') {
        try {
            const raw = m.text.trim()
            if (raw && !/^[\/!#.$%&?+\-*,;:]/.test(raw)) {
                const botNums = [
                    normalizeNum(this.user?.jid),
                    normalizeNum(this.user?.id),
                    normalizeNum(this.user?.lid)
                ].filter(Boolean)
                const mentioned = (Array.isArray(m.mentionedJid) ? m.mentionedJid : []).some(j => botNums.includes(normalizeNum(j)))
                const quotedBot = !!m.quoted && (m.quoted.fromMe || botNums.includes(normalizeNum(m.quoted.sender)))
                if (mentioned || quotedBot) {
                    const aiText = raw.replace(/@\d+/g, '').trim() || 'Hola'
                    globalThis.askAI(m, this, aiText, true).catch(() => {})
                }
            }
        } catch {}
    }
    if (m.isGroup && m.text) {
        try {
            const basePrefix = this.prefix || globalThis.prefix
            const pm = getCommandMatch(basePrefix, m.text)
            const used = pm?.[0]?.index === 0 ? (pm[0][0] || '') : ''
            if (used) {
                const cmd = m.text.slice(used.length).trim().split(/\s+/)[0].toLowerCase()
                const blocked =
                    (chat?.adminonly && !isOwner && !isAdmin) ||
                    (setting?.self && !isOwner) ||
                    (chat?.bannedGrupo && !isOwner)
                if (cmd && cmd !== 'mute' && /^[a-z0-9áéíóúñ_-]+$/i.test(cmd) && !blocked) {
                    if (!commandExists(globalThis.plugins, m.text, cmd)) {
                        await m.reply(`《✧》 El comando *${used}${cmd}* no existe.\n _Para ver los comandos disponibles._\n> ✰ ~Usa~ *${used}menu*. `)
                    }
                }
            }
        } catch {}
    }
    try {
        if (m?.sender) {
            const dbUser = globalThis.db?.data?.users?.[m.sender]
            if (dbUser) dbUser.exp = (Number(dbUser.exp) || 0) + (Number(m.exp) || 0)
        }
    } catch {}
    try {
        if (!opts?.noprint && m) {
            const print = (await import('./lib/print.js')).default
            if (typeof print === 'function') await print(m, this)
        }
    } catch {}
}
global.dfail = (type, m, conn) => {
    const command = m?.command || ''
    const msg = {
        owner: `✿ El comando *${command}* solo puede ser ejecutado por mi Creador.`,
        mods: `✿ El comando *${command}* solo puede ser ejecutado por los mods.`,
        admin: `✿ El comando *${command}* solo puede ser ejecutado por los admins del Grupo.`,
        botAdmin: `✿ Para usar el comando *${command}* debo ser admin del Grupo.`,
        nsfw: `✿ Los comandos *NSFW* están desáctívados.\n> Un admin puede activarlo con:\n> *.on nsfw*`,
        gacha: `✿ Los comandos *Gacha* están desáctívados.\n> Un admin puede activarlo con:\n> *.on gacha*`,
        restrict: `✿ *_Esta característica está -deshabilitada-_*`
    }[type]
    if (!msg || !m) return
    try {
        return m.reply(msg)
    } catch {}
}
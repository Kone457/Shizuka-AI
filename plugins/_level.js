import fs from 'fs';
import { createCanvas, loadImage, GlobalFonts } from '@napi-rs/canvas';
import { canLevelUp, xpRange } from '../lib/levelling.js';

const BG_URL = 'https://files.evogb.win/ChAkmb.jpg';
const DEFAULT_AVATAR = 'https://project-sxl.vercel.app/files/0b1ac71e42ed.jpg';

const fontCandidates = [
    './node_modules/dejavu-fonts-ttf/ttf/DejaVuSans-Bold.ttf',
    './src/fonts/font.ttf',
    '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',
    '/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf'
];

let FONT = 'sans-serif';
for (const p of fontCandidates) {
    try {
        if (fs.existsSync(p) && GlobalFonts.registerFromPath(p, 'LevelFont')) {
            FONT = 'LevelFont';
            break;
        }
    } catch {}
}

async function fetchBuffer(url) {
    const res = await fetch(url, { signal: AbortSignal.timeout(15000) });
    if (!res.ok) throw new Error(res.status);
    return Buffer.from(await res.arrayBuffer());
}

function rr(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
}

function fit(ctx, text, maxWidth, size, weight = 'bold') {
    let s = size;
    ctx.font = `${weight} ${s}px ${FONT}`;
    while (ctx.measureText(text).width > maxWidth && s > 14) {
        s -= 2;
        ctx.font = `${weight} ${s}px ${FONT}`;
    }
    return s;
}

function cover(ctx, img, w, h) {
    const ratio = Math.max(w / img.width, h / img.height);
    const nw = img.width * ratio;
    const nh = img.height * ratio;
    ctx.drawImage(img, (w - nw) / 2, (h - nh) / 2, nw, nh);
}

async function buildCard({ name, avatar, from, to, current, total, percent }) {
    const W = 1000;
    const H = 420;
    const canvas = createCanvas(W, H);
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#0b0f1a';
    ctx.fillRect(0, 0, W, H);

    try {
        const bg = await loadImage(await fetchBuffer(BG_URL));
        ctx.save();
        ctx.filter = 'blur(6px)';
        cover(ctx, bg, W, H);
        ctx.restore();
    } catch {}

    const overlay = ctx.createLinearGradient(0, 0, W, H);
    overlay.addColorStop(0, 'rgba(8, 12, 28, 0.88)');
    overlay.addColorStop(1, 'rgba(10, 40, 30, 0.80)');
    ctx.fillStyle = overlay;
    ctx.fillRect(0, 0, W, H);

    for (let i = 0; i < 55; i++) {
        const x = Math.random() * W;
        const y = Math.random() * H;
        const r = Math.random() * 2.2 + 0.4;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255, 220, 120, ${Math.random() * 0.5 + 0.15})`;
        ctx.fill();
    }

    ctx.save();
    rr(ctx, 24, 24, W - 48, H - 48, 28);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
    ctx.fill();
    ctx.lineWidth = 2;
    const border = ctx.createLinearGradient(0, 0, W, 0);
    border.addColorStop(0, '#25D366');
    border.addColorStop(0.5, '#FFD54A');
    border.addColorStop(1, '#25D366');
    ctx.strokeStyle = border;
    ctx.stroke();
    ctx.restore();

    const ax = 150;
    const ay = 200;
    const ar = 90;

    const glow = ctx.createRadialGradient(ax, ay, ar - 10, ax, ay, ar + 42);
    glow.addColorStop(0, 'rgba(255, 213, 74, 0.85)');
    glow.addColorStop(1, 'rgba(255, 213, 74, 0)');
    ctx.beginPath();
    ctx.arc(ax, ay, ar + 42, 0, Math.PI * 2);
    ctx.fillStyle = glow;
    ctx.fill();

    ctx.save();
    ctx.beginPath();
    ctx.arc(ax, ay, ar, 0, Math.PI * 2);
    ctx.clip();
    try {
        const img = await loadImage(avatar);
        ctx.drawImage(img, ax - ar, ay - ar, ar * 2, ar * 2);
    } catch {
        ctx.fillStyle = '#25D366';
        ctx.fillRect(ax - ar, ay - ar, ar * 2, ar * 2);
    }
    ctx.restore();

    ctx.beginPath();
    ctx.arc(ax, ay, ar, 0, Math.PI * 2);
    ctx.lineWidth = 6;
    ctx.strokeStyle = '#FFD54A';
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(ax, ay, ar + 8, 0, Math.PI * 2);
    ctx.lineWidth = 2;
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.stroke();

    const bx = ax + 62;
    const by = ay + 62;
    ctx.beginPath();
    ctx.arc(bx, by, 34, 0, Math.PI * 2);
    const badge = ctx.createLinearGradient(bx - 34, by - 34, bx + 34, by + 34);
    badge.addColorStop(0, '#FFE27A');
    badge.addColorStop(1, '#FF9F1C');
    ctx.fillStyle = badge;
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#0b0f1a';
    ctx.stroke();
    ctx.fillStyle = '#1a1200';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    fit(ctx, String(to), 52, 30);
    ctx.fillText(String(to), bx, by + 1);

    const tx = 310;

    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.font = `bold 20px ${FONT}`;
    ctx.fillStyle = '#25D366';
    ctx.fillText('N U E V O   N I V E L', tx, 90);

    ctx.shadowColor = 'rgba(0,0,0,0.6)';
    ctx.shadowBlur = 8;
    ctx.fillStyle = '#FFFFFF';
    fit(ctx, name, W - tx - 70, 44);
    ctx.fillText(name, tx, 142);
    ctx.shadowBlur = 0;

    const cy = 215;
    const drawCircle = (cx, value, active) => {
        ctx.beginPath();
        ctx.arc(cx, cy, 44, 0, Math.PI * 2);
        if (active) {
            const g = ctx.createLinearGradient(cx - 44, cy - 44, cx + 44, cy + 44);
            g.addColorStop(0, '#FFE27A');
            g.addColorStop(1, '#FF9F1C');
            ctx.shadowColor = 'rgba(255, 190, 40, 0.9)';
            ctx.shadowBlur = 22;
            ctx.fillStyle = g;
        } else {
            ctx.fillStyle = 'rgba(255,255,255,0.12)';
        }
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.lineWidth = 3;
        ctx.strokeStyle = active ? '#FFF3B0' : 'rgba(255,255,255,0.35)';
        ctx.stroke();
        ctx.fillStyle = active ? '#1a1200' : '#FFFFFF';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        fit(ctx, String(value), 70, 38);
        ctx.fillText(String(value), cx, cy + 2);
    };

    drawCircle(tx + 44, from, false);

    const a1 = tx + 44 + 44 + 24;
    const a2 = a1 + 90;
    ctx.beginPath();
    ctx.moveTo(a1, cy);
    ctx.lineTo(a2 - 8, cy);
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    const arrow = ctx.createLinearGradient(a1, 0, a2, 0);
    arrow.addColorStop(0, '#25D366');
    arrow.addColorStop(1, '#FFD54A');
    ctx.strokeStyle = arrow;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(a2 + 12, cy);
    ctx.lineTo(a2 - 8, cy - 14);
    ctx.lineTo(a2 - 8, cy + 14);
    ctx.closePath();
    ctx.fillStyle = '#FFD54A';
    ctx.fill();

    drawCircle(a2 + 12 + 24 + 44, to, true);

    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.font = `bold 20px ${FONT}`;
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    ctx.fillText('EXPERIENCIA', tx, 308);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#FFD54A';
    ctx.fillText(`${current} / ${total} XP`, W - 70, 308);

    const barX = tx;
    const barY = 322;
    const barW = W - 70 - tx;
    const barH = 30;

    rr(ctx, barX, barY, barW, barH, barH / 2);
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    ctx.fill();

    const fillW = Math.max(barH, barW * Math.min(1, Math.max(0, percent)));
    ctx.save();
    rr(ctx, barX, barY, barW, barH, barH / 2);
    ctx.clip();
    const fillGrad = ctx.createLinearGradient(barX, 0, barX + fillW, 0);
    fillGrad.addColorStop(0, '#25D366');
    fillGrad.addColorStop(1, '#FFD54A');
    rr(ctx, barX, barY, fillW, barH, barH / 2);
    ctx.fillStyle = fillGrad;
    ctx.fill();
    const shine = ctx.createLinearGradient(0, barY, 0, barY + barH);
    shine.addColorStop(0, 'rgba(255,255,255,0.35)');
    shine.addColorStop(0.5, 'rgba(255,255,255,0)');
    ctx.fillStyle = shine;
    ctx.fillRect(barX, barY, fillW, barH);
    ctx.restore();

    ctx.font = `bold 16px ${FONT}`;
    ctx.fillStyle = '#0b0f1a';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${Math.round(percent * 100)}%`, barX + barW / 2, barY + barH / 2 + 1);

    return canvas.encode('png');
}

let handler = m => m;
handler.before = async function (m, { conn }) {
    if (!m.isGroup || !m.sender || m.fromMe || m.isBaileys) return true;

    let chat = globalThis.db.data.chats[m.chat] ||= {};

    let user = globalThis.db.data.users[m.sender];
    if (!user) return true;

    user.level = user.level || 0;
    user.exp = user.exp || 0;

    let before = user.level;
    let multiplier = globalThis.multiplier || 1;

    while (canLevelUp(user.level, user.exp, multiplier)) {
        user.level++;
    }

    if (before === user.level) return true;
    if (chat.level === false) return true;

    let { min, xp, max } = xpRange(user.level, multiplier);

    let txt = `
╭─ׅ─ׅ┈ ─๋︩︪─❖─๋︩︪─┈─ׅ─ׅ╮
╭╼𝐍𝐔𝐄𝐕𝐎 𝐍𝐈𝐕𝐄𝐋 𝐀𝐋𝐂𝐀𝐍𝐙𝐀𝐃𝐎╮
┃֪࣪
├ׁ̟̇❍✎ 👤 *Usuario:* @${m.sender.split('@')[0]}
├ׁ̟̇❍✎ 📈 *Rango:* \`${before}\` ➔ \`${user.level}\`
├ׁ̟̇❍✎ ⚡ *Experiencia:* \`${user.exp} / ${max}\`
╰─ׅ─ׅ┈ ─๋︩︪─❖─๋︩︪─┈─ׅ─ׅ╯

> 🌟 *¡Felicidades! Sigue interactuando para desbloquear más sorpresas*
    `.trim();

    let image;

    try {
        let avatar;
        try {
            const ppUrl = await conn.profilePictureUrl(m.sender, 'image');
            avatar = await fetchBuffer(ppUrl);
        } catch {
            avatar = await fetchBuffer(DEFAULT_AVATAR).catch(() => null);
        }

        const current = Math.max(0, user.exp - min);
        const total = Math.max(1, xp);

        image = await buildCard({
            name: m.pushName || `@${m.sender.split('@')[0]}`,
            avatar,
            from: before,
            to: user.level,
            current,
            total,
            percent: current / total
        });
    } catch (e) {
        console.error('Level card error:', e);
        image = null;
    }

    await conn.sendMessage(m.chat, {
        image: image || { url: BG_URL },
        caption: txt,
        contextInfo: {
            mentionedJid: [m.sender],
            isForwarded: true
        }
    }, { quoted: m });

    return true;
};

export default handler;
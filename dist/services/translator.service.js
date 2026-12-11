"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.translateText = translateText;
exports.translateValue = translateValue;
const PHRASES_ID_TO_EN = [
    ['per orang, min. 2 peserta', 'per person, min. 2 guests'],
    ['per orang, min. 4 peserta', 'per person, min. 4 guests'],
    ['per orang', 'per person'],
    ['Kalimantan Tengah', 'Central Kalimantan'],
    ['Kalimantan Timur', 'East Kalimantan'],
    ['Kalimantan Selatan', 'South Kalimantan'],
    ['Kalimantan Barat', 'West Kalimantan'],
    ['Taman Nasional', 'National Park'],
    ['Pemandu wisata lokal', 'Local tour guide'],
    ['Guide berlisensi', 'Licensed guide'],
    ['Tiket masuk', 'Entrance tickets'],
    ['Tiket pesawat', 'Flight tickets'],
    ['Pengeluaran pribadi', 'Personal expenses'],
    ['Asuransi perjalanan', 'Travel insurance'],
    ['Air mineral', 'Mineral water'],
    ['Makan siang', 'Lunch'],
    ['Makan malam', 'Dinner'],
    ['Sarapan', 'Breakfast'],
];
const cache = new Map();
function localFallback(text, target) {
    let out = text;
    const pairs = target === 'en' ? PHRASES_ID_TO_EN : PHRASES_ID_TO_EN.map(([a, b]) => [b, a]);
    for (const [src, dst] of pairs) {
        const escaped = src.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        out = out.replace(new RegExp(`\\b${escaped}\\b`, 'gi'), dst);
    }
    return out;
}
async function translateText(text, source = 'auto', target = 'en') {
    const raw = (text || '').trim();
    if (!raw || source === target)
        return raw;
    const key = `${source}:${target}:${raw}`;
    const hit = cache.get(key);
    if (hit !== undefined)
        return hit;
    let result = '';
    try {
        const url = 'https://translate.googleapis.com/translate_a/single' +
            `?client=gtx&sl=${encodeURIComponent(source)}&tl=${encodeURIComponent(target)}&dt=t&q=${encodeURIComponent(raw)}`;
        const ctrl = new AbortController();
        const timer = setTimeout(() => ctrl.abort(), 2500);
        const res = await fetch(url, {
            signal: ctrl.signal,
            headers: { 'User-Agent': 'Mozilla/5.0' },
        });
        clearTimeout(timer);
        if (res.ok) {
            const payload = (await res.json());
            if (Array.isArray(payload) && Array.isArray(payload[0])) {
                result = payload[0]
                    .map((seg) => (Array.isArray(seg) && typeof seg[0] === 'string' ? seg[0] : ''))
                    .join('')
                    .trim();
            }
        }
    }
    catch {
        // Offline fallback below
    }
    if (!result) {
        const fb = localFallback(raw, target);
        if (fb !== raw && raw.split(/\s+/).length <= 6) {
            result = fb;
        }
    }
    if (result)
        cache.set(key, result);
    return result;
}
async function translateValue(text, source = 'auto', target = 'en', multiline = false) {
    const raw = (text || '').trim();
    if (!raw)
        return '';
    if (!multiline)
        return translateText(raw, source, target);
    const lines = raw
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean);
    if (!lines.length)
        return '';
    const joined = lines.join('\n');
    const tr = await translateText(joined, source, target);
    return tr || '';
}

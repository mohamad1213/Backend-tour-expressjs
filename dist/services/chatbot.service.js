"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.answerQuestion = answerQuestion;
const prisma_1 = require("../config/prisma");
const i18n_service_1 = require("./i18n.service");
function norm(text) {
    return (text || '')
        .toLowerCase()
        .replace(/[^a-z0-9\s]/g, ' ')
        .split(/\s+/)
        .filter(Boolean);
}
function formatRp(amount) {
    return `Rp ${Math.round(amount).toLocaleString('id-ID')}`;
}
function detectLang(message, preferred) {
    const tokens = new Set(norm(message));
    const enMarkers = new Set([
        'hello', 'hi', 'hey', 'how', 'what', 'where', 'when', 'who', 'much',
        'price', 'tours', 'package', 'packages', 'booking', 'book', 'contact',
        'gallery', 'photos', 'review', 'reviews', 'custom', 'include', 'included',
        'itinerary', 'payment', 'cancel', 'cancellation', 'english', 'help',
        'available', 'about', 'please', 'tell', 'many', 'cost', 'your', 'are',
    ]);
    const idMarkers = new Set([
        'halo', 'hai', 'apa', 'berapa', 'harga', 'paket', 'wisata', 'pemandu',
        'pesan', 'kontak', 'galeri', 'foto', 'ulasan', 'testimoni', 'bayar',
        'pembayaran', 'batal', 'pembatalan', 'jadwal', 'termasuk', 'indonesia',
        'tanya', 'tolong', 'bantu', 'murah', 'perjalanan', 'saja', 'siapa',
        'tersedia', 'cara', 'bagaimana', 'tentang', 'kapan', 'dimana',
    ]);
    let enScore = 0;
    let idScore = 0;
    for (const t of tokens) {
        if (enMarkers.has(t))
            enScore++;
        if (idMarkers.has(t))
            idScore++;
    }
    if (enScore > idScore)
        return 'en';
    if (idScore > enScore)
        return 'id';
    return preferred.toLowerCase().startsWith('en') ? 'en' : 'id';
}
function scoreText(queryTokens, target) {
    const targetTokens = new Set(norm(target));
    if (!queryTokens.length || !targetTokens.size)
        return 0;
    const lower = target.toLowerCase();
    let score = 0;
    for (const tok of queryTokens) {
        if (tok.length > 2 && targetTokens.has(tok))
            score += 3;
        if (tok.length > 3 && lower.includes(tok))
            score += 1;
    }
    return score;
}
async function answerQuestion(message, preferredLang = 'id') {
    const msg = (message || '').trim();
    const lang = detectLang(msg, preferredLang);
    const [site, packages, guides, faqs, reviews, categories, photoCount] = await Promise.all([
        prisma_1.prisma.siteSetting.upsert({ where: { id: 1 }, update: {}, create: { id: 1 } }),
        prisma_1.prisma.tourPackage.findMany({
            where: { isActive: true },
            include: { itinerary: { orderBy: [{ dayNumber: 'asc' }, { id: 'asc' }] } },
            orderBy: [{ order: 'asc' }, { createdAt: 'desc' }],
        }),
        prisma_1.prisma.guide.findMany({ where: { isActive: true }, orderBy: [{ order: 'asc' }, { id: 'asc' }] }),
        prisma_1.prisma.fAQ.findMany({ where: { isPublished: true }, orderBy: [{ order: 'asc' }, { id: 'asc' }] }),
        prisma_1.prisma.testimonial.findMany({
            where: { isPublished: true },
            include: { package: true },
            orderBy: [{ order: 'asc' }, { id: 'desc' }],
        }),
        prisma_1.prisma.galleryCategory.findMany({ include: { _count: { select: { photos: true } } } }),
        prisma_1.prisma.galleryPhoto.count(),
    ]);
    const brand = site.brandName || 'Rudi Tour Guide Borneo';
    const waLink = `https://wa.me/${site.whatsappNumber}`;
    const defaultSuggestions = lang === 'en'
        ? ['What tour packages are available?', 'Who is the tour guide?', 'How do I book & pay?', 'Facebook & WhatsApp contact']
        : ['Paket wisata apa saja yang tersedia?', 'Siapa pemandu wisatanya?', 'Cara booking & pembayaran DP?', 'Info Facebook & WhatsApp'];
    if (!msg) {
        return {
            reply: lang === 'en'
                ? `Hello! I'm the travel assistant for ${brand}. Ask me anything about our Borneo tour packages, prices, itineraries, guide profile, gallery, reviews, FAQ, or contact info.`
                : `Halo! Saya asisten wisata ${brand}. Silakan tanyakan apa saja tentang paket wisata Borneo, harga, itinerary, profil pemandu, galeri, testimoni, syarat booking, atau kontak.`,
            lang,
            links: [],
            suggestions: defaultSuggestions,
        };
    }
    const qTokens = norm(msg);
    const lower = msg.toLowerCase();
    // 1. Package match
    let bestPkg = null;
    let bestPkgScore = 0;
    for (const p of packages) {
        const blob = [p.name, p.nameEn, p.destination, p.destinationEn, p.summary, p.summaryEn, p.highlights, p.highlightsEn].join(' ');
        const sc = scoreText(qTokens, blob);
        if (sc > bestPkgScore) {
            bestPkg = p;
            bestPkgScore = sc;
        }
    }
    if (bestPkg && bestPkgScore >= 4) {
        const pName = (0, i18n_service_1.pick)(bestPkg.name, bestPkg.nameEn, lang);
        const pDest = (0, i18n_service_1.pick)(bestPkg.destination, bestPkg.destinationEn, lang);
        const pSum = (0, i18n_service_1.pick)(bestPkg.summary, bestPkg.summaryEn, lang);
        const pDur = (0, i18n_service_1.durationLabel)(bestPkg.durationDays, bestPkg.durationNights, lang);
        const pNote = (0, i18n_service_1.pick)(bestPkg.priceNote, bestPkg.priceNoteEn, lang);
        const inc = (0, i18n_service_1.lines)((0, i18n_service_1.pick)(bestPkg.includes, bestPkg.includesEn, lang));
        const parts = [
            `📍 ${pName} (${pDest} · ${pDur})`,
            `${lang === 'en' ? 'Price from' : 'Harga mulai'}: ${formatRp(bestPkg.priceFrom)}${pNote ? ` (${pNote})` : ''}`,
            pSum,
        ];
        if (inc.length)
            parts.push(`\n${lang === 'en' ? 'Included' : 'Termasuk'}: ${inc.slice(0, 5).join(', ')}`);
        if (bestPkg.itinerary.length) {
            const itinLines = bestPkg.itinerary
                .slice(0, 5)
                .map((d) => `• ${lang === 'en' ? 'Day' : 'Hari'} ${d.dayNumber}: ${(0, i18n_service_1.pick)(d.title, d.titleEn, lang)}`);
            parts.push(`\n${lang === 'en' ? 'Itinerary' : 'Ringkasan Itinerary'}:\n${itinLines.join('\n')}`);
        }
        return {
            reply: parts.join('\n'),
            lang,
            links: [
                { label: lang === 'en' ? 'Package Detail' : 'Detail Paket', to: `/paket/${bestPkg.slug}` },
                { label: lang === 'en' ? 'Book via WhatsApp' : 'Pesan via WhatsApp', href: waLink },
            ],
            suggestions: defaultSuggestions,
        };
    }
    // 2. Contact / Facebook / WhatsApp
    if (/(facebook|fb|instagram|ig|kontak|contact|whatsapp|wa|email|alamat|lokasi|address|custom)/.test(lower)) {
        const out = [
            lang === 'en' ? `You can reach ${brand} through:` : `Anda dapat menghubungi ${brand} melalui:`,
            `• WhatsApp: +${site.whatsappNumber}`,
        ];
        if (site.facebookUrl)
            out.push(`• Facebook: ${site.facebookPageName || brand} (${site.facebookUrl})`);
        if (site.contactEmail)
            out.push(`• Email: ${site.contactEmail}`);
        if (site.address || site.addressEn)
            out.push(`• ${lang === 'en' ? 'Area' : 'Wilayah'}: ${(0, i18n_service_1.pick)(site.address, site.addressEn, lang)}`);
        const links = [{ label: 'WhatsApp', href: waLink }];
        if (site.facebookUrl)
            links.push({ label: 'Facebook', href: site.facebookUrl });
        links.push({ label: lang === 'en' ? 'Contact Form' : 'Form Kontak', to: '/kontak' });
        return { reply: out.join('\n'), lang, links, suggestions: defaultSuggestions };
    }
    // 3. All packages
    if (/(paket|package|packages|tour|trip|harga|price|destinasi|borneo|kalimantan|orangutan)/.test(lower)) {
        const out = [
            lang === 'en'
                ? `Here are our ${packages.length} active Borneo tour packages:`
                : `Berikut daftar ${packages.length} paket wisata yang tersedia:`,
            ...packages.slice(0, 6).map((p) => `• ${(0, i18n_service_1.pick)(p.name, p.nameEn, lang)} — ${(0, i18n_service_1.pick)(p.destination, p.destinationEn, lang)} (${(0, i18n_service_1.durationLabel)(p.durationDays, p.durationNights, lang)}) · ${formatRp(p.priceFrom)}`),
        ];
        return {
            reply: out.join('\n'),
            lang,
            links: [
                { label: lang === 'en' ? 'All Packages' : 'Semua Paket', to: '/paket' },
                { label: 'Custom Trip', to: '/kontak' },
            ],
            suggestions: packages.slice(0, 3).map((p) => (0, i18n_service_1.pick)(p.name, p.nameEn, lang)),
        };
    }
    // 4. Guides
    if (/(guide|pemandu|profil|profile|tentang|lisensi|license|rudi|gimmy)/.test(lower)) {
        const g = guides[0];
        const reply = g
            ? `🧭 ${g.name} — ${(0, i18n_service_1.pick)(g.role, g.roleEn, lang)} (${g.yearsExperience} ${lang === 'en' ? 'years' : 'tahun'})\n${(0, i18n_service_1.pick)(g.bio, g.bioEn, lang)}`
            : `${brand} — ${lang === 'en' ? 'Licensed local Borneo guides.' : 'Pemandu wisata lokal berlisensi.'}`;
        return {
            reply,
            lang,
            links: [{ label: lang === 'en' ? 'Guide Profile' : 'Profil Pemandu', to: '/tentang' }],
            suggestions: defaultSuggestions,
        };
    }
    // 5. Gallery
    if (/(galeri|gallery|foto|photo|gambar|dokumentasi)/.test(lower)) {
        const catNames = categories.filter((c) => c._count.photos > 0).map((c) => `${(0, i18n_service_1.pick)(c.name, c.nameEn, lang)} (${c._count.photos})`);
        return {
            reply: lang === 'en'
                ? `We have ${photoCount} trip photos across: ${catNames.join(', ') || 'Borneo'}.`
                : `Tersedia ${photoCount} foto dokumentasi perjalanan dalam kategori: ${catNames.join(', ') || 'Borneo'}.`,
            lang,
            links: [{ label: lang === 'en' ? 'Open Gallery' : 'Buka Galeri', to: '/galeri' }],
            suggestions: defaultSuggestions,
        };
    }
    // 6. Testimonials
    if (/(testimoni|testimonial|ulasan|review|rating|tamu)/.test(lower)) {
        const out = [
            lang === 'en'
                ? `${brand} has a ${site.averageRating}/5 rating from ${site.guestsServed}+ guests.`
                : `${brand} memiliki rating ${site.averageRating}/5 dari ${site.guestsServed}+ tamu.`,
            ...reviews.slice(0, 2).map((r) => `★ ${r.rating}/5 — ${r.guestName}: “${(0, i18n_service_1.pick)(r.quote, r.quoteEn, lang)}”`),
        ];
        return {
            reply: out.join('\n'),
            lang,
            links: [{ label: lang === 'en' ? 'Testimonials' : 'Testimoni', to: '/testimoni' }],
            suggestions: defaultSuggestions,
        };
    }
    // 7. FAQ / Terms
    let bestFaq = null;
    let bestFaqScore = 0;
    for (const f of faqs) {
        const sc = scoreText(qTokens, `${f.question} ${f.questionEn} ${f.answer} ${f.answerEn}`);
        if (sc > bestFaqScore) {
            bestFaq = f;
            bestFaqScore = sc;
        }
    }
    if (bestFaq && bestFaqScore >= 3) {
        return {
            reply: `❓ ${(0, i18n_service_1.pick)(bestFaq.question, bestFaq.questionEn, lang)}\n${(0, i18n_service_1.pick)(bestFaq.answer, bestFaq.answerEn, lang)}`,
            lang,
            links: [{ label: 'FAQ', to: '/faq' }],
            suggestions: defaultSuggestions,
        };
    }
    if (/(syarat|ketentuan|terms|dp|bayar|payment|booking|reschedule|batal|cancel|packing|perlengkapan)/.test(lower)) {
        const reply = faqs.length
            ? faqs.slice(0, 3).map((f) => `• ${(0, i18n_service_1.pick)(f.question, f.questionEn, lang)}\n  ${(0, i18n_service_1.pick)(f.answer, f.answerEn, lang)}`).join('\n')
            : lang === 'en'
                ? 'Contact us on WhatsApp for booking and payment instructions.'
                : 'Hubungi kami via WhatsApp untuk info pemesanan dan pembayaran.';
        return {
            reply,
            lang,
            links: [
                { label: 'FAQ', to: '/faq' },
                { label: 'WhatsApp', href: waLink },
            ],
            suggestions: defaultSuggestions,
        };
    }
    // 8. Fallback
    return {
        reply: lang === 'en'
            ? `I can help with ${brand}'s Borneo tour packages, prices, itineraries, guide info, gallery, reviews, FAQ, Facebook, or WhatsApp booking.`
            : `Saya dapat membantu info paket wisata Borneo, harga, itinerary, profil pemandu, galeri, testimoni, FAQ, Facebook, atau booking via WhatsApp.`,
        lang,
        links: [
            { label: lang === 'en' ? 'View Packages' : 'Lihat Paket', to: '/paket' },
            { label: 'Chat WhatsApp', href: waLink },
        ],
        suggestions: defaultSuggestions,
    };
}

"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getSite = getSite;
exports.getHome = getHome;
exports.listPackages = listPackages;
exports.getPackageBySlug = getPackageBySlug;
exports.listGuides = listGuides;
exports.listGallery = listGallery;
exports.listTestimonials = listTestimonials;
exports.listFaqs = listFaqs;
exports.listPosts = listPosts;
exports.getPostBySlug = getPostBySlug;
exports.createInquiry = createInquiry;
exports.chat = chat;
const prisma_1 = require("../config/prisma");
const chatbot_service_1 = require("../services/chatbot.service");
const i18n_service_1 = require("../services/i18n.service");
const mail_service_1 = require("../services/mail.service");
async function getOrCreateSite() {
    return prisma_1.prisma.siteSetting.upsert({
        where: { id: 1 },
        update: {},
        create: { id: 1 },
    });
}
async function getSite(req, res) {
    const lang = (0, i18n_service_1.getLang)(req);
    const site = await getOrCreateSite();
    res.json((0, i18n_service_1.serializeSitePublic)(site, lang));
}
async function getHome(req, res) {
    const lang = (0, i18n_service_1.getLang)(req);
    let featured = await prisma_1.prisma.tourPackage.findMany({
        where: { isActive: true, isFeatured: true },
        orderBy: [{ order: 'asc' }, { createdAt: 'desc' }],
        take: 6,
    });
    if (!featured.length) {
        featured = await prisma_1.prisma.tourPackage.findMany({
            where: { isActive: true },
            orderBy: [{ order: 'asc' }, { createdAt: 'desc' }],
            take: 6,
        });
    }
    const [guides, testimonials, categories, photos] = await Promise.all([
        prisma_1.prisma.guide.findMany({ where: { isActive: true }, orderBy: [{ order: 'asc' }, { id: 'asc' }] }),
        prisma_1.prisma.testimonial.findMany({
            where: { isPublished: true },
            include: { package: true },
            orderBy: [{ order: 'asc' }, { id: 'desc' }],
            take: 6,
        }),
        prisma_1.prisma.galleryCategory.findMany({
            include: { _count: { select: { photos: true } } },
            orderBy: [{ order: 'asc' }, { name: 'asc' }],
        }),
        prisma_1.prisma.galleryPhoto.findMany({
            include: { category: true },
            orderBy: [{ order: 'asc' }, { createdAt: 'desc' }],
            take: 24,
        }),
    ]);
    res.json({
        featured_packages: featured.map((p) => (0, i18n_service_1.serializePackageListPublic)(p, lang)),
        guides: guides.map((g) => (0, i18n_service_1.serializeGuidePublic)(g, lang)),
        testimonials: testimonials.map((t) => (0, i18n_service_1.serializeTestimonialPublic)(t, lang)),
        gallery_categories: categories
            .filter((c) => c._count.photos > 0)
            .map((c) => ({
            id: c.id,
            name: (0, i18n_service_1.pick)(c.name, c.nameEn, lang),
            slug: c.slug,
            count: c._count.photos,
        })),
        gallery_preview: photos.map((ph) => (0, i18n_service_1.serializePhotoPublic)(ph, lang)),
    });
}
async function listPackages(req, res) {
    const lang = (0, i18n_service_1.getLang)(req);
    const category = String(req.query.category || '').trim();
    const q = String(req.query.q || '').trim();
    const packages = await prisma_1.prisma.tourPackage.findMany({
        where: {
            isActive: true,
            ...(category ? { category } : {}),
            ...(q
                ? {
                    OR: [
                        { name: { contains: q } },
                        { nameEn: { contains: q } },
                        { destination: { contains: q } },
                        { destinationEn: { contains: q } },
                        { summary: { contains: q } },
                        { summaryEn: { contains: q } },
                    ],
                }
                : {}),
        },
        orderBy: [{ order: 'asc' }, { createdAt: 'desc' }],
    });
    res.json(packages.map((p) => (0, i18n_service_1.serializePackageListPublic)(p, lang)));
}
async function getPackageBySlug(req, res) {
    const lang = (0, i18n_service_1.getLang)(req);
    const slug = String(req.params.slug);
    const pkg = await prisma_1.prisma.tourPackage.findFirst({
        where: { slug, isActive: true },
        include: {
            itinerary: { orderBy: [{ dayNumber: 'asc' }, { id: 'asc' }] },
            images: { orderBy: [{ order: 'asc' }, { id: 'asc' }] },
            testimonials: { where: { isPublished: true }, include: { package: true } },
        },
    });
    if (!pkg) {
        res.status(404).json({ detail: 'Paket tidak ditemukan.' });
        return;
    }
    res.json((0, i18n_service_1.serializePackageDetailPublic)(pkg, lang));
}
async function listGuides(req, res) {
    const lang = (0, i18n_service_1.getLang)(req);
    const guides = await prisma_1.prisma.guide.findMany({
        where: { isActive: true },
        orderBy: [{ order: 'asc' }, { id: 'asc' }],
    });
    res.json(guides.map((g) => (0, i18n_service_1.serializeGuidePublic)(g, lang)));
}
async function listGallery(req, res) {
    const lang = (0, i18n_service_1.getLang)(req);
    const categories = await prisma_1.prisma.galleryCategory.findMany({
        where: { photos: { some: {} } },
        include: {
            photos: {
                include: { category: true },
                orderBy: [{ order: 'asc' }, { createdAt: 'desc' }],
            },
        },
        orderBy: [{ order: 'asc' }, { name: 'asc' }],
    });
    res.json(categories.map((c) => ({
        id: c.id,
        name: (0, i18n_service_1.pick)(c.name, c.nameEn, lang),
        slug: c.slug,
        photos: c.photos.map((ph) => (0, i18n_service_1.serializePhotoPublic)(ph, lang)),
    })));
}
async function listTestimonials(req, res) {
    const lang = (0, i18n_service_1.getLang)(req);
    const rows = await prisma_1.prisma.testimonial.findMany({
        where: { isPublished: true },
        include: { package: true },
        orderBy: [{ order: 'asc' }, { id: 'desc' }],
    });
    res.json(rows.map((t) => (0, i18n_service_1.serializeTestimonialPublic)(t, lang)));
}
async function listFaqs(req, res) {
    const lang = (0, i18n_service_1.getLang)(req);
    const rows = await prisma_1.prisma.fAQ.findMany({
        where: { isPublished: true },
        orderBy: [{ category: 'asc' }, { order: 'asc' }, { id: 'asc' }],
    });
    res.json(rows.map((f) => (0, i18n_service_1.serializeFaqPublic)(f, lang)));
}
async function listPosts(req, res) {
    const lang = (0, i18n_service_1.getLang)(req);
    const rows = await prisma_1.prisma.blogPost.findMany({
        where: { isPublished: true },
        include: { relatedPackage: true },
        orderBy: [{ publishedAt: 'desc' }, { id: 'desc' }],
    });
    res.json(rows.map((p) => (0, i18n_service_1.serializePostPublic)(p, lang)));
}
async function getPostBySlug(req, res) {
    const lang = (0, i18n_service_1.getLang)(req);
    const slug = String(req.params.slug);
    const post = await prisma_1.prisma.blogPost.findFirst({
        where: { slug, isPublished: true },
        include: { relatedPackage: true },
    });
    if (!post) {
        res.status(404).json({ detail: 'Artikel tidak ditemukan.' });
        return;
    }
    res.json((0, i18n_service_1.serializePostPublic)(post, lang));
}
async function createInquiry(req, res) {
    const data = req.body;
    // Honeypot anti-spam
    if (data.website) {
        res.status(201).json({ ok: true });
        return;
    }
    let packageId = null;
    let packageName = '';
    if (data.package) {
        const pkg = await prisma_1.prisma.tourPackage.findFirst({
            where: { slug: data.package, isActive: true },
        });
        if (!pkg) {
            res.status(400).json({ package: 'Paket tidak ditemukan.' });
            return;
        }
        packageId = pkg.id;
        packageName = pkg.name;
    }
    const inquiry = await prisma_1.prisma.inquiry.create({
        data: {
            name: data.name,
            contact: data.contact,
            email: data.email || '',
            packageId,
            isCustomTrip: Boolean(data.is_custom_trip),
            travelDate: data.travel_date ? new Date(data.travel_date) : null,
            groupSize: Number(data.group_size || 1),
            message: data.message || '',
        },
    });
    const site = await getOrCreateSite();
    const mailBody = [
        'Inquiry baru dari website',
        '',
        `Nama      : ${inquiry.name}`,
        `Kontak    : ${inquiry.contact}`,
        `Email     : ${inquiry.email || '-'}`,
        `Paket     : ${packageName || (inquiry.isCustomTrip ? 'Custom trip' : '-')}`,
        `Tanggal   : ${data.travel_date || '-'}`,
        `Peserta   : ${inquiry.groupSize}`,
        '',
        `Catatan:\n${inquiry.message || '-'}`,
    ].join('\n');
    (0, mail_service_1.sendInquiryEmail)(`[Website] Inquiry baru - ${inquiry.name}`, mailBody, site.contactEmail).catch((err) => console.error('Gagal mengirim email inquiry:', err));
    res.status(201).json({ ok: true });
}
async function chat(req, res) {
    const { message, lang } = req.body;
    const result = await (0, chatbot_service_1.answerQuestion)(message || '', lang || 'id');
    res.json(result);
}

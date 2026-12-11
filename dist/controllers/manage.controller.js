"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.login = login;
exports.overview = overview;
exports.translateBatch = translateBatch;
exports.getSiteManage = getSiteManage;
exports.updateSiteManage = updateSiteManage;
exports.listPackagesManage = listPackagesManage;
exports.createPackageManage = createPackageManage;
exports.updatePackageManage = updatePackageManage;
exports.deletePackageManage = deletePackageManage;
exports.listGuidesManage = listGuidesManage;
exports.createGuideManage = createGuideManage;
exports.updateGuideManage = updateGuideManage;
exports.deleteGuideManage = deleteGuideManage;
exports.listGalleryCategoriesManage = listGalleryCategoriesManage;
exports.createGalleryCategoryManage = createGalleryCategoryManage;
exports.deleteGalleryCategoryManage = deleteGalleryCategoryManage;
exports.listGalleryPhotosManage = listGalleryPhotosManage;
exports.createGalleryPhotoManage = createGalleryPhotoManage;
exports.deleteGalleryPhotoManage = deleteGalleryPhotoManage;
exports.listTestimonialsManage = listTestimonialsManage;
exports.createTestimonialManage = createTestimonialManage;
exports.updateTestimonialManage = updateTestimonialManage;
exports.deleteTestimonialManage = deleteTestimonialManage;
exports.listFaqsManage = listFaqsManage;
exports.createFaqManage = createFaqManage;
exports.updateFaqManage = updateFaqManage;
exports.deleteFaqManage = deleteFaqManage;
exports.listPostsManage = listPostsManage;
exports.createPostManage = createPostManage;
exports.updatePostManage = updatePostManage;
exports.deletePostManage = deletePostManage;
exports.listInquiriesManage = listInquiriesManage;
exports.updateInquiryManage = updateInquiryManage;
exports.deleteInquiryManage = deleteInquiryManage;
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const env_1 = require("../config/env");
const prisma_1 = require("../config/prisma");
const i18n_service_1 = require("../services/i18n.service");
const image_service_1 = require("../services/image.service");
const translator_service_1 = require("../services/translator.service");
async function uniqueSlug(baseText, checkExists, fallbackPrefix = 'item') {
    const base = (0, i18n_service_1.slugify)(baseText).slice(0, 155) || fallbackPrefix;
    let slug = base;
    let n = 2;
    while (await checkExists(slug)) {
        slug = `${base}-${n}`;
        n++;
    }
    return slug;
}
async function autoFillEn(idVal, enVal, multiline = false) {
    const cleanEn = (enVal || '').trim();
    if (cleanEn)
        return cleanEn;
    const cleanId = (idVal || '').trim();
    if (!cleanId)
        return '';
    return (await (0, translator_service_1.translateValue)(cleanId, 'id', 'en', multiline)) || '';
}
function serializeSiteManage(s) {
    return {
        id: s.id,
        brand_name: s.brandName,
        tagline: s.tagline,
        tagline_en: s.taglineEn,
        hero_title: s.heroTitle,
        hero_title_en: s.heroTitleEn,
        hero_subtitle: s.heroSubtitle,
        hero_subtitle_en: s.heroSubtitleEn,
        hero_image: (0, image_service_1.toMediaUrl)(s.heroImage),
        whatsapp_number: s.whatsappNumber,
        contact_email: s.contactEmail,
        address: s.address,
        address_en: s.addressEn,
        facebook_url: s.facebookUrl,
        facebook_page_name: s.facebookPageName,
        instagram_url: s.instagramUrl,
        tripadvisor_url: s.tripadvisorUrl,
        google_review_url: s.googleReviewUrl,
        guests_served: s.guestsServed,
        tours_completed: s.toursCompleted,
        years_experience: s.yearsExperience,
        average_rating: s.averageRating,
        terms_conditions: s.termsConditions,
        terms_conditions_en: s.termsConditionsEn,
        meta_title: s.metaTitle,
        meta_title_en: s.metaTitleEn,
        meta_description: s.metaDescription,
        meta_description_en: s.metaDescriptionEn,
        og_image: (0, image_service_1.toMediaUrl)(s.ogImage),
        google_analytics_id: s.googleAnalyticsId,
    };
}
function serializePackageManage(p) {
    return {
        id: p.id,
        name: p.name,
        name_en: p.nameEn,
        slug: p.slug,
        category: p.category,
        destination: p.destination,
        destination_en: p.destinationEn,
        summary: p.summary,
        summary_en: p.summaryEn,
        description: p.description,
        description_en: p.descriptionEn,
        duration_days: p.durationDays,
        duration_nights: p.durationNights,
        price_from: String(p.priceFrom),
        price_note: p.priceNote,
        price_note_en: p.priceNoteEn,
        cover_image: (0, image_service_1.toMediaUrl)(p.coverImage),
        highlights: p.highlights,
        highlights_en: p.highlightsEn,
        includes: p.includes,
        includes_en: p.includesEn,
        excludes: p.excludes,
        excludes_en: p.excludesEn,
        is_featured: p.isFeatured,
        is_active: p.isActive,
        order: p.order,
        itinerary: (p.itinerary || []).map((d) => ({
            id: d.id,
            day_number: d.dayNumber,
            title: d.title,
            title_en: d.titleEn,
            description: d.description,
            description_en: d.descriptionEn,
        })),
    };
}
async function login(req, res) {
    const { username, password } = req.body;
    const user = await prisma_1.prisma.user.findUnique({ where: { username } });
    if (!user || !user.isActive || !user.isStaff) {
        res.status(401).json({ detail: 'Username atau password salah.' });
        return;
    }
    const ok = await bcryptjs_1.default.compare(password, user.password);
    if (!ok) {
        res.status(401).json({ detail: 'Username atau password salah.' });
        return;
    }
    const token = jsonwebtoken_1.default.sign({ sub: user.id, username: user.username }, env_1.env.jwtSecret, {
        expiresIn: env_1.env.jwtExpiresIn,
    });
    res.json({
        token,
        user: { username: user.username, is_superuser: user.isSuperuser },
    });
}
async function overview(req, res) {
    const [packages, categories, photos, guides, testimonials, faqs, posts, inquiriesNew, inquiriesTotal] = await Promise.all([
        prisma_1.prisma.tourPackage.count(),
        prisma_1.prisma.galleryCategory.count(),
        prisma_1.prisma.galleryPhoto.count(),
        prisma_1.prisma.guide.count(),
        prisma_1.prisma.testimonial.count(),
        prisma_1.prisma.fAQ.count(),
        prisma_1.prisma.blogPost.count(),
        prisma_1.prisma.inquiry.count({ where: { status: 'new' } }),
        prisma_1.prisma.inquiry.count(),
    ]);
    res.json({
        user: {
            username: req.authUser?.username,
            is_superuser: req.authUser?.isSuperuser,
        },
        counts: {
            packages,
            gallery_categories: categories,
            gallery_photos: photos,
            guides,
            testimonials,
            faqs,
            posts,
            inquiries_new: inquiriesNew,
            inquiries_total: inquiriesTotal,
        },
    });
}
async function translateBatch(req, res) {
    const { items, source, target } = req.body;
    const translations = {};
    for (const item of items) {
        translations[item.key] = await (0, translator_service_1.translateValue)(item.text || '', source, target, Boolean(item.multiline));
    }
    res.json({ translations });
}
async function getSiteManage(_req, res) {
    const s = await prisma_1.prisma.siteSetting.upsert({ where: { id: 1 }, update: {}, create: { id: 1 } });
    res.json(serializeSiteManage(s));
}
async function updateSiteManage(req, res) {
    const b = req.body;
    const current = await prisma_1.prisma.siteSetting.upsert({ where: { id: 1 }, update: {}, create: { id: 1 } });
    const files = req.files || {};
    const heroFile = files.hero_image?.[0];
    const ogFile = files.og_image?.[0];
    const heroImage = heroFile ? await (0, image_service_1.saveWebpImage)(heroFile, 'site') : current.heroImage;
    const ogImage = ogFile ? await (0, image_service_1.saveWebpImage)(ogFile, 'site') : current.ogImage;
    const updated = await prisma_1.prisma.siteSetting.update({
        where: { id: 1 },
        data: {
            brandName: b.brand_name ?? current.brandName,
            tagline: b.tagline ?? current.tagline,
            taglineEn: await autoFillEn(b.tagline ?? current.tagline, b.tagline_en ?? current.taglineEn),
            heroTitle: b.hero_title ?? current.heroTitle,
            heroTitleEn: await autoFillEn(b.hero_title ?? current.heroTitle, b.hero_title_en ?? current.heroTitleEn),
            heroSubtitle: b.hero_subtitle ?? current.heroSubtitle,
            heroSubtitleEn: await autoFillEn(b.hero_subtitle ?? current.heroSubtitle, b.hero_subtitle_en ?? current.heroSubtitleEn),
            heroImage,
            ogImage,
            whatsappNumber: b.whatsapp_number ?? current.whatsappNumber,
            contactEmail: b.contact_email ?? current.contactEmail,
            address: b.address ?? current.address,
            addressEn: await autoFillEn(b.address ?? current.address, b.address_en ?? current.addressEn),
            facebookUrl: b.facebook_url ?? current.facebookUrl,
            facebookPageName: b.facebook_page_name ?? current.facebookPageName,
            instagramUrl: b.instagram_url ?? current.instagramUrl,
            tripadvisorUrl: b.tripadvisor_url ?? current.tripadvisorUrl,
            googleReviewUrl: b.google_review_url ?? current.googleReviewUrl,
            guestsServed: b.guests_served ?? current.guestsServed,
            toursCompleted: b.tours_completed ?? current.toursCompleted,
            yearsExperience: b.years_experience ?? current.yearsExperience,
            averageRating: b.average_rating ?? current.averageRating,
            termsConditions: b.terms_conditions ?? current.termsConditions,
            termsConditionsEn: await autoFillEn(b.terms_conditions ?? current.termsConditions, b.terms_conditions_en ?? current.termsConditionsEn, true),
            metaTitle: b.meta_title ?? current.metaTitle,
            metaTitleEn: await autoFillEn(b.meta_title ?? current.metaTitle, b.meta_title_en ?? current.metaTitleEn),
            metaDescription: b.meta_description ?? current.metaDescription,
            metaDescriptionEn: await autoFillEn(b.meta_description ?? current.metaDescription, b.meta_description_en ?? current.metaDescriptionEn),
            googleAnalyticsId: b.google_analytics_id ?? current.googleAnalyticsId,
        },
    });
    res.json(serializeSiteManage(updated));
}
// --- Packages CRUD ---
async function listPackagesManage(_req, res) {
    const rows = await prisma_1.prisma.tourPackage.findMany({
        include: { itinerary: { orderBy: [{ dayNumber: 'asc' }, { id: 'asc' }] } },
        orderBy: [{ order: 'asc' }, { createdAt: 'desc' }],
    });
    res.json(rows.map(serializePackageManage));
}
async function syncItinerary(packageId, raw) {
    if (raw === undefined || raw === '')
        return;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed))
        return;
    await prisma_1.prisma.itineraryDay.deleteMany({ where: { packageId } });
    for (let i = 0; i < parsed.length; i++) {
        const item = parsed[i];
        const title = String(item.title || '').trim();
        const description = String(item.description || '').trim();
        if (!title && !description)
            continue;
        await prisma_1.prisma.itineraryDay.create({
            data: {
                packageId,
                dayNumber: Math.max(1, Number(item.day_number || i + 1)),
                title: title || `Hari ${i + 1}`,
                titleEn: await autoFillEn(title, item.title_en),
                description: description || title,
                descriptionEn: await autoFillEn(description || title, item.description_en),
            },
        });
    }
}
async function createPackageManage(req, res) {
    const b = req.body;
    if (!b.name || !b.destination || !b.summary || b.price_from === undefined) {
        res.status(400).json({ detail: 'Nama, destinasi, ringkasan, dan harga wajib diisi.' });
        return;
    }
    const slug = b.slug?.trim() ||
        (await uniqueSlug(b.name, async (s) => Boolean(await prisma_1.prisma.tourPackage.findUnique({ where: { slug: s } })), 'paket'));
    const coverImage = req.file ? await (0, image_service_1.saveWebpImage)(req.file, 'packages') : '';
    const created = await prisma_1.prisma.tourPackage.create({
        data: {
            name: b.name,
            nameEn: await autoFillEn(b.name, b.name_en),
            slug,
            category: b.category || 'nature',
            destination: b.destination,
            destinationEn: await autoFillEn(b.destination, b.destination_en),
            summary: b.summary,
            summaryEn: await autoFillEn(b.summary, b.summary_en),
            description: b.description || '',
            descriptionEn: await autoFillEn(b.description, b.description_en),
            durationDays: b.duration_days ?? 1,
            durationNights: b.duration_nights ?? 0,
            priceFrom: b.price_from,
            priceNote: b.price_note ?? 'per orang, min. 2 peserta',
            priceNoteEn: await autoFillEn(b.price_note ?? 'per orang, min. 2 peserta', b.price_note_en),
            coverImage,
            highlights: b.highlights || '',
            highlightsEn: await autoFillEn(b.highlights, b.highlights_en, true),
            includes: b.includes || '',
            includesEn: await autoFillEn(b.includes, b.includes_en, true),
            excludes: b.excludes || '',
            excludesEn: await autoFillEn(b.excludes, b.excludes_en, true),
            isFeatured: b.is_featured ?? false,
            isActive: b.is_active ?? true,
            order: b.order ?? 0,
        },
    });
    await syncItinerary(created.id, b.itinerary_data);
    const full = await prisma_1.prisma.tourPackage.findUnique({
        where: { id: created.id },
        include: { itinerary: { orderBy: [{ dayNumber: 'asc' }, { id: 'asc' }] } },
    });
    res.status(201).json(serializePackageManage(full));
}
async function updatePackageManage(req, res) {
    const id = Number(req.params.id);
    const existing = await prisma_1.prisma.tourPackage.findUnique({ where: { id } });
    if (!existing) {
        res.status(404).json({ detail: 'Paket tidak ditemukan.' });
        return;
    }
    const b = req.body;
    const coverImage = req.file ? await (0, image_service_1.saveWebpImage)(req.file, 'packages') : existing.coverImage;
    await prisma_1.prisma.tourPackage.update({
        where: { id },
        data: {
            name: b.name ?? existing.name,
            nameEn: await autoFillEn(b.name ?? existing.name, b.name_en ?? existing.nameEn),
            category: b.category ?? existing.category,
            destination: b.destination ?? existing.destination,
            destinationEn: await autoFillEn(b.destination ?? existing.destination, b.destination_en ?? existing.destinationEn),
            summary: b.summary ?? existing.summary,
            summaryEn: await autoFillEn(b.summary ?? existing.summary, b.summary_en ?? existing.summaryEn),
            description: b.description ?? existing.description,
            descriptionEn: await autoFillEn(b.description ?? existing.description, b.description_en ?? existing.descriptionEn),
            durationDays: b.duration_days ?? existing.durationDays,
            durationNights: b.duration_nights ?? existing.durationNights,
            priceFrom: b.price_from ?? existing.priceFrom,
            priceNote: b.price_note ?? existing.priceNote,
            priceNoteEn: await autoFillEn(b.price_note ?? existing.priceNote, b.price_note_en ?? existing.priceNoteEn),
            coverImage,
            highlights: b.highlights ?? existing.highlights,
            highlightsEn: await autoFillEn(b.highlights ?? existing.highlights, b.highlights_en ?? existing.highlightsEn, true),
            includes: b.includes ?? existing.includes,
            includesEn: await autoFillEn(b.includes ?? existing.includes, b.includes_en ?? existing.includesEn, true),
            excludes: b.excludes ?? existing.excludes,
            excludesEn: await autoFillEn(b.excludes ?? existing.excludes, b.excludes_en ?? existing.excludesEn, true),
            isFeatured: b.is_featured ?? existing.isFeatured,
            isActive: b.is_active ?? existing.isActive,
            order: b.order ?? existing.order,
        },
    });
    await syncItinerary(id, b.itinerary_data);
    const full = await prisma_1.prisma.tourPackage.findUnique({
        where: { id },
        include: { itinerary: { orderBy: [{ dayNumber: 'asc' }, { id: 'asc' }] } },
    });
    res.json(serializePackageManage(full));
}
async function deletePackageManage(req, res) {
    await prisma_1.prisma.tourPackage.delete({ where: { id: Number(req.params.id) } });
    res.status(204).send();
}
// --- Guides CRUD ---
function serializeGuideManage(g) {
    return {
        id: g.id,
        name: g.name,
        role: g.role,
        role_en: g.roleEn,
        photo: (0, image_service_1.toMediaUrl)(g.photo),
        bio: g.bio,
        bio_en: g.bioEn,
        years_experience: g.yearsExperience,
        specialties: g.specialties,
        specialties_en: g.specialtiesEn,
        languages: g.languages,
        license_number: g.licenseNumber,
        license_issuer: g.licenseIssuer,
        certifications: g.certifications,
        certifications_en: g.certificationsEn,
        order: g.order,
        is_active: g.isActive,
    };
}
async function listGuidesManage(_req, res) {
    const rows = await prisma_1.prisma.guide.findMany({ orderBy: [{ order: 'asc' }, { id: 'asc' }] });
    res.json(rows.map(serializeGuideManage));
}
async function createGuideManage(req, res) {
    const b = req.body;
    const photo = req.file ? await (0, image_service_1.saveWebpImage)(req.file, 'guides') : '';
    const row = await prisma_1.prisma.guide.create({
        data: {
            name: b.name || 'Guide',
            role: b.role || 'Tour Guide',
            roleEn: await autoFillEn(b.role || 'Tour Guide', b.role_en),
            photo,
            bio: b.bio || '',
            bioEn: await autoFillEn(b.bio, b.bio_en),
            yearsExperience: b.years_experience ?? 0,
            specialties: b.specialties || '',
            specialtiesEn: await autoFillEn(b.specialties, b.specialties_en),
            languages: b.languages || '',
            licenseNumber: b.license_number || '',
            licenseIssuer: b.license_issuer || '',
            certifications: b.certifications || '',
            certificationsEn: await autoFillEn(b.certifications, b.certifications_en, true),
            order: b.order ?? 0,
            isActive: b.is_active ?? true,
        },
    });
    res.status(201).json(serializeGuideManage(row));
}
async function updateGuideManage(req, res) {
    const id = Number(req.params.id);
    const ex = await prisma_1.prisma.guide.findUnique({ where: { id } });
    if (!ex) {
        res.status(404).json({ detail: 'Guide tidak ditemukan.' });
        return;
    }
    const b = req.body;
    const photo = req.file ? await (0, image_service_1.saveWebpImage)(req.file, 'guides') : ex.photo;
    const row = await prisma_1.prisma.guide.update({
        where: { id },
        data: {
            name: b.name ?? ex.name,
            role: b.role ?? ex.role,
            roleEn: await autoFillEn(b.role ?? ex.role, b.role_en ?? ex.roleEn),
            photo,
            bio: b.bio ?? ex.bio,
            bioEn: await autoFillEn(b.bio ?? ex.bio, b.bio_en ?? ex.bioEn),
            yearsExperience: b.years_experience ?? ex.yearsExperience,
            specialties: b.specialties ?? ex.specialties,
            specialtiesEn: await autoFillEn(b.specialties ?? ex.specialties, b.specialties_en ?? ex.specialtiesEn),
            languages: b.languages ?? ex.languages,
            licenseNumber: b.license_number ?? ex.licenseNumber,
            licenseIssuer: b.license_issuer ?? ex.licenseIssuer,
            certifications: b.certifications ?? ex.certifications,
            certificationsEn: await autoFillEn(b.certifications ?? ex.certifications, b.certifications_en ?? ex.certificationsEn, true),
            order: b.order ?? ex.order,
            isActive: b.is_active ?? ex.isActive,
        },
    });
    res.json(serializeGuideManage(row));
}
async function deleteGuideManage(req, res) {
    await prisma_1.prisma.guide.delete({ where: { id: Number(req.params.id) } });
    res.status(204).send();
}
// --- Gallery Categories & Photos ---
async function listGalleryCategoriesManage(_req, res) {
    const rows = await prisma_1.prisma.galleryCategory.findMany({
        include: { _count: { select: { photos: true } } },
        orderBy: [{ order: 'asc' }, { name: 'asc' }],
    });
    res.json(rows.map((c) => ({
        id: c.id,
        name: c.name,
        name_en: c.nameEn,
        slug: c.slug,
        order: c.order,
        photo_count: c._count.photos,
    })));
}
async function createGalleryCategoryManage(req, res) {
    const b = req.body;
    const slug = b.slug?.trim() ||
        (await uniqueSlug(b.name || 'kategori', async (s) => Boolean(await prisma_1.prisma.galleryCategory.findUnique({ where: { slug: s } })), 'kategori'));
    const c = await prisma_1.prisma.galleryCategory.create({
        data: {
            name: b.name || 'Kategori',
            nameEn: await autoFillEn(b.name, b.name_en),
            slug,
            order: b.order ?? 0,
        },
    });
    res.status(201).json({ id: c.id, name: c.name, name_en: c.nameEn, slug: c.slug, order: c.order, photo_count: 0 });
}
async function deleteGalleryCategoryManage(req, res) {
    await prisma_1.prisma.galleryCategory.delete({ where: { id: Number(req.params.id) } });
    res.status(204).send();
}
async function listGalleryPhotosManage(_req, res) {
    const rows = await prisma_1.prisma.galleryPhoto.findMany({
        include: { category: true },
        orderBy: [{ order: 'asc' }, { createdAt: 'desc' }],
    });
    res.json(rows.map((ph) => ({
        id: ph.id,
        category: ph.categoryId,
        category_name: ph.category.name,
        image: (0, image_service_1.toMediaUrl)(ph.image),
        caption: ph.caption,
        caption_en: ph.captionEn,
        order: ph.order,
        created_at: ph.createdAt.toISOString(),
    })));
}
async function createGalleryPhotoManage(req, res) {
    if (!req.file || !req.body.category) {
        res.status(400).json({ detail: 'Kategori dan file gambar wajib diisi.' });
        return;
    }
    const image = await (0, image_service_1.saveWebpImage)(req.file, 'gallery');
    const ph = await prisma_1.prisma.galleryPhoto.create({
        data: {
            categoryId: Number(req.body.category),
            image,
            caption: req.body.caption || '',
            captionEn: await autoFillEn(req.body.caption, req.body.caption_en),
            order: req.body.order ?? 0,
        },
        include: { category: true },
    });
    res.status(201).json({
        id: ph.id,
        category: ph.categoryId,
        category_name: ph.category.name,
        image: (0, image_service_1.toMediaUrl)(ph.image),
        caption: ph.caption,
        caption_en: ph.captionEn,
        order: ph.order,
        created_at: ph.createdAt.toISOString(),
    });
}
async function deleteGalleryPhotoManage(req, res) {
    await prisma_1.prisma.galleryPhoto.delete({ where: { id: Number(req.params.id) } });
    res.status(204).send();
}
// --- Testimonials ---
function serializeTestimonialManage(t) {
    return {
        id: t.id,
        guest_name: t.guestName,
        origin: t.origin,
        origin_en: t.originEn,
        source: t.source,
        rating: t.rating,
        quote: t.quote,
        quote_en: t.quoteEn,
        package: t.packageId,
        package_name: t.package?.name || '',
        is_published: t.isPublished,
        order: t.order,
    };
}
async function listTestimonialsManage(_req, res) {
    const rows = await prisma_1.prisma.testimonial.findMany({
        include: { package: true },
        orderBy: [{ order: 'asc' }, { id: 'desc' }],
    });
    res.json(rows.map(serializeTestimonialManage));
}
async function createTestimonialManage(req, res) {
    const b = req.body;
    const row = await prisma_1.prisma.testimonial.create({
        data: {
            guestName: b.guest_name || 'Tamu',
            origin: b.origin || '',
            originEn: await autoFillEn(b.origin, b.origin_en),
            source: b.source || 'google',
            rating: b.rating ?? 5,
            quote: b.quote || '',
            quoteEn: await autoFillEn(b.quote, b.quote_en),
            packageId: b.package ?? null,
            isPublished: b.is_published ?? true,
            order: b.order ?? 0,
        },
        include: { package: true },
    });
    res.status(201).json(serializeTestimonialManage(row));
}
async function updateTestimonialManage(req, res) {
    const id = Number(req.params.id);
    const ex = await prisma_1.prisma.testimonial.findUnique({ where: { id } });
    if (!ex) {
        res.status(404).json({ detail: 'Testimoni tidak ditemukan.' });
        return;
    }
    const b = req.body;
    const row = await prisma_1.prisma.testimonial.update({
        where: { id },
        data: {
            guestName: b.guest_name ?? ex.guestName,
            origin: b.origin ?? ex.origin,
            originEn: await autoFillEn(b.origin ?? ex.origin, b.origin_en ?? ex.originEn),
            source: b.source ?? ex.source,
            rating: b.rating ?? ex.rating,
            quote: b.quote ?? ex.quote,
            quoteEn: await autoFillEn(b.quote ?? ex.quote, b.quote_en ?? ex.quoteEn),
            packageId: b.package !== undefined ? b.package : ex.packageId,
            isPublished: b.is_published ?? ex.isPublished,
            order: b.order ?? ex.order,
        },
        include: { package: true },
    });
    res.json(serializeTestimonialManage(row));
}
async function deleteTestimonialManage(req, res) {
    await prisma_1.prisma.testimonial.delete({ where: { id: Number(req.params.id) } });
    res.status(204).send();
}
// --- FAQs ---
function serializeFaqManage(f) {
    return {
        id: f.id,
        category: f.category,
        question: f.question,
        question_en: f.questionEn,
        answer: f.answer,
        answer_en: f.answerEn,
        order: f.order,
        is_published: f.isPublished,
    };
}
async function listFaqsManage(_req, res) {
    const rows = await prisma_1.prisma.fAQ.findMany({ orderBy: [{ category: 'asc' }, { order: 'asc' }, { id: 'asc' }] });
    res.json(rows.map(serializeFaqManage));
}
async function createFaqManage(req, res) {
    const b = req.body;
    const row = await prisma_1.prisma.fAQ.create({
        data: {
            category: b.category || 'general',
            question: b.question || '',
            questionEn: await autoFillEn(b.question, b.question_en),
            answer: b.answer || '',
            answerEn: await autoFillEn(b.answer, b.answer_en),
            order: b.order ?? 0,
            isPublished: b.is_published ?? true,
        },
    });
    res.status(201).json(serializeFaqManage(row));
}
async function updateFaqManage(req, res) {
    const id = Number(req.params.id);
    const ex = await prisma_1.prisma.fAQ.findUnique({ where: { id } });
    if (!ex) {
        res.status(404).json({ detail: 'FAQ tidak ditemukan.' });
        return;
    }
    const b = req.body;
    const row = await prisma_1.prisma.fAQ.update({
        where: { id },
        data: {
            category: b.category ?? ex.category,
            question: b.question ?? ex.question,
            questionEn: await autoFillEn(b.question ?? ex.question, b.question_en ?? ex.questionEn),
            answer: b.answer ?? ex.answer,
            answerEn: await autoFillEn(b.answer ?? ex.answer, b.answer_en ?? ex.answerEn),
            order: b.order ?? ex.order,
            isPublished: b.is_published ?? ex.isPublished,
        },
    });
    res.json(serializeFaqManage(row));
}
async function deleteFaqManage(req, res) {
    await prisma_1.prisma.fAQ.delete({ where: { id: Number(req.params.id) } });
    res.status(204).send();
}
// --- Blog Posts CRUD ---
function serializePostManage(p) {
    return {
        id: p.id,
        title: p.title,
        title_en: p.titleEn,
        slug: p.slug,
        excerpt: p.excerpt,
        excerpt_en: p.excerptEn,
        content: p.content,
        content_en: p.contentEn,
        cover_image: (0, image_service_1.toMediaUrl)(p.coverImage),
        author_name: p.authorName,
        destination_slug: p.destinationSlug,
        related_package: p.relatedPackageId,
        related_package_name: p.relatedPackage?.name || '',
        published_at: p.publishedAt.toISOString().slice(0, 10),
        updated_at: p.updatedAt.toISOString(),
        is_published: p.isPublished,
    };
}
async function listPostsManage(_req, res) {
    const rows = await prisma_1.prisma.blogPost.findMany({
        include: { relatedPackage: true },
        orderBy: [{ publishedAt: 'desc' }, { id: 'desc' }],
    });
    res.json(rows.map(serializePostManage));
}
async function createPostManage(req, res) {
    const b = req.body;
    const slug = b.slug?.trim() ||
        (await uniqueSlug(b.title || 'artikel', async (s) => Boolean(await prisma_1.prisma.blogPost.findUnique({ where: { slug: s } })), 'artikel'));
    const coverImage = req.file ? await (0, image_service_1.saveWebpImage)(req.file, 'blog') : '';
    const row = await prisma_1.prisma.blogPost.create({
        data: {
            title: b.title || 'Artikel',
            titleEn: await autoFillEn(b.title, b.title_en),
            slug,
            excerpt: b.excerpt || '',
            excerptEn: await autoFillEn(b.excerpt, b.excerpt_en),
            content: b.content || '',
            contentEn: await autoFillEn(b.content, b.content_en, true),
            coverImage,
            authorName: b.author_name || 'Rudi Borneo',
            destinationSlug: b.destination_slug || '',
            relatedPackageId: b.related_package ?? null,
            isPublished: b.is_published ?? true,
        },
        include: { relatedPackage: true },
    });
    res.status(201).json(serializePostManage(row));
}
async function updatePostManage(req, res) {
    const id = Number(req.params.id);
    const ex = await prisma_1.prisma.blogPost.findUnique({ where: { id } });
    if (!ex) {
        res.status(404).json({ detail: 'Artikel tidak ditemukan.' });
        return;
    }
    const b = req.body;
    const coverImage = req.file ? await (0, image_service_1.saveWebpImage)(req.file, 'blog') : ex.coverImage;
    const row = await prisma_1.prisma.blogPost.update({
        where: { id },
        data: {
            title: b.title ?? ex.title,
            titleEn: await autoFillEn(b.title ?? ex.title, b.title_en ?? ex.titleEn),
            excerpt: b.excerpt ?? ex.excerpt,
            excerptEn: await autoFillEn(b.excerpt ?? ex.excerpt, b.excerpt_en ?? ex.excerptEn),
            content: b.content ?? ex.content,
            contentEn: await autoFillEn(b.content ?? ex.content, b.content_en ?? ex.contentEn, true),
            coverImage,
            authorName: b.author_name ?? ex.authorName,
            destinationSlug: b.destination_slug ?? ex.destinationSlug,
            relatedPackageId: b.related_package !== undefined ? b.related_package : ex.relatedPackageId,
            isPublished: b.is_published ?? ex.isPublished,
        },
        include: { relatedPackage: true },
    });
    res.json(serializePostManage(row));
}
async function deletePostManage(req, res) {
    await prisma_1.prisma.blogPost.delete({ where: { id: Number(req.params.id) } });
    res.status(204).send();
}
// --- Inquiries ---
async function listInquiriesManage(_req, res) {
    const rows = await prisma_1.prisma.inquiry.findMany({
        include: { package: true },
        orderBy: [{ createdAt: 'desc' }],
    });
    res.json(rows.map((inq) => ({
        id: inq.id,
        name: inq.name,
        contact: inq.contact,
        email: inq.email,
        package: inq.packageId,
        package_name: inq.package?.name || '',
        is_custom_trip: inq.isCustomTrip,
        travel_date: inq.travelDate ? inq.travelDate.toISOString().slice(0, 10) : null,
        group_size: inq.groupSize,
        message: inq.message,
        status: inq.status,
        created_at: inq.createdAt.toISOString(),
    })));
}
async function updateInquiryManage(req, res) {
    const row = await prisma_1.prisma.inquiry.update({
        where: { id: Number(req.params.id) },
        data: { status: req.body.status },
    });
    res.json({ id: row.id, status: row.status });
}
async function deleteInquiryManage(req, res) {
    await prisma_1.prisma.inquiry.delete({ where: { id: Number(req.params.id) } });
    res.status(204).send();
}

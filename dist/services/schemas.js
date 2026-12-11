"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.inquiryUpdateSchema = exports.blogPostSchema = exports.faqSchema = exports.testimonialSchema = exports.galleryPhotoSchema = exports.galleryCategorySchema = exports.guideSchema = exports.packageSchema = exports.siteSettingSchema = exports.translateSchema = exports.chatSchema = exports.inquirySchema = exports.loginSchema = void 0;
const zod_1 = require("zod");
const boolField = zod_1.z
    .union([zod_1.z.boolean(), zod_1.z.string()])
    .optional()
    .transform((v) => {
    if (typeof v === 'boolean')
        return v;
    if (typeof v === 'string')
        return ['true', '1', 'yes', 'on'].includes(v.toLowerCase());
    return undefined;
});
const optInt = (fallback = 0) => zod_1.z.preprocess((v) => (v === '' || v === null || v === undefined ? fallback : Number(v)), zod_1.z.number().int().min(0));
exports.loginSchema = zod_1.z.object({
    username: zod_1.z.string().trim().min(1, 'Username wajib diisi.'),
    password: zod_1.z.string().min(1, 'Password wajib diisi.'),
});
exports.inquirySchema = zod_1.z.object({
    name: zod_1.z.string().trim().min(1, 'Nama wajib diisi.').max(100),
    contact: zod_1.z
        .string()
        .trim()
        .refine((v) => v.replace(/\D/g, '').length >= 8, 'Masukkan nomor WhatsApp/telepon yang valid.'),
    email: zod_1.z.string().trim().email('Email tidak valid.').optional().or(zod_1.z.literal('')),
    package: zod_1.z.string().trim().nullable().optional(),
    is_custom_trip: boolField.transform((v) => v ?? false),
    travel_date: zod_1.z
        .string()
        .nullable()
        .optional()
        .refine((v) => {
        if (!v)
            return true;
        const d = new Date(v);
        if (Number.isNaN(d.getTime()))
            return false;
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        return d >= today;
    }, 'Tanggal rencana tidak boleh di masa lalu.'),
    group_size: zod_1.z.preprocess((v) => (v === '' || v == null ? 1 : Number(v)), zod_1.z.number().int().min(1).max(500)),
    message: zod_1.z
        .string()
        .max(2000, 'Catatan terlalu panjang (maks. 2000 karakter).')
        .refine((v) => (v.toLowerCase().match(/http/g) || []).length <= 2, 'Terlalu banyak tautan.')
        .optional()
        .default(''),
    website: zod_1.z.string().optional().default(''),
});
exports.chatSchema = zod_1.z.object({
    message: zod_1.z.string().max(500, 'Pesan terlalu panjang (maks. 500 karakter).').optional().default(''),
    lang: zod_1.z.string().optional().default('id'),
});
exports.translateSchema = zod_1.z.object({
    source: zod_1.z.string().optional().default('id'),
    target: zod_1.z.string().optional().default('en'),
    items: zod_1.z
        .array(zod_1.z.object({
        key: zod_1.z.string().min(1),
        text: zod_1.z.string().optional().default(''),
        multiline: zod_1.z.boolean().optional().default(false),
    }))
        .max(40),
});
exports.siteSettingSchema = zod_1.z.object({
    brand_name: zod_1.z.string().trim().min(1).max(100).optional(),
    tagline: zod_1.z.string().max(200).optional(),
    tagline_en: zod_1.z.string().max(200).optional(),
    hero_title: zod_1.z.string().max(200).optional(),
    hero_title_en: zod_1.z.string().max(200).optional(),
    hero_subtitle: zod_1.z.string().optional(),
    hero_subtitle_en: zod_1.z.string().optional(),
    whatsapp_number: zod_1.z
        .string()
        .regex(/^\d{8,16}$/, 'Hanya angka internasional tanpa +, contoh: 6281234567890')
        .optional(),
    contact_email: zod_1.z.string().email().optional().or(zod_1.z.literal('')),
    address: zod_1.z.string().max(255).optional(),
    address_en: zod_1.z.string().max(255).optional(),
    facebook_url: zod_1.z.string().url().optional().or(zod_1.z.literal('')),
    facebook_page_name: zod_1.z.string().max(120).optional(),
    instagram_url: zod_1.z.string().url().optional().or(zod_1.z.literal('')),
    tripadvisor_url: zod_1.z.string().url().optional().or(zod_1.z.literal('')),
    google_review_url: zod_1.z.string().url().optional().or(zod_1.z.literal('')),
    guests_served: optInt(0).optional(),
    tours_completed: optInt(0).optional(),
    years_experience: optInt(0).optional(),
    average_rating: zod_1.z.preprocess((v) => (v === '' || v == null ? undefined : Number(v)), zod_1.z.number().min(1).max(5).optional()),
    terms_conditions: zod_1.z.string().optional(),
    terms_conditions_en: zod_1.z.string().optional(),
    meta_title: zod_1.z.string().max(120).optional(),
    meta_title_en: zod_1.z.string().max(120).optional(),
    meta_description: zod_1.z.string().max(255).optional(),
    meta_description_en: zod_1.z.string().max(255).optional(),
    google_analytics_id: zod_1.z.string().max(40).optional(),
});
exports.packageSchema = zod_1.z.object({
    name: zod_1.z.string().trim().min(1).max(150).optional(),
    name_en: zod_1.z.string().max(150).optional(),
    slug: zod_1.z.string().max(170).optional(),
    category: zod_1.z.string().max(20).optional(),
    destination: zod_1.z.string().trim().min(1).max(150).optional(),
    destination_en: zod_1.z.string().max(150).optional(),
    summary: zod_1.z.string().trim().min(1).max(255).optional(),
    summary_en: zod_1.z.string().max(255).optional(),
    description: zod_1.z.string().optional(),
    description_en: zod_1.z.string().optional(),
    duration_days: zod_1.z.preprocess((v) => (v === '' || v == null ? undefined : Number(v)), zod_1.z.number().int().min(1).optional()),
    duration_nights: optInt(0).optional(),
    price_from: zod_1.z.preprocess((v) => (v === '' || v == null ? undefined : Number(v)), zod_1.z.number().int().min(0).optional()),
    price_note: zod_1.z.string().max(120).optional(),
    price_note_en: zod_1.z.string().max(120).optional(),
    highlights: zod_1.z.string().optional(),
    highlights_en: zod_1.z.string().optional(),
    includes: zod_1.z.string().optional(),
    includes_en: zod_1.z.string().optional(),
    excludes: zod_1.z.string().optional(),
    excludes_en: zod_1.z.string().optional(),
    is_featured: boolField,
    is_active: boolField,
    order: optInt(0).optional(),
    itinerary_data: zod_1.z.string().optional(),
});
exports.guideSchema = zod_1.z.object({
    name: zod_1.z.string().trim().min(1).max(100).optional(),
    role: zod_1.z.string().max(100).optional(),
    role_en: zod_1.z.string().max(100).optional(),
    bio: zod_1.z.string().optional(),
    bio_en: zod_1.z.string().optional(),
    years_experience: optInt(0).optional(),
    specialties: zod_1.z.string().max(255).optional(),
    specialties_en: zod_1.z.string().max(255).optional(),
    languages: zod_1.z.string().max(200).optional(),
    license_number: zod_1.z.string().max(100).optional(),
    license_issuer: zod_1.z.string().max(150).optional(),
    certifications: zod_1.z.string().optional(),
    certifications_en: zod_1.z.string().optional(),
    order: optInt(0).optional(),
    is_active: boolField,
});
exports.galleryCategorySchema = zod_1.z.object({
    name: zod_1.z.string().trim().min(1).max(100).optional(),
    name_en: zod_1.z.string().max(100).optional(),
    slug: zod_1.z.string().max(120).optional(),
    order: optInt(0).optional(),
});
exports.galleryPhotoSchema = zod_1.z.object({
    category: zod_1.z.preprocess((v) => (v === '' || v == null ? undefined : Number(v)), zod_1.z.number().int().positive().optional()),
    caption: zod_1.z.string().max(160).optional(),
    caption_en: zod_1.z.string().max(160).optional(),
    order: optInt(0).optional(),
});
exports.testimonialSchema = zod_1.z.object({
    guest_name: zod_1.z.string().trim().min(1).max(100).optional(),
    origin: zod_1.z.string().max(100).optional(),
    origin_en: zod_1.z.string().max(100).optional(),
    source: zod_1.z.enum(['google', 'tripadvisor', 'whatsapp', 'other']).optional(),
    rating: zod_1.z.preprocess((v) => (v === '' || v == null ? undefined : Number(v)), zod_1.z.number().int().min(1).max(5).optional()),
    quote: zod_1.z.string().optional(),
    quote_en: zod_1.z.string().optional(),
    package: zod_1.z.preprocess((v) => (v === '' || v == null ? null : Number(v)), zod_1.z.number().int().nullable().optional()),
    is_published: boolField,
    order: optInt(0).optional(),
});
exports.faqSchema = zod_1.z.object({
    category: zod_1.z.enum(['policy', 'payment', 'packing', 'general']).optional(),
    question: zod_1.z.string().trim().min(1).max(250).optional(),
    question_en: zod_1.z.string().max(250).optional(),
    answer: zod_1.z.string().optional(),
    answer_en: zod_1.z.string().optional(),
    order: optInt(0).optional(),
    is_published: boolField,
});
exports.blogPostSchema = zod_1.z.object({
    title: zod_1.z.string().trim().min(1).max(180).optional(),
    title_en: zod_1.z.string().max(180).optional(),
    slug: zod_1.z.string().max(180).optional(),
    excerpt: zod_1.z.string().trim().min(1).max(260).optional(),
    excerpt_en: zod_1.z.string().max(260).optional(),
    content: zod_1.z.string().optional(),
    content_en: zod_1.z.string().optional(),
    author_name: zod_1.z.string().max(100).optional(),
    destination_slug: zod_1.z.string().max(100).optional(),
    related_package: zod_1.z.preprocess((v) => (v === '' || v == null ? null : Number(v)), zod_1.z.number().int().nullable().optional()),
    is_published: boolField,
});
exports.inquiryUpdateSchema = zod_1.z.object({
    status: zod_1.z.enum(['new', 'contacted', 'closed']),
});

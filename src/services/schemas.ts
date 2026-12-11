import { z } from 'zod'

const boolField = z
  .union([z.boolean(), z.string()])
  .optional()
  .transform((v) => {
    if (typeof v === 'boolean') return v
    if (typeof v === 'string') return ['true', '1', 'yes', 'on'].includes(v.toLowerCase())
    return undefined
  })

const optInt = (fallback = 0) =>
  z.preprocess(
    (v) => (v === '' || v === null || v === undefined ? fallback : Number(v)),
    z.number().int().min(0)
  )

export const loginSchema = z.object({
  username: z.string().trim().min(1, 'Username wajib diisi.'),
  password: z.string().min(1, 'Password wajib diisi.'),
})

export const inquirySchema = z.object({
  name: z.string().trim().min(1, 'Nama wajib diisi.').max(100),
  contact: z
    .string()
    .trim()
    .refine((v) => v.replace(/\D/g, '').length >= 8, 'Masukkan nomor WhatsApp/telepon yang valid.'),
  email: z.string().trim().email('Email tidak valid.').optional().or(z.literal('')),
  package: z.string().trim().nullable().optional(),
  is_custom_trip: boolField.transform((v) => v ?? false),
  travel_date: z
    .string()
    .nullable()
    .optional()
    .refine((v) => {
      if (!v) return true
      const d = new Date(v)
      if (Number.isNaN(d.getTime())) return false
      const today = new Date()
      today.setHours(0, 0, 0, 0)
      return d >= today
    }, 'Tanggal rencana tidak boleh di masa lalu.'),
  group_size: z.preprocess((v) => (v === '' || v == null ? 1 : Number(v)), z.number().int().min(1).max(500)),
  message: z
    .string()
    .max(2000, 'Catatan terlalu panjang (maks. 2000 karakter).')
    .refine((v) => (v.toLowerCase().match(/http/g) || []).length <= 2, 'Terlalu banyak tautan.')
    .optional()
    .default(''),
  website: z.string().optional().default(''),
})

export const chatSchema = z.object({
  message: z.string().max(500, 'Pesan terlalu panjang (maks. 500 karakter).').optional().default(''),
  lang: z.string().optional().default('id'),
})

export const translateSchema = z.object({
  source: z.string().optional().default('id'),
  target: z.string().optional().default('en'),
  items: z
    .array(
      z.object({
        key: z.string().min(1),
        text: z.string().optional().default(''),
        multiline: z.boolean().optional().default(false),
      })
    )
    .max(40),
})

export const siteSettingSchema = z.object({
  brand_name: z.string().trim().min(1).max(100).optional(),
  tagline: z.string().max(200).optional(),
  tagline_en: z.string().max(200).optional(),
  hero_title: z.string().max(200).optional(),
  hero_title_en: z.string().max(200).optional(),
  hero_subtitle: z.string().optional(),
  hero_subtitle_en: z.string().optional(),
  whatsapp_number: z
    .string()
    .regex(/^\d{8,16}$/, 'Hanya angka internasional tanpa +, contoh: 6281234567890')
    .optional(),
  contact_email: z.string().email().optional().or(z.literal('')),
  address: z.string().max(255).optional(),
  address_en: z.string().max(255).optional(),
  facebook_url: z.string().url().optional().or(z.literal('')),
  facebook_page_name: z.string().max(120).optional(),
  instagram_url: z.string().url().optional().or(z.literal('')),
  tripadvisor_url: z.string().url().optional().or(z.literal('')),
  google_review_url: z.string().url().optional().or(z.literal('')),
  guests_served: optInt(0).optional(),
  tours_completed: optInt(0).optional(),
  years_experience: optInt(0).optional(),
  average_rating: z.preprocess(
    (v) => (v === '' || v == null ? undefined : Number(v)),
    z.number().min(1).max(5).optional()
  ),
  terms_conditions: z.string().optional(),
  terms_conditions_en: z.string().optional(),
  meta_title: z.string().max(120).optional(),
  meta_title_en: z.string().max(120).optional(),
  meta_description: z.string().max(255).optional(),
  meta_description_en: z.string().max(255).optional(),
  google_analytics_id: z.string().max(40).optional(),
})

export const packageSchema = z.object({
  name: z.string().trim().min(1).max(150).optional(),
  name_en: z.string().max(150).optional(),
  slug: z.string().max(170).optional(),
  category: z.string().max(20).optional(),
  destination: z.string().trim().min(1).max(150).optional(),
  destination_en: z.string().max(150).optional(),
  summary: z.string().trim().min(1).max(255).optional(),
  summary_en: z.string().max(255).optional(),
  description: z.string().optional(),
  description_en: z.string().optional(),
  duration_days: z.preprocess((v) => (v === '' || v == null ? undefined : Number(v)), z.number().int().min(1).optional()),
  duration_nights: optInt(0).optional(),
  price_from: z.preprocess((v) => (v === '' || v == null ? undefined : Number(v)), z.number().int().min(0).optional()),
  price_note: z.string().max(120).optional(),
  price_note_en: z.string().max(120).optional(),
  highlights: z.string().optional(),
  highlights_en: z.string().optional(),
  includes: z.string().optional(),
  includes_en: z.string().optional(),
  excludes: z.string().optional(),
  excludes_en: z.string().optional(),
  is_featured: boolField,
  is_active: boolField,
  order: optInt(0).optional(),
  itinerary_data: z.string().optional(),
})

export const guideSchema = z.object({
  name: z.string().trim().min(1).max(100).optional(),
  role: z.string().max(100).optional(),
  role_en: z.string().max(100).optional(),
  bio: z.string().optional(),
  bio_en: z.string().optional(),
  years_experience: optInt(0).optional(),
  specialties: z.string().max(255).optional(),
  specialties_en: z.string().max(255).optional(),
  languages: z.string().max(200).optional(),
  license_number: z.string().max(100).optional(),
  license_issuer: z.string().max(150).optional(),
  certifications: z.string().optional(),
  certifications_en: z.string().optional(),
  order: optInt(0).optional(),
  is_active: boolField,
})

export const galleryCategorySchema = z.object({
  name: z.string().trim().min(1).max(100).optional(),
  name_en: z.string().max(100).optional(),
  slug: z.string().max(120).optional(),
  order: optInt(0).optional(),
})

export const galleryPhotoSchema = z.object({
  category: z.preprocess((v) => (v === '' || v == null ? undefined : Number(v)), z.number().int().positive().optional()),
  caption: z.string().max(160).optional(),
  caption_en: z.string().max(160).optional(),
  order: optInt(0).optional(),
})

export const testimonialSchema = z.object({
  guest_name: z.string().trim().min(1).max(100).optional(),
  origin: z.string().max(100).optional(),
  origin_en: z.string().max(100).optional(),
  source: z.enum(['google', 'tripadvisor', 'whatsapp', 'other']).optional(),
  rating: z.preprocess((v) => (v === '' || v == null ? undefined : Number(v)), z.number().int().min(1).max(5).optional()),
  quote: z.string().optional(),
  quote_en: z.string().optional(),
  package: z.preprocess((v) => (v === '' || v == null ? null : Number(v)), z.number().int().nullable().optional()),
  is_published: boolField,
  order: optInt(0).optional(),
})

export const faqSchema = z.object({
  category: z.enum(['policy', 'payment', 'packing', 'general']).optional(),
  question: z.string().trim().min(1).max(250).optional(),
  question_en: z.string().max(250).optional(),
  answer: z.string().optional(),
  answer_en: z.string().optional(),
  order: optInt(0).optional(),
  is_published: boolField,
})

export const blogPostSchema = z.object({
  title: z.string().trim().min(1).max(180).optional(),
  title_en: z.string().max(180).optional(),
  slug: z.string().max(180).optional(),
  excerpt: z.string().trim().min(1).max(260).optional(),
  excerpt_en: z.string().max(260).optional(),
  content: z.string().optional(),
  content_en: z.string().optional(),
  author_name: z.string().max(100).optional(),
  destination_slug: z.string().max(100).optional(),
  related_package: z.preprocess((v) => (v === '' || v == null ? null : Number(v)), z.number().int().nullable().optional()),
  is_published: boolField,
})

export const inquiryUpdateSchema = z.object({
  status: z.enum(['new', 'contacted', 'closed']),
})

import type { Request } from 'express'
import { toMediaUrl } from './image.service'

export type Lang = 'id' | 'en'

export const CATEGORY_LABELS_ID: Record<string, string> = {
  trekking: 'Trekking & Petualangan',
  culture: 'Budaya & Sejarah',
  culinary: 'Kuliner',
  nature: 'Alam & Pantai',
  city: 'City Tour',
  other: 'Lainnya',
}

export const CATEGORY_LABELS_EN: Record<string, string> = {
  trekking: 'Trekking & Adventure',
  culture: 'Culture & Heritage',
  culinary: 'Culinary',
  nature: 'Nature & Wildlife',
  city: 'City Tour',
  other: 'Other',
}

export const FAQ_LABELS_ID: Record<string, string> = {
  policy: 'Pembatalan & Reschedule',
  payment: 'Pembayaran & DP',
  packing: 'Perlengkapan Pribadi',
  general: 'Umum',
}

export const FAQ_LABELS_EN: Record<string, string> = {
  policy: 'Cancellation & Reschedule',
  payment: 'Payment & Deposit',
  packing: 'Personal Gear',
  general: 'General',
}

export const SOURCE_LABELS_ID: Record<string, string> = {
  google: 'Google Review',
  tripadvisor: 'TripAdvisor',
  whatsapp: 'WhatsApp',
  other: 'Lainnya',
}

export const SOURCE_LABELS_EN: Record<string, string> = {
  google: 'Google Review',
  tripadvisor: 'TripAdvisor',
  whatsapp: 'WhatsApp',
  other: 'Other',
}

export function getLang(req: Request): Lang {
  const raw = String(req.query.lang || req.headers['accept-language'] || 'id').toLowerCase()
  return raw.startsWith('en') ? 'en' : 'id'
}

export function pick(idVal: string | null | undefined, enVal: string | null | undefined, lang: Lang): string {
  if (lang === 'en' && enVal) return enVal
  return idVal || enVal || ''
}

export function lines(text: string | null | undefined): string[] {
  return (text || '')
    .split(/\r?\n/)
    .map((ln) => ln.replace(/^[\s\-•\t]+/, '').trim())
    .filter(Boolean)
}

export function csv(text: string | null | undefined): string[] {
  return (text || '')
    .split(',')
    .map((p) => p.trim())
    .filter(Boolean)
}

export function durationLabel(days: number, nights: number, lang: Lang): string {
  if (lang === 'en') {
    if (days <= 1 && !nights) return '1 Day'
    const d = days === 1 ? 'Day' : 'Days'
    const n = nights === 1 ? 'Night' : 'Nights'
    return nights ? `${days} ${d} ${nights} ${n}` : `${days} ${d}`
  }
  if (days <= 1 && !nights) return '1 Hari'
  return nights ? `${days} Hari ${nights} Malam` : `${days} Hari`
}

export function slugify(text: string): string {
  return (text || '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

// Serializers yang menghasilkan struktur JSON persis seperti API sebelumnya
export function serializeSitePublic(s: any, lang: Lang) {
  return {
    brand_name: s.brandName,
    tagline: pick(s.tagline, s.taglineEn, lang),
    hero_title: pick(s.heroTitle, s.heroTitleEn, lang),
    hero_subtitle: pick(s.heroSubtitle, s.heroSubtitleEn, lang),
    hero_image: toMediaUrl(s.heroImage),
    whatsapp_number: s.whatsappNumber,
    contact_email: s.contactEmail,
    address: pick(s.address, s.addressEn, lang),
    facebook_url: s.facebookUrl,
    facebook_page_name: s.facebookPageName,
    instagram_url: s.instagramUrl,
    tripadvisor_url: s.tripadvisorUrl,
    google_review_url: s.googleReviewUrl,
    stats: {
      guests_served: s.guestsServed,
      tours_completed: s.toursCompleted,
      years_experience: s.yearsExperience,
      average_rating: Number(s.averageRating),
    },
    terms: lines(pick(s.termsConditions, s.termsConditionsEn, lang)),
    meta_title: pick(s.metaTitle, s.metaTitleEn, lang),
    meta_description: pick(s.metaDescription, s.metaDescriptionEn, lang),
    og_image: toMediaUrl(s.ogImage),
    google_analytics_id: s.googleAnalyticsId,
  }
}

export function serializeGuidePublic(g: any, lang: Lang) {
  return {
    id: g.id,
    name: g.name,
    role: pick(g.role, g.roleEn, lang),
    photo: toMediaUrl(g.photo),
    bio: pick(g.bio, g.bioEn, lang),
    years_experience: g.yearsExperience,
    specialties: csv(pick(g.specialties, g.specialtiesEn, lang)),
    languages: csv(g.languages),
    license_number: g.licenseNumber,
    license_issuer: g.licenseIssuer,
    certifications: lines(pick(g.certifications, g.certificationsEn, lang)),
  }
}

export function serializePackageListPublic(p: any, lang: Lang) {
  return {
    id: p.id,
    slug: p.slug,
    name: pick(p.name, p.nameEn, lang),
    summary: pick(p.summary, p.summaryEn, lang),
    destination: pick(p.destination, p.destinationEn, lang),
    category: p.category,
    category_label:
      lang === 'en'
        ? CATEGORY_LABELS_EN[p.category] || p.category
        : CATEGORY_LABELS_ID[p.category] || p.category,
    duration_days: p.durationDays,
    duration_nights: p.durationNights,
    duration_label: durationLabel(p.durationDays, p.durationNights, lang),
    price_from: String(p.priceFrom),
    price_note: pick(p.priceNote, p.priceNoteEn, lang),
    cover_image: toMediaUrl(p.coverImage),
    highlights: lines(pick(p.highlights, p.highlightsEn, lang)).slice(0, 4),
    is_featured: p.isFeatured,
  }
}

export function serializeTestimonialPublic(t: any, lang: Lang) {
  return {
    id: t.id,
    guest_name: t.guestName,
    origin: pick(t.origin, t.originEn, lang),
    source: t.source,
    source_label:
      lang === 'en' ? SOURCE_LABELS_EN[t.source] || t.source : SOURCE_LABELS_ID[t.source] || t.source,
    rating: t.rating,
    quote: pick(t.quote, t.quoteEn, lang),
    package_name: t.package ? pick(t.package.name, t.package.nameEn, lang) : null,
    trip_date: t.tripDate ? t.tripDate.toISOString().slice(0, 10) : null,
  }
}

export function serializePackageDetailPublic(p: any, lang: Lang) {
  return {
    ...serializePackageListPublic(p, lang),
    highlights: lines(pick(p.highlights, p.highlightsEn, lang)),
    description: pick(p.description, p.descriptionEn, lang),
    includes: lines(pick(p.includes, p.includesEn, lang)),
    excludes: lines(pick(p.excludes, p.excludesEn, lang)),
    itinerary: (p.itinerary || []).map((it: any) => ({
      day_number: it.dayNumber,
      title: pick(it.title, it.titleEn, lang),
      description: pick(it.description, it.descriptionEn, lang),
    })),
    images: (p.images || []).map((im: any) => ({
      id: im.id,
      image: toMediaUrl(im.image),
      caption: im.caption,
    })),
    reviews: (p.testimonials || []).map((t: any) => serializeTestimonialPublic(t, lang)),
  }
}

export function serializePhotoPublic(ph: any, lang: Lang) {
  return {
    id: ph.id,
    image: toMediaUrl(ph.image),
    caption: pick(ph.caption, ph.captionEn, lang),
    category_id: ph.category.id,
    category_slug: ph.category.slug,
    category_name: pick(ph.category.name, ph.category.nameEn, lang),
  }
}

export function serializeFaqPublic(f: any, lang: Lang) {
  return {
    id: f.id,
    category: f.category,
    category_label:
      lang === 'en' ? FAQ_LABELS_EN[f.category] || f.category : FAQ_LABELS_ID[f.category] || f.category,
    question: pick(f.question, f.questionEn, lang),
    answer: pick(f.answer, f.answerEn, lang),
  }
}

export function serializePostPublic(post: any, lang: Lang) {
  return {
    id: post.id,
    slug: post.slug,
    title: pick(post.title, post.titleEn, lang),
    excerpt: pick(post.excerpt, post.excerptEn, lang),
    content: pick(post.content, post.contentEn, lang),
    cover_image: toMediaUrl(post.coverImage),
    author_name: post.authorName,
    destination_slug: post.destinationSlug,
    related_package_slug: post.relatedPackage?.slug || '',
    related_package_name: post.relatedPackage
      ? pick(post.relatedPackage.name, post.relatedPackage.nameEn, lang)
      : '',
    published_at: post.publishedAt.toISOString().slice(0, 10),
    updated_at: post.updatedAt.toISOString(),
  }
}

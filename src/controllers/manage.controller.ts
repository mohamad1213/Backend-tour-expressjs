import bcrypt from 'bcryptjs'
import type { Request, Response } from 'express'
import jwt from 'jsonwebtoken'
import { env } from '../config/env'
import { prisma } from '../config/prisma'
import { slugify } from '../services/i18n.service'
import { saveWebpImage, toMediaUrl } from '../services/image.service'
import { translateValue } from '../services/translator.service'

async function uniqueSlug(
  baseText: string,
  checkExists: (slug: string) => Promise<boolean>,
  fallbackPrefix = 'item'
): Promise<string> {
  const base = slugify(baseText).slice(0, 155) || fallbackPrefix
  let slug = base
  let n = 2
  while (await checkExists(slug)) {
    slug = `${base}-${n}`
    n++
  }
  return slug
}

async function autoFillEn(idVal: string | undefined, enVal: string | undefined, multiline = false): Promise<string> {
  const cleanEn = (enVal || '').trim()
  if (cleanEn) return cleanEn
  const cleanId = (idVal || '').trim()
  if (!cleanId) return ''
  return (await translateValue(cleanId, 'id', 'en', multiline)) || ''
}

function serializeSiteManage(s: any) {
  return {
    id: s.id,
    brand_name: s.brandName,
    tagline: s.tagline,
    tagline_en: s.taglineEn,
    hero_title: s.heroTitle,
    hero_title_en: s.heroTitleEn,
    hero_subtitle: s.heroSubtitle,
    hero_subtitle_en: s.heroSubtitleEn,
    hero_image: toMediaUrl(s.heroImage),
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
    og_image: toMediaUrl(s.ogImage),
    google_analytics_id: s.googleAnalyticsId,
  }
}

function serializePackageManage(p: any) {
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
    cover_image: toMediaUrl(p.coverImage),
    highlights: p.highlights,
    highlights_en: p.highlightsEn,
    includes: p.includes,
    includes_en: p.includesEn,
    excludes: p.excludes,
    excludes_en: p.excludesEn,
    is_featured: p.isFeatured,
    is_active: p.isActive,
    order: p.order,
    itinerary: (p.itinerary || []).map((d: any) => ({
      id: d.id,
      day_number: d.dayNumber,
      title: d.title,
      title_en: d.titleEn,
      description: d.description,
      description_en: d.descriptionEn,
    })),
  }
}

export async function login(req: Request, res: Response) {
  const { username, password } = req.body
  const user = await prisma.user.findUnique({ where: { username } })
  if (!user || !user.isActive || !user.isStaff) {
    res.status(401).json({ detail: 'Username atau password salah.' })
    return
  }

  const ok = await bcrypt.compare(password, user.password)
  if (!ok) {
    res.status(401).json({ detail: 'Username atau password salah.' })
    return
  }

  const token = jwt.sign({ sub: user.id, username: user.username }, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn as jwt.SignOptions['expiresIn'],
  })

  res.json({
    token,
    user: { username: user.username, is_superuser: user.isSuperuser },
  })
}

export async function overview(req: Request, res: Response) {
  const [packages, categories, photos, guides, testimonials, faqs, posts, inquiriesNew, inquiriesTotal] =
    await Promise.all([
      prisma.tourPackage.count(),
      prisma.galleryCategory.count(),
      prisma.galleryPhoto.count(),
      prisma.guide.count(),
      prisma.testimonial.count(),
      prisma.fAQ.count(),
      prisma.blogPost.count(),
      prisma.inquiry.count({ where: { status: 'new' } }),
      prisma.inquiry.count(),
    ])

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
  })
}

export async function translateBatch(req: Request, res: Response) {
  const { items, source, target } = req.body
  const translations: Record<string, string> = {}
  for (const item of items) {
    translations[item.key] = await translateValue(item.text || '', source, target, Boolean(item.multiline))
  }
  res.json({ translations })
}

export async function getSiteManage(_req: Request, res: Response) {
  const s = await prisma.siteSetting.upsert({ where: { id: 1 }, update: {}, create: { id: 1 } })
  res.json(serializeSiteManage(s))
}

export async function updateSiteManage(req: Request, res: Response) {
  const b = req.body
  const current = await prisma.siteSetting.upsert({ where: { id: 1 }, update: {}, create: { id: 1 } })

  const files = (req.files as Record<string, Express.Multer.File[]> | undefined) || {}
  const heroFile = files.hero_image?.[0]
  const ogFile = files.og_image?.[0]

  const heroImage = heroFile ? await saveWebpImage(heroFile, 'site') : current.heroImage
  const ogImage = ogFile ? await saveWebpImage(ogFile, 'site') : current.ogImage

  const updated = await prisma.siteSetting.update({
    where: { id: 1 },
    data: {
      brandName: b.brand_name ?? current.brandName,
      tagline: b.tagline ?? current.tagline,
      taglineEn: await autoFillEn(b.tagline ?? current.tagline, b.tagline_en ?? current.taglineEn),
      heroTitle: b.hero_title ?? current.heroTitle,
      heroTitleEn: await autoFillEn(b.hero_title ?? current.heroTitle, b.hero_title_en ?? current.heroTitleEn),
      heroSubtitle: b.hero_subtitle ?? current.heroSubtitle,
      heroSubtitleEn: await autoFillEn(
        b.hero_subtitle ?? current.heroSubtitle,
        b.hero_subtitle_en ?? current.heroSubtitleEn
      ),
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
      termsConditionsEn: await autoFillEn(
        b.terms_conditions ?? current.termsConditions,
        b.terms_conditions_en ?? current.termsConditionsEn,
        true
      ),
      metaTitle: b.meta_title ?? current.metaTitle,
      metaTitleEn: await autoFillEn(b.meta_title ?? current.metaTitle, b.meta_title_en ?? current.metaTitleEn),
      metaDescription: b.meta_description ?? current.metaDescription,
      metaDescriptionEn: await autoFillEn(
        b.meta_description ?? current.metaDescription,
        b.meta_description_en ?? current.metaDescriptionEn
      ),
      googleAnalyticsId: b.google_analytics_id ?? current.googleAnalyticsId,
    },
  })

  res.json(serializeSiteManage(updated))
}

// --- Packages CRUD ---
export async function listPackagesManage(_req: Request, res: Response) {
  const rows = await prisma.tourPackage.findMany({
    include: { itinerary: { orderBy: [{ dayNumber: 'asc' }, { id: 'asc' }] } },
    orderBy: [{ order: 'asc' }, { createdAt: 'desc' }],
  })
  res.json(rows.map(serializePackageManage))
}

async function syncItinerary(packageId: number, raw: string | undefined) {
  if (raw === undefined || raw === '') return
  const parsed = JSON.parse(raw)
  if (!Array.isArray(parsed)) return
  await prisma.itineraryDay.deleteMany({ where: { packageId } })
  for (let i = 0; i < parsed.length; i++) {
    const item = parsed[i]
    const title = String(item.title || '').trim()
    const description = String(item.description || '').trim()
    if (!title && !description) continue
    await prisma.itineraryDay.create({
      data: {
        packageId,
        dayNumber: Math.max(1, Number(item.day_number || i + 1)),
        title: title || `Hari ${i + 1}`,
        titleEn: await autoFillEn(title, item.title_en),
        description: description || title,
        descriptionEn: await autoFillEn(description || title, item.description_en),
      },
    })
  }
}

export async function createPackageManage(req: Request, res: Response) {
  const b = req.body
  if (!b.name || !b.destination || !b.summary || b.price_from === undefined) {
    res.status(400).json({ detail: 'Nama, destinasi, ringkasan, dan harga wajib diisi.' })
    return
  }

  const slug =
    b.slug?.trim() ||
    (await uniqueSlug(
      b.name,
      async (s) => Boolean(await prisma.tourPackage.findUnique({ where: { slug: s } })),
      'paket'
    ))
  const coverImage = req.file ? await saveWebpImage(req.file, 'packages') : ''

  const created = await prisma.tourPackage.create({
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
  })

  await syncItinerary(created.id, b.itinerary_data)
  const full = await prisma.tourPackage.findUnique({
    where: { id: created.id },
    include: { itinerary: { orderBy: [{ dayNumber: 'asc' }, { id: 'asc' }] } },
  })
  res.status(201).json(serializePackageManage(full))
}

export async function updatePackageManage(req: Request, res: Response) {
  const id = Number(req.params.id)
  const existing = await prisma.tourPackage.findUnique({ where: { id } })
  if (!existing) {
    res.status(404).json({ detail: 'Paket tidak ditemukan.' })
    return
  }

  const b = req.body
  const coverImage = req.file ? await saveWebpImage(req.file, 'packages') : existing.coverImage

  await prisma.tourPackage.update({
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
  })

  await syncItinerary(id, b.itinerary_data)
  const full = await prisma.tourPackage.findUnique({
    where: { id },
    include: { itinerary: { orderBy: [{ dayNumber: 'asc' }, { id: 'asc' }] } },
  })
  res.json(serializePackageManage(full))
}

export async function deletePackageManage(req: Request, res: Response) {
  await prisma.tourPackage.delete({ where: { id: Number(req.params.id) } })
  res.status(204).send()
}

// --- Guides CRUD ---
function serializeGuideManage(g: any) {
  return {
    id: g.id,
    name: g.name,
    role: g.role,
    role_en: g.roleEn,
    photo: toMediaUrl(g.photo),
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
  }
}

export async function listGuidesManage(_req: Request, res: Response) {
  const rows = await prisma.guide.findMany({ orderBy: [{ order: 'asc' }, { id: 'asc' }] })
  res.json(rows.map(serializeGuideManage))
}

export async function createGuideManage(req: Request, res: Response) {
  const b = req.body
  const photo = req.file ? await saveWebpImage(req.file, 'guides') : ''
  const row = await prisma.guide.create({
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
  })
  res.status(201).json(serializeGuideManage(row))
}

export async function updateGuideManage(req: Request, res: Response) {
  const id = Number(req.params.id)
  const ex = await prisma.guide.findUnique({ where: { id } })
  if (!ex) {
    res.status(404).json({ detail: 'Guide tidak ditemukan.' })
    return
  }
  const b = req.body
  const photo = req.file ? await saveWebpImage(req.file, 'guides') : ex.photo
  const row = await prisma.guide.update({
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
  })
  res.json(serializeGuideManage(row))
}

export async function deleteGuideManage(req: Request, res: Response) {
  await prisma.guide.delete({ where: { id: Number(req.params.id) } })
  res.status(204).send()
}

// --- Gallery Categories & Photos ---
export async function listGalleryCategoriesManage(_req: Request, res: Response) {
  const rows = await prisma.galleryCategory.findMany({
    include: { _count: { select: { photos: true } } },
    orderBy: [{ order: 'asc' }, { name: 'asc' }],
  })
  res.json(
    rows.map((c) => ({
      id: c.id,
      name: c.name,
      name_en: c.nameEn,
      slug: c.slug,
      order: c.order,
      photo_count: c._count.photos,
    }))
  )
}

export async function createGalleryCategoryManage(req: Request, res: Response) {
  const b = req.body
  const slug =
    b.slug?.trim() ||
    (await uniqueSlug(
      b.name || 'kategori',
      async (s) => Boolean(await prisma.galleryCategory.findUnique({ where: { slug: s } })),
      'kategori'
    ))
  const c = await prisma.galleryCategory.create({
    data: {
      name: b.name || 'Kategori',
      nameEn: await autoFillEn(b.name, b.name_en),
      slug,
      order: b.order ?? 0,
    },
  })
  res.status(201).json({ id: c.id, name: c.name, name_en: c.nameEn, slug: c.slug, order: c.order, photo_count: 0 })
}

export async function deleteGalleryCategoryManage(req: Request, res: Response) {
  await prisma.galleryCategory.delete({ where: { id: Number(req.params.id) } })
  res.status(204).send()
}

export async function listGalleryPhotosManage(_req: Request, res: Response) {
  const rows = await prisma.galleryPhoto.findMany({
    include: { category: true },
    orderBy: [{ order: 'asc' }, { createdAt: 'desc' }],
  })
  res.json(
    rows.map((ph) => ({
      id: ph.id,
      category: ph.categoryId,
      category_name: ph.category.name,
      image: toMediaUrl(ph.image),
      caption: ph.caption,
      caption_en: ph.captionEn,
      order: ph.order,
      created_at: ph.createdAt.toISOString(),
    }))
  )
}

export async function createGalleryPhotoManage(req: Request, res: Response) {
  if (!req.file || !req.body.category) {
    res.status(400).json({ detail: 'Kategori dan file gambar wajib diisi.' })
    return
  }
  const image = await saveWebpImage(req.file, 'gallery')
  const ph = await prisma.galleryPhoto.create({
    data: {
      categoryId: Number(req.body.category),
      image,
      caption: req.body.caption || '',
      captionEn: await autoFillEn(req.body.caption, req.body.caption_en),
      order: req.body.order ?? 0,
    },
    include: { category: true },
  })
  res.status(201).json({
    id: ph.id,
    category: ph.categoryId,
    category_name: ph.category.name,
    image: toMediaUrl(ph.image),
    caption: ph.caption,
    caption_en: ph.captionEn,
    order: ph.order,
    created_at: ph.createdAt.toISOString(),
  })
}

export async function deleteGalleryPhotoManage(req: Request, res: Response) {
  await prisma.galleryPhoto.delete({ where: { id: Number(req.params.id) } })
  res.status(204).send()
}

// --- Testimonials ---
function serializeTestimonialManage(t: any) {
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
  }
}

export async function listTestimonialsManage(_req: Request, res: Response) {
  const rows = await prisma.testimonial.findMany({
    include: { package: true },
    orderBy: [{ order: 'asc' }, { id: 'desc' }],
  })
  res.json(rows.map(serializeTestimonialManage))
}

export async function createTestimonialManage(req: Request, res: Response) {
  const b = req.body
  const row = await prisma.testimonial.create({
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
  })
  res.status(201).json(serializeTestimonialManage(row))
}

export async function updateTestimonialManage(req: Request, res: Response) {
  const id = Number(req.params.id)
  const ex = await prisma.testimonial.findUnique({ where: { id } })
  if (!ex) {
    res.status(404).json({ detail: 'Testimoni tidak ditemukan.' })
    return
  }
  const b = req.body
  const row = await prisma.testimonial.update({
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
  })
  res.json(serializeTestimonialManage(row))
}

export async function deleteTestimonialManage(req: Request, res: Response) {
  await prisma.testimonial.delete({ where: { id: Number(req.params.id) } })
  res.status(204).send()
}

// --- FAQs ---
function serializeFaqManage(f: any) {
  return {
    id: f.id,
    category: f.category,
    question: f.question,
    question_en: f.questionEn,
    answer: f.answer,
    answer_en: f.answerEn,
    order: f.order,
    is_published: f.isPublished,
  }
}

export async function listFaqsManage(_req: Request, res: Response) {
  const rows = await prisma.fAQ.findMany({ orderBy: [{ category: 'asc' }, { order: 'asc' }, { id: 'asc' }] })
  res.json(rows.map(serializeFaqManage))
}

export async function createFaqManage(req: Request, res: Response) {
  const b = req.body
  const row = await prisma.fAQ.create({
    data: {
      category: b.category || 'general',
      question: b.question || '',
      questionEn: await autoFillEn(b.question, b.question_en),
      answer: b.answer || '',
      answerEn: await autoFillEn(b.answer, b.answer_en),
      order: b.order ?? 0,
      isPublished: b.is_published ?? true,
    },
  })
  res.status(201).json(serializeFaqManage(row))
}

export async function updateFaqManage(req: Request, res: Response) {
  const id = Number(req.params.id)
  const ex = await prisma.fAQ.findUnique({ where: { id } })
  if (!ex) {
    res.status(404).json({ detail: 'FAQ tidak ditemukan.' })
    return
  }
  const b = req.body
  const row = await prisma.fAQ.update({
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
  })
  res.json(serializeFaqManage(row))
}

export async function deleteFaqManage(req: Request, res: Response) {
  await prisma.fAQ.delete({ where: { id: Number(req.params.id) } })
  res.status(204).send()
}

// --- Blog Posts CRUD ---
function serializePostManage(p: any) {
  return {
    id: p.id,
    title: p.title,
    title_en: p.titleEn,
    slug: p.slug,
    excerpt: p.excerpt,
    excerpt_en: p.excerptEn,
    content: p.content,
    content_en: p.contentEn,
    cover_image: toMediaUrl(p.coverImage),
    author_name: p.authorName,
    destination_slug: p.destinationSlug,
    related_package: p.relatedPackageId,
    related_package_name: p.relatedPackage?.name || '',
    published_at: p.publishedAt.toISOString().slice(0, 10),
    updated_at: p.updatedAt.toISOString(),
    is_published: p.isPublished,
  }
}

export async function listPostsManage(_req: Request, res: Response) {
  const rows = await prisma.blogPost.findMany({
    include: { relatedPackage: true },
    orderBy: [{ publishedAt: 'desc' }, { id: 'desc' }],
  })
  res.json(rows.map(serializePostManage))
}

export async function createPostManage(req: Request, res: Response) {
  const b = req.body
  const slug =
    b.slug?.trim() ||
    (await uniqueSlug(
      b.title || 'artikel',
      async (s) => Boolean(await prisma.blogPost.findUnique({ where: { slug: s } })),
      'artikel'
    ))
  const coverImage = req.file ? await saveWebpImage(req.file, 'blog') : ''
  const row = await prisma.blogPost.create({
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
  })
  res.status(201).json(serializePostManage(row))
}

export async function updatePostManage(req: Request, res: Response) {
  const id = Number(req.params.id)
  const ex = await prisma.blogPost.findUnique({ where: { id } })
  if (!ex) {
    res.status(404).json({ detail: 'Artikel tidak ditemukan.' })
    return
  }
  const b = req.body
  const coverImage = req.file ? await saveWebpImage(req.file, 'blog') : ex.coverImage
  const row = await prisma.blogPost.update({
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
  })
  res.json(serializePostManage(row))
}

export async function deletePostManage(req: Request, res: Response) {
  await prisma.blogPost.delete({ where: { id: Number(req.params.id) } })
  res.status(204).send()
}

// --- Inquiries ---
export async function listInquiriesManage(_req: Request, res: Response) {
  const rows = await prisma.inquiry.findMany({
    include: { package: true },
    orderBy: [{ createdAt: 'desc' }],
  })
  res.json(
    rows.map((inq) => ({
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
    }))
  )
}

export async function updateInquiryManage(req: Request, res: Response) {
  const row = await prisma.inquiry.update({
    where: { id: Number(req.params.id) },
    data: { status: req.body.status },
  })
  res.json({ id: row.id, status: row.status })
}

export async function deleteInquiryManage(req: Request, res: Response) {
  await prisma.inquiry.delete({ where: { id: Number(req.params.id) } })
  res.status(204).send()
}

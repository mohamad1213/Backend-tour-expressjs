import 'dotenv/config'
import fs from 'node:fs'
import path from 'node:path'
import bcrypt from 'bcryptjs'
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
  const adminUsername = process.env.ADMIN_USERNAME || 'tatam'
  const adminPassword = process.env.ADMIN_PASSWORD || 'changeme123'
  const passwordHash = await bcrypt.hash(adminPassword, 10)

  await prisma.user.upsert({
    where: { username: adminUsername },
    update: { isStaff: true, isSuperuser: true, isActive: true },
    create: {
      username: adminUsername,
      password: passwordHash,
      isStaff: true,
      isSuperuser: true,
      isActive: true,
    },
  })

  const exportPath = path.resolve(__dirname, '../seed-export.json')
  if (!fs.existsSync(exportPath)) {
    await prisma.siteSetting.upsert({
      where: { id: 1 },
      update: {},
      create: {
        id: 1,
        brandName: 'Rudi Tour Guide Borneo',
        tagline: 'Jelajahi Borneo Kalimantan bersama pemandu lokal berlisensi',
        taglineEn: 'Explore Borneo Kalimantan with a licensed local guide',
        heroTitle: 'Petualangan tak terlupakan di Borneo dimulai di sini',
        heroTitleEn: 'Explore Borneo with a local guide who truly knows the rainforest',
        whatsappNumber: '6285310256757',
      },
    })
    console.log('Seed minimal selesai (tanpa seed-export.json).')
    return
  }

  const raw = JSON.parse(fs.readFileSync(exportPath, 'utf-8'))

  const s = raw.site?.[0]
  if (s) {
    await prisma.siteSetting.upsert({
      where: { id: 1 },
      update: {},
      create: {
        id: 1,
        brandName: s.brand_name || 'Rudi Tour Guide Borneo',
        tagline: s.tagline || '',
        taglineEn: s.tagline_en || '',
        heroTitle: s.hero_title || '',
        heroTitleEn: s.hero_title_en || '',
        heroSubtitle: s.hero_subtitle || '',
        heroSubtitleEn: s.hero_subtitle_en || '',
        heroImage: s.hero_image || '',
        whatsappNumber: s.whatsapp_number || '6285310256757',
        contactEmail: s.contact_email || '',
        address: s.address || '',
        addressEn: s.address_en || '',
        facebookUrl: s.facebook_url || '',
        facebookPageName: s.facebook_page_name || '',
        instagramUrl: s.instagram_url || '',
        tripadvisorUrl: s.tripadvisor_url || '',
        googleReviewUrl: s.google_review_url || '',
        guestsServed: Number(s.guests_served || 0),
        toursCompleted: Number(s.tours_completed || 0),
        yearsExperience: Number(s.years_experience || 0),
        averageRating: Number(s.average_rating || 5.0),
        termsConditions: s.terms_conditions || '',
        termsConditionsEn: s.terms_conditions_en || '',
        metaTitle: s.meta_title || '',
        metaTitleEn: s.meta_title_en || '',
        metaDescription: s.meta_description || '',
        metaDescriptionEn: s.meta_description_en || '',
        ogImage: s.og_image || '',
        googleAnalyticsId: s.google_analytics_id || '',
      },
    })
  }

  if ((await prisma.guide.count()) === 0 && raw.guides?.length) {
    for (const g of raw.guides) {
      await prisma.guide.create({
        data: {
          name: g.name,
          role: g.role || 'Tour Guide',
          roleEn: g.role_en || '',
          photo: g.photo || '',
          bio: g.bio || '',
          bioEn: g.bio_en || '',
          yearsExperience: Number(g.years_experience || 0),
          specialties: g.specialties || '',
          specialtiesEn: g.specialties_en || '',
          languages: g.languages || '',
          licenseNumber: g.license_number || '',
          licenseIssuer: g.license_issuer || '',
          certifications: g.certifications || '',
          certificationsEn: g.certifications_en || '',
          order: Number(g.order || 0),
          isActive: Boolean(g.is_active),
        },
      })
    }
  }

  const oldPkgIdToNew = new Map<number, number>()
  for (const p of raw.packages || []) {
    const existing = await prisma.tourPackage.findUnique({ where: { slug: p.slug } })
    if (existing) {
      oldPkgIdToNew.set(p.id, existing.id)
      continue
    }
    const created = await prisma.tourPackage.create({
      data: {
        name: p.name,
        nameEn: p.name_en || '',
        slug: p.slug,
        category: p.category || 'nature',
        destination: p.destination || '',
        destinationEn: p.destination_en || '',
        summary: p.summary || '',
        summaryEn: p.summary_en || '',
        description: p.description || '',
        descriptionEn: p.description_en || '',
        durationDays: Number(p.duration_days || 1),
        durationNights: Number(p.duration_nights || 0),
        priceFrom: Number(p.price_from || 0),
        priceNote: p.price_note || '',
        priceNoteEn: p.price_note_en || '',
        coverImage: p.cover_image || '',
        highlights: p.highlights || '',
        highlightsEn: p.highlights_en || '',
        includes: p.includes || '',
        includesEn: p.includes_en || '',
        excludes: p.excludes || '',
        excludesEn: p.excludes_en || '',
        isFeatured: Boolean(p.is_featured),
        isActive: Boolean(p.is_active),
        order: Number(p.order || 0),
      },
    })
    oldPkgIdToNew.set(p.id, created.id)
  }

  if ((await prisma.itineraryDay.count()) === 0 && raw.itinerary?.length) {
    for (const d of raw.itinerary) {
      const pkgId = oldPkgIdToNew.get(d.package_id)
      if (!pkgId) continue
      await prisma.itineraryDay.create({
        data: {
          packageId: pkgId,
          dayNumber: Number(d.day_number || 1),
          title: d.title,
          titleEn: d.title_en || '',
          description: d.description || '',
          descriptionEn: d.description_en || '',
        },
      })
    }
  }

  const oldCatIdToNew = new Map<number, number>()
  for (const c of raw.categories || []) {
    const existing = await prisma.galleryCategory.findUnique({ where: { slug: c.slug } })
    if (existing) {
      oldCatIdToNew.set(c.id, existing.id)
      continue
    }
    const created = await prisma.galleryCategory.create({
      data: {
        name: c.name,
        nameEn: c.name_en || '',
        slug: c.slug,
        order: Number(c.order || 0),
      },
    })
    oldCatIdToNew.set(c.id, created.id)
  }

  if ((await prisma.galleryPhoto.count()) === 0 && raw.photos?.length) {
    for (const ph of raw.photos) {
      const catId = oldCatIdToNew.get(ph.category_id)
      if (!catId) continue
      await prisma.galleryPhoto.create({
        data: {
          categoryId: catId,
          image: ph.image,
          caption: ph.caption || '',
          captionEn: ph.caption_en || '',
          order: Number(ph.order || 0),
        },
      })
    }
  }

  if ((await prisma.testimonial.count()) === 0 && raw.testimonials?.length) {
    for (const t of raw.testimonials) {
      await prisma.testimonial.create({
        data: {
          guestName: t.guest_name,
          origin: t.origin || '',
          originEn: t.origin_en || '',
          source: t.source || 'google',
          rating: Number(t.rating || 5),
          quote: t.quote || '',
          quoteEn: t.quote_en || '',
          packageId: t.package_id ? oldPkgIdToNew.get(t.package_id) ?? null : null,
          isPublished: Boolean(t.is_published),
          order: Number(t.order || 0),
        },
      })
    }
  }

  if ((await prisma.fAQ.count()) === 0 && raw.faqs?.length) {
    for (const f of raw.faqs) {
      await prisma.fAQ.create({
        data: {
          category: f.category || 'general',
          question: f.question,
          questionEn: f.question_en || '',
          answer: f.answer,
          answerEn: f.answer_en || '',
          order: Number(f.order || 0),
          isPublished: Boolean(f.is_published),
        },
      })
    }
  }

  console.log(`Seed MySQL selesai! Admin login: ${adminUsername}`)
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(() => prisma.$disconnect())

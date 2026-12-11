import type { Request, Response } from 'express'
import { prisma } from '../config/prisma'
import { answerQuestion } from '../services/chatbot.service'
import {
  getLang,
  pick,
  serializeFaqPublic,
  serializeGuidePublic,
  serializePackageDetailPublic,
  serializePackageListPublic,
  serializePhotoPublic,
  serializePostPublic,
  serializeSitePublic,
  serializeTestimonialPublic,
} from '../services/i18n.service'
import { sendInquiryEmail } from '../services/mail.service'

async function getOrCreateSite() {
  return prisma.siteSetting.upsert({
    where: { id: 1 },
    update: {},
    create: { id: 1 },
  })
}

export async function getSite(req: Request, res: Response) {
  const lang = getLang(req)
  const site = await getOrCreateSite()
  res.json(serializeSitePublic(site, lang))
}

export async function getHome(req: Request, res: Response) {
  const lang = getLang(req)
  let featured = await prisma.tourPackage.findMany({
    where: { isActive: true, isFeatured: true },
    orderBy: [{ order: 'asc' }, { createdAt: 'desc' }],
    take: 6,
  })
  if (!featured.length) {
    featured = await prisma.tourPackage.findMany({
      where: { isActive: true },
      orderBy: [{ order: 'asc' }, { createdAt: 'desc' }],
      take: 6,
    })
  }

  const [guides, testimonials, categories, photos] = await Promise.all([
    prisma.guide.findMany({ where: { isActive: true }, orderBy: [{ order: 'asc' }, { id: 'asc' }] }),
    prisma.testimonial.findMany({
      where: { isPublished: true },
      include: { package: true },
      orderBy: [{ order: 'asc' }, { id: 'desc' }],
      take: 6,
    }),
    prisma.galleryCategory.findMany({
      include: { _count: { select: { photos: true } } },
      orderBy: [{ order: 'asc' }, { name: 'asc' }],
    }),
    prisma.galleryPhoto.findMany({
      include: { category: true },
      orderBy: [{ order: 'asc' }, { createdAt: 'desc' }],
      take: 24,
    }),
  ])

  res.json({
    featured_packages: featured.map((p) => serializePackageListPublic(p, lang)),
    guides: guides.map((g) => serializeGuidePublic(g, lang)),
    testimonials: testimonials.map((t) => serializeTestimonialPublic(t, lang)),
    gallery_categories: categories
      .filter((c) => c._count.photos > 0)
      .map((c) => ({
        id: c.id,
        name: pick(c.name, c.nameEn, lang),
        slug: c.slug,
        count: c._count.photos,
      })),
    gallery_preview: photos.map((ph) => serializePhotoPublic(ph, lang)),
  })
}

export async function listPackages(req: Request, res: Response) {
  const lang = getLang(req)
  const category = String(req.query.category || '').trim()
  const q = String(req.query.q || '').trim()

  const packages = await prisma.tourPackage.findMany({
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
  })

  res.json(packages.map((p) => serializePackageListPublic(p, lang)))
}

export async function getPackageBySlug(req: Request, res: Response) {
  const lang = getLang(req)
  const slug = String(req.params.slug)
  const pkg = await prisma.tourPackage.findFirst({
    where: { slug, isActive: true },
    include: {
      itinerary: { orderBy: [{ dayNumber: 'asc' }, { id: 'asc' }] },
      images: { orderBy: [{ order: 'asc' }, { id: 'asc' }] },
      testimonials: { where: { isPublished: true }, include: { package: true } },
    },
  })
  if (!pkg) {
    res.status(404).json({ detail: 'Paket tidak ditemukan.' })
    return
  }
  res.json(serializePackageDetailPublic(pkg, lang))
}

export async function listGuides(req: Request, res: Response) {
  const lang = getLang(req)
  const guides = await prisma.guide.findMany({
    where: { isActive: true },
    orderBy: [{ order: 'asc' }, { id: 'asc' }],
  })
  res.json(guides.map((g) => serializeGuidePublic(g, lang)))
}

export async function listGallery(req: Request, res: Response) {
  const lang = getLang(req)
  const categories = await prisma.galleryCategory.findMany({
    where: { photos: { some: {} } },
    include: {
      photos: {
        include: { category: true },
        orderBy: [{ order: 'asc' }, { createdAt: 'desc' }],
      },
    },
    orderBy: [{ order: 'asc' }, { name: 'asc' }],
  })

  res.json(
    categories.map((c) => ({
      id: c.id,
      name: pick(c.name, c.nameEn, lang),
      slug: c.slug,
      photos: c.photos.map((ph) => serializePhotoPublic(ph, lang)),
    }))
  )
}

export async function listTestimonials(req: Request, res: Response) {
  const lang = getLang(req)
  const rows = await prisma.testimonial.findMany({
    where: { isPublished: true },
    include: { package: true },
    orderBy: [{ order: 'asc' }, { id: 'desc' }],
  })
  res.json(rows.map((t) => serializeTestimonialPublic(t, lang)))
}

export async function listFaqs(req: Request, res: Response) {
  const lang = getLang(req)
  const rows = await prisma.fAQ.findMany({
    where: { isPublished: true },
    orderBy: [{ category: 'asc' }, { order: 'asc' }, { id: 'asc' }],
  })
  res.json(rows.map((f) => serializeFaqPublic(f, lang)))
}

export async function listPosts(req: Request, res: Response) {
  const lang = getLang(req)
  const rows = await prisma.blogPost.findMany({
    where: { isPublished: true },
    include: { relatedPackage: true },
    orderBy: [{ publishedAt: 'desc' }, { id: 'desc' }],
  })
  res.json(rows.map((p) => serializePostPublic(p, lang)))
}

export async function getPostBySlug(req: Request, res: Response) {
  const lang = getLang(req)
  const slug = String(req.params.slug)
  const post = await prisma.blogPost.findFirst({
    where: { slug, isPublished: true },
    include: { relatedPackage: true },
  })
  if (!post) {
    res.status(404).json({ detail: 'Artikel tidak ditemukan.' })
    return
  }
  res.json(serializePostPublic(post, lang))
}

export async function createInquiry(req: Request, res: Response) {
  const data = req.body
  // Honeypot anti-spam
  if (data.website) {
    res.status(201).json({ ok: true })
    return
  }

  let packageId: number | null = null
  let packageName = ''
  if (data.package) {
    const pkg = await prisma.tourPackage.findFirst({
      where: { slug: data.package, isActive: true },
    })
    if (!pkg) {
      res.status(400).json({ package: 'Paket tidak ditemukan.' })
      return
    }
    packageId = pkg.id
    packageName = pkg.name
  }

  const inquiry = await prisma.inquiry.create({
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
  })

  const site = await getOrCreateSite()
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
  ].join('\n')

  sendInquiryEmail(`[Website] Inquiry baru - ${inquiry.name}`, mailBody, site.contactEmail).catch((err) =>
    console.error('Gagal mengirim email inquiry:', err)
  )

  res.status(201).json({ ok: true })
}

export async function chat(req: Request, res: Response) {
  const { message, lang } = req.body
  const result = await answerQuestion(message || '', lang || 'id')
  res.json(result)
}

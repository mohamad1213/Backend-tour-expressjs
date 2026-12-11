import { Router, type NextFunction, type Request, type Response } from 'express'
import { upload } from '../config/upload'
import * as mgmt from '../controllers/manage.controller'
import { requireStaff } from '../middlewares/auth.middleware'
import { validateBody } from '../middlewares/validate.middleware'
import {
  blogPostSchema,
  faqSchema,
  galleryCategorySchema,
  galleryPhotoSchema,
  guideSchema,
  inquiryUpdateSchema,
  loginSchema,
  packageSchema,
  siteSettingSchema,
  testimonialSchema,
  translateSchema,
} from '../services/schemas'

const asyncWrap =
  (fn: (req: Request, res: Response, next: NextFunction) => Promise<void>) =>
  (req: Request, res: Response, next: NextFunction) => {
    fn(req, res, next).catch(next)
  }

const router = Router()

router.post('/login', validateBody(loginSchema), asyncWrap(mgmt.login))

router.use(requireStaff)

router.get('/overview', asyncWrap(mgmt.overview))
router.post('/translate', validateBody(translateSchema), asyncWrap(mgmt.translateBatch))

router.get('/site', asyncWrap(mgmt.getSiteManage))
router.patch(
  '/site',
  upload.fields([
    { name: 'hero_image', maxCount: 1 },
    { name: 'og_image', maxCount: 1 },
  ]),
  validateBody(siteSettingSchema),
  asyncWrap(mgmt.updateSiteManage)
)
router.put(
  '/site',
  upload.fields([
    { name: 'hero_image', maxCount: 1 },
    { name: 'og_image', maxCount: 1 },
  ]),
  validateBody(siteSettingSchema),
  asyncWrap(mgmt.updateSiteManage)
)

router.get('/packages', asyncWrap(mgmt.listPackagesManage))
router.post('/packages', upload.single('cover_image'), validateBody(packageSchema), asyncWrap(mgmt.createPackageManage))
router.patch('/packages/:id', upload.single('cover_image'), validateBody(packageSchema), asyncWrap(mgmt.updatePackageManage))
router.delete('/packages/:id', asyncWrap(mgmt.deletePackageManage))

router.get('/guides', asyncWrap(mgmt.listGuidesManage))
router.post('/guides', upload.single('photo'), validateBody(guideSchema), asyncWrap(mgmt.createGuideManage))
router.patch('/guides/:id', upload.single('photo'), validateBody(guideSchema), asyncWrap(mgmt.updateGuideManage))
router.delete('/guides/:id', asyncWrap(mgmt.deleteGuideManage))

router.get('/gallery-categories', asyncWrap(mgmt.listGalleryCategoriesManage))
router.post('/gallery-categories', validateBody(galleryCategorySchema), asyncWrap(mgmt.createGalleryCategoryManage))
router.delete('/gallery-categories/:id', asyncWrap(mgmt.deleteGalleryCategoryManage))

router.get('/gallery-photos', asyncWrap(mgmt.listGalleryPhotosManage))
router.post('/gallery-photos', upload.single('image'), validateBody(galleryPhotoSchema), asyncWrap(mgmt.createGalleryPhotoManage))
router.delete('/gallery-photos/:id', asyncWrap(mgmt.deleteGalleryPhotoManage))

router.get('/testimonials', asyncWrap(mgmt.listTestimonialsManage))
router.post('/testimonials', validateBody(testimonialSchema), asyncWrap(mgmt.createTestimonialManage))
router.patch('/testimonials/:id', validateBody(testimonialSchema), asyncWrap(mgmt.updateTestimonialManage))
router.delete('/testimonials/:id', asyncWrap(mgmt.deleteTestimonialManage))

router.get('/faqs', asyncWrap(mgmt.listFaqsManage))
router.post('/faqs', validateBody(faqSchema), asyncWrap(mgmt.createFaqManage))
router.patch('/faqs/:id', validateBody(faqSchema), asyncWrap(mgmt.updateFaqManage))
router.delete('/faqs/:id', asyncWrap(mgmt.deleteFaqManage))

router.get('/posts', asyncWrap(mgmt.listPostsManage))
router.post('/posts', upload.single('cover_image'), validateBody(blogPostSchema), asyncWrap(mgmt.createPostManage))
router.patch('/posts/:id', upload.single('cover_image'), validateBody(blogPostSchema), asyncWrap(mgmt.updatePostManage))
router.delete('/posts/:id', asyncWrap(mgmt.deletePostManage))

router.get('/inquiries', asyncWrap(mgmt.listInquiriesManage))
router.patch('/inquiries/:id', validateBody(inquiryUpdateSchema), asyncWrap(mgmt.updateInquiryManage))
router.delete('/inquiries/:id', asyncWrap(mgmt.deleteInquiryManage))

export default router

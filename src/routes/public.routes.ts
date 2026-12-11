import { Router, type NextFunction, type Request, type Response } from 'express'
import * as pub from '../controllers/public.controller'
import { chatLimiter, inquiryLimiter } from '../middlewares/rateLimit.middleware'
import { validateBody } from '../middlewares/validate.middleware'
import { chatSchema, inquirySchema } from '../services/schemas'

const asyncWrap =
  (fn: (req: Request, res: Response, next: NextFunction) => Promise<void>) =>
  (req: Request, res: Response, next: NextFunction) => {
    fn(req, res, next).catch(next)
  }

const router = Router()

router.get('/site', asyncWrap(pub.getSite))
router.get('/home', asyncWrap(pub.getHome))
router.get('/packages', asyncWrap(pub.listPackages))
router.get('/packages/:slug', asyncWrap(pub.getPackageBySlug))
router.get('/guides', asyncWrap(pub.listGuides))
router.get('/gallery', asyncWrap(pub.listGallery))
router.get('/testimonials', asyncWrap(pub.listTestimonials))
router.get('/faqs', asyncWrap(pub.listFaqs))
router.get('/posts', asyncWrap(pub.listPosts))
router.get('/posts/:slug', asyncWrap(pub.getPostBySlug))
router.post('/inquiries', inquiryLimiter, validateBody(inquirySchema), asyncWrap(pub.createInquiry))
router.post('/chat', chatLimiter, validateBody(chatSchema), asyncWrap(pub.chat))

export default router
